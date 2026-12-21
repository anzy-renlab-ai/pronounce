// Platform-agnostic game engine for Say-It Duel (Web H5 + Douyin Interest Card shared core).
// Zero DOM dependencies — deterministic PRNG, seeded 10-word round builder, A/B layout,
// scoring/combo/ranks, 1v1 duel URL codec, and Speak Mode phonetic matcher.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SayItDuelEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function todayISO(now) {
    var d = now instanceof Date ? now : new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function prevDayISO(iso) {
    var parts = iso.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2] - 1);
    return todayISO(d);
  }

  function randomSeedCode() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < 6; i++) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  }

  function shuffleDeterministic(list, seedStr) {
    var arr = list.slice();
    var rng = mulberry32(fnv1a(seedStr));
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Build a deterministic 10-question round for a given deck ('today' | 'daily' | 'ai' | 'dev' | 'mix')
   * and seed string. Each question assigns real vs trap cleanly to slot 'A' or 'B'.
   */
  function buildRound(entries, deckId, seedStr, count) {
    var n = count || 10;
    var pool;
    if (deckId === 'daily' || deckId === 'ai' || deckId === 'dev') {
      pool = entries.filter(function (e) { return e.deck === deckId; });
    } else {
      pool = entries.slice();
    }

    var picked;
    if (deckId === 'today' || deckId === 'mix') {
      // Balance across all 3 decks (4 + 3 + 3) so every daily/mix round feels varied and spicy!
      var d1 = shuffleDeterministic(entries.filter(function (e) { return e.deck === 'daily'; }), seedStr + '|daily');
      var d2 = shuffleDeterministic(entries.filter(function (e) { return e.deck === 'ai'; }), seedStr + '|ai');
      var d3 = shuffleDeterministic(entries.filter(function (e) { return e.deck === 'dev'; }), seedStr + '|dev');
      var combined = [].concat(d2.slice(0, 4), d1.slice(0, 3), d3.slice(0, 3));
      picked = shuffleDeterministic(combined, seedStr + '|order').slice(0, n);
    } else {
      picked = shuffleDeterministic(pool, seedStr + '|' + deckId).slice(0, n);
    }

    var rngSide = mulberry32(fnv1a(seedStr + '|sides'));
    return picked.map(function (entry, idx) {
      var realIsA = rngSide() < 0.5;
      return {
        index: idx,
        entry: entry,
        realSlot: realIsA ? 'A' : 'B',
        audioA: realIsA ? entry.realAudio : entry.trapAudio,
        audioB: realIsA ? entry.trapAudio : entry.realAudio,
      };
    });
  }

  /**
   * Compute points for a single question answer.
   * Correct answers earn 100 base + speed bonus (0..50 for <6s) + streak bonus (20 * (streak - 1), cap 80).
   */
  function scoreAnswer(correct, elapsedMs, prevStreak) {
    if (!correct) {
      return { points: 0, streak: 0, speedBonus: 0, streakBonus: 0 };
    }
    var streak = prevStreak + 1;
    var secs = Math.max(0, (elapsedMs || 0) / 1000);
    var speedBonus = secs <= 2.5 ? 50 : secs >= 8 ? 0 : Math.round(50 * (1 - (secs - 2.5) / 5.5));
    var streakBonus = Math.min(80, (streak - 1) * 20);
    return {
      points: 100 + speedBonus + streakBonus,
      streak: streak,
      speedBonus: speedBonus,
      streakBonus: streakBonus,
    };
  }

  function rankForHits(hits, total) {
    var ratio = total > 0 ? hits / total : 0;
    if (ratio >= 1) {
      return {
        grade: 'S',
        en: 'Native-Level Menace',
        zh: '硅谷原生大佬',
        color: '#c6ff4d',
        emoji: '👑',
      };
    }
    if (ratio >= 0.8) {
      return {
        grade: 'A',
        en: 'Standup Legend',
        zh: '会议室稳如老狗',
        color: '#64d2ff',
        emoji: '⚡',
      };
    }
    if (ratio >= 0.6) {
      return {
        grade: 'B',
        en: 'Meeting Survivor',
        zh: '外企惊险存活',
        color: '#ffb627',
        emoji: '😅',
      };
    }
    if (ratio >= 0.4) {
      return {
        grade: 'C',
        en: 'Accent Gambler',
        zh: '开口全靠蒙',
        color: '#ff8a3d',
        emoji: '😬',
      };
    }
    return {
      grade: 'D',
      en: 'Certified Meeting Menace',
      zh: '会议室社死之王',
      color: '#ff4d3d',
      emoji: '💀',
    };
  }

  function normalizeSpoken(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Evaluate Web Speech API alternative transcripts against an entry's accepted spoken forms.
   * Deliberately preserves vowels so minimal-pair traps (Claude/cloud, Suite/suit, Gauge/gouge)
   * are never false-accepted.
   */
  function evaluateSpoken(transcripts, entry) {
    var list = Array.isArray(transcripts) ? transcripts : [transcripts];
    var accepted = (entry.speakAccept || []).concat([entry.word]).map(normalizeSpoken).filter(Boolean);

    for (var i = 0; i < list.length; i++) {
      var norm = normalizeSpoken(list[i]);
      if (!norm) continue;
      var words = norm.split(' ');
      for (var j = 0; j < accepted.length; j++) {
        var acc = accepted[j];
        if (norm === acc) {
          return { correct: true, matched: list[i], reason: 'exact' };
        }
        // Whole-word or phrase boundary match (e.g. "I think it is archive")
        if (acc.indexOf(' ') !== -1) {
          if ((' ' + norm + ' ').indexOf(' ' + acc + ' ') !== -1) {
            return { correct: true, matched: list[i], reason: 'phrase' };
          }
        } else if (words.indexOf(acc) !== -1) {
          return { correct: true, matched: list[i], reason: 'token' };
        }
      }
    }
    return { correct: false, matched: list[0] || '', reason: 'mismatch' };
  }

  function buildDuelUrl(baseUrl, opts) {
    var cleanBase = String(baseUrl || 'https://pronounce.renlab.ai/duel').split('?')[0].split('#')[0];
    var params = [];
    params.push('deck=' + encodeURIComponent(opts.deck || 'today'));
    params.push('seed=' + encodeURIComponent(opts.seed || todayISO()));
    if (opts.rival) params.push('rival=' + encodeURIComponent(String(opts.rival).slice(0, 20)));
    if (typeof opts.rhits === 'number') params.push('rhits=' + opts.rhits);
    if (typeof opts.rpts === 'number') params.push('rpts=' + opts.rpts);
    if (opts.lang) params.push('lang=' + encodeURIComponent(opts.lang));
    return cleanBase + '?' + params.join('&');
  }

  function parseDuelParams(searchStr) {
    var raw = String(searchStr || '').replace(/^\?/, '');
    var out = { deck: null, seed: null, rival: null, rhits: null, rpts: null, lang: null };
    if (!raw) return out;
    raw.split('&').forEach(function (pair) {
      var eq = pair.indexOf('=');
      if (eq === -1) return;
      var k = decodeURIComponent(pair.slice(0, eq));
      var v = decodeURIComponent(pair.slice(eq + 1));
      if (k === 'deck' && /^(today|daily|ai|dev|mix)$/.test(v)) out.deck = v;
      if (k === 'seed' && /^[A-Za-z0-9_-]{4,24}$/.test(v)) out.seed = v;
      if (k === 'rival') out.rival = v.trim().slice(0, 20);
      if (k === 'rhits' && /^\d{1,2}$/.test(v)) out.rhits = parseInt(v, 10);
      if (k === 'rpts' && /^\d{1,5}$/.test(v)) out.rpts = parseInt(v, 10);
      if (k === 'lang' && (v === 'en' || v === 'zh')) out.lang = v;
    });
    return out;
  }

  function buildShareText(opts) {
    var marks = opts.marks || [];
    var hits = marks.filter(Boolean).length;
    var total = marks.length || 10;
    var grid = marks.map(function (m) { return m ? '🟩' : '🟥'; }).join('');
    var rank = rankForHits(hits, total);
    var lang = opts.lang === 'zh' ? 'zh' : 'en';
    var url = opts.duelUrl || 'https://pronounce.renlab.ai/duel';

    if (lang === 'zh') {
      var deckZh = { today: '每日10题', daily: '职场防社死', ai: 'AI圈不翻车', dev: '程序员地狱', mix: '全词库大乱斗' }[opts.deck] || '每日10题';
      return [
        '🔊 发音对不对大对决 · ' + deckZh,
        grid + '  ' + hits + '/' + total + '（' + (opts.points || 0) + '分）',
        rank.emoji + ' 段位：' + rank.zh + (opts.maxCombo >= 3 ? ' · 最高 ' + opts.maxCombo + ' 连击' : ''),
        '⚔️ 敢不敢用同一套 10 道题来破我纪录：',
        url,
      ].join('\n');
    }

    var deckEn = { today: 'Daily 10', daily: 'Workplace Traps', ai: 'AI Frontier', dev: 'Dev Hell', mix: 'Chaos Mix' }[opts.deck] || 'Daily 10';
    return [
      '🔊 Say-It Duel · ' + deckEn + (opts.deck === 'today' ? ' (' + opts.seed + ')' : ''),
      grid + '  ' + hits + '/' + total + ' (' + (opts.points || 0) + ' pts)',
      rank.emoji + ' Rank: ' + rank.en + (opts.maxCombo >= 3 ? ' · ' + opts.maxCombo + 'x streak' : ''),
      '⚔️ Beat my score on the exact same 10 words:',
      url,
    ].join('\n');
  }

  return {
    fnv1a: fnv1a,
    todayISO: todayISO,
    prevDayISO: prevDayISO,
    randomSeedCode: randomSeedCode,
    buildRound: buildRound,
    scoreAnswer: scoreAnswer,
    rankForHits: rankForHits,
    evaluateSpoken: evaluateSpoken,
    buildDuelUrl: buildDuelUrl,
    parseDuelParams: parseDuelParams,
    buildShareText: buildShareText,
  };
});
