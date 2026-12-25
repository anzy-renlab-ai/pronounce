// Platform-agnostic game engine for Say-It Duel Arena (Web H5 + Douyin shared core).
// Zero DOM dependencies — deterministic PRNG, 6-deck 120-word builder, Boss Battle HP combat,
// Sudden Death escalation, 60s Blitz Fever scoring, Holy Wars camp alignment,
// Live Ghost 1v1 URL codec, and Speak Mode phonetic matcher.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SayItDuelEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DECK_IDS = ['daily', 'ai', 'dev', 'papers', 'wars', 'fresh'];
  var MODE_IDS = ['classic', 'boss', 'sudden', 'blitz', 'wars'];

  var BOSSES = {
    staff: {
      id: 'staff',
      icon: '👔',
      nameEn: 'Mr. Actually',
      nameZh: '「其实应该念…」架构师',
      titleEn: 'Staff Code Reviewer',
      titleZh: '硅谷 L5 毒舌评审官',
      deckPool: ['daily', 'dev', 'fresh'],
      hp: 100,
      playerHp: 100,
      accuracy: 0.76,
      avgMs: 3300,
      timerSec: 10,
      maxRounds: 12,
      color: '#64d2ff',
      tauntsHitPlayerEn: [
        '"Well, ACTUALLY, nobody in production says that."',
        '"Left a nit on your pronunciation. Please fix before merge."',
        '"You just said that in front of the entire infra team."',
      ],
      tauntsHitPlayerZh: [
        '「不好意思打断一下，这词在生产环境真不这么念。」',
        '「给你发音留了个 nit，改对了再合代码。」',
        '「刚才整个基础架构组都听见你这么念了。」',
      ],
      tauntsBossMissEn: [
        '"Wait… the creator REALLY said that?! Checking GitHub FAQ…"',
        '"Okay fine, I take back my nit. Nice counter."',
      ],
      tauntsBossMissZh: [
        '「等等……作者真这么念？！我这就去翻 README……」',
        '「行吧行吧，这局算你反杀成功。」',
      ],
    },
    neurips: {
      id: 'neurips',
      icon: '🧠',
      nameEn: 'Prof. Pedant',
      nameZh: 'NeurIPS 毒舌审稿人',
      titleEn: 'NeurIPS Area Chair',
      titleZh: '顶会领域主席 · 论文杀手',
      deckPool: ['ai', 'papers'],
      hp: 120,
      playerHp: 100,
      accuracy: 0.84,
      avgMs: 2800,
      timerSec: 9,
      maxRounds: 12,
      color: '#c084fc',
      tauntsHitPlayerEn: [
        '"Reject. Reviewer 2 could not survive your oral presentation."',
        '"Did you seriously mispronounce the author\'s name in Q&A?"',
        '"Please cite the IPA in your rebuttal."',
      ],
      tauntsHitPlayerZh: [
        '「拒稿。Reviewer 2 听完你的口头报告当场心梗。」',
        '「你在作者本人面前把人家姓念错了，真勇啊。」',
        '「Rebuttal 里请先给你的读音补个参考文献。」',
      ],
      tauntsBossMissEn: [
        '"Impossible! I reviewed that paper myself!"',
        '"Hmph… an acceptable oral defense."',
      ],
      tauntsBossMissZh: [
        '「不可能！这篇论文明明是我审的！」',
        '「哼……勉强算你通过答辩。」',
      ],
    },
    barraiser: {
      id: 'barraiser',
      icon: '🔥',
      nameEn: 'L6 Bar Raiser',
      nameZh: '终面地狱面试官',
      titleEn: '6s Shot Clock · Hiring Committee',
      titleZh: '6 秒限时 · 终面一票否决官',
      deckPool: DECK_IDS,
      hp: 120,
      playerHp: 100,
      accuracy: 0.88,
      avgMs: 2300,
      timerSec: 6,
      maxRounds: 12,
      color: '#ff4d3d',
      tauntsHitPlayerEn: [
        '"Strong No Hire. Next candidate."',
        '"Too slow — the whiteboard round just ended."',
        '"We\'ll keep your résumé on file. (We won\'t.)"',
      ],
      tauntsHitPlayerZh: [
        '「Strong No Hire。有请下一位候选人。」',
        '「犹豫超过 6 秒，系统设计面直接结束。」',
        '「感谢投递，我们已将您加入人才库。」',
      ],
      tauntsBossMissEn: [
        '"Whoa — you actually knew the creator clip? Strong Hire."',
        '"Okay, you just raised the bar on ME."',
      ],
      tauntsBossMissZh: [
        '「卧槽，连作者原声冷门坑你都背过？直接发 Offer！」',
        '「好家伙，你把终面官给反杀了。」',
      ],
    },
  };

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

  function assignSlots(picked, seedStr) {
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
   * Build a deterministic round for a deck ('today' | 'mix' | 'daily' | 'ai' | 'dev' | 'papers' | 'wars' | 'fresh')
   * and seed string. Supports any count up to pool size (e.g. 10 for classic, 120 for sudden death/blitz).
   */
  function buildRound(entries, deckId, seedStr, count) {
    var n = count || 10;
    var isSingleDeck = DECK_IDS.indexOf(deckId) !== -1;
    var picked;

    if (isSingleDeck) {
      var pool = entries.filter(function (e) { return e.deck === deckId; });
      picked = shuffleDeterministic(pool, seedStr + '|' + deckId).slice(0, n);
    } else if ((deckId === 'today' || deckId === 'mix') && n <= 12) {
      // Balance across available decks so every 10-word Daily/Mix round feels varied and spicy.
      var buckets = DECK_IDS.map(function (id) {
        return {
          id: id,
          items: shuffleDeterministic(entries.filter(function (e) { return e.deck === id; }), seedStr + '|' + id),
        };
      }).filter(function (b) { return b.items.length > 0; });

      var combined = [];
      if (buckets.length === 3) {
        // Legacy 3-deck balance (4 ai + 3 daily + 3 dev)
        var byId = {};
        buckets.forEach(function (b) { byId[b.id] = b.items; });
        combined = [].concat((byId.ai || []).slice(0, 4), (byId.daily || []).slice(0, 3), (byId.dev || []).slice(0, 3));
      } else {
        // Round-robin across all 6 decks (prioritizing ai/fresh/papers/dev/daily/wars)
        var order = ['ai', 'fresh', 'papers', 'dev', 'daily', 'wars'];
        var map = {};
        buckets.forEach(function (b) { map[b.id] = b.items.slice(); });
        var cursor = 0;
        while (combined.length < n) {
          var added = false;
          for (var oi = 0; oi < order.length && combined.length < n; oi++) {
            var arr = map[order[oi]];
            if (arr && arr.length > cursor) {
              combined.push(arr[cursor]);
              added = true;
            }
          }
          if (!added) break;
          cursor += 1;
        }
      }
      picked = shuffleDeterministic(combined, seedStr + '|order').slice(0, n);
    } else {
      picked = shuffleDeterministic(entries, seedStr + '|all').slice(0, n);
    }

    return assignSlots(picked, seedStr);
  }

  /**
   * Build a deterministic Boss Battle queue from the Boss's domain decks.
   */
  function buildBossRound(entries, bossId, seedStr) {
    var boss = BOSSES[bossId] || BOSSES.staff;
    var pool = entries.filter(function (e) {
      return boss.deckPool.indexOf(e.deck) !== -1;
    });
    if (pool.length < boss.maxRounds) pool = entries.slice();
    var picked = shuffleDeterministic(pool, seedStr + '|boss|' + boss.id).slice(0, boss.maxRounds);
    return assignSlots(picked, seedStr + '|boss|' + boss.id);
  }

  /**
   * Resolve one adversarial turn against an AI Boss deterministically.
   */
  function resolveBossTurn(opts) {
    var boss = BOSSES[opts.bossId] || BOSSES.staff;
    var rng = mulberry32(fnv1a(String(opts.seed || 'S') + '|turn|' + boss.id + '|' + (opts.roundIndex || 0)));
    var rAcc = rng();
    var rSpd = rng();
    var rTaunt = rng();

    var bossCorrect = rAcc < boss.accuracy;
    var bossMs = Math.round(boss.avgMs * (0.68 + rSpd * 0.64));
    var playerCorrect = Boolean(opts.playerCorrect);
    var timedOut = Boolean(opts.timedOut);
    var playerMs = Math.max(200, opts.playerMs || 3500);

    var outcome, bossDmg, playerDmg, tauntEn, tauntZh;
    if (playerCorrect && !bossCorrect) {
      outcome = 'crit';
      bossDmg = 30;
      playerDmg = 0;
      var bi = Math.floor(rTaunt * boss.tauntsBossMissEn.length);
      tauntEn = boss.tauntsBossMissEn[bi];
      tauntZh = boss.tauntsBossMissZh[bi];
    } else if (playerCorrect && bossCorrect && playerMs <= bossMs) {
      outcome = 'speed';
      bossDmg = 22;
      playerDmg = 0;
      tauntEn = '';
      tauntZh = '';
    } else if (playerCorrect && bossCorrect && playerMs > bossMs) {
      outcome = 'clash';
      bossDmg = 14;
      playerDmg = 8;
      tauntEn = '';
      tauntZh = '';
    } else if (!playerCorrect && bossCorrect) {
      outcome = timedOut ? 'timeout' : 'humiliated';
      bossDmg = 0;
      playerDmg = timedOut ? 32 : 26;
      var ti = Math.floor(rTaunt * boss.tauntsHitPlayerEn.length);
      tauntEn = boss.tauntsHitPlayerEn[ti];
      tauntZh = boss.tauntsHitPlayerZh[ti];
    } else {
      outcome = 'mutual';
      bossDmg = 10;
      playerDmg = 10;
      tauntEn = '';
      tauntZh = '';
    }

    return {
      bossId: boss.id,
      bossCorrect: bossCorrect,
      bossMs: bossMs,
      outcome: outcome,
      bossDmg: bossDmg,
      playerDmg: playerDmg,
      tauntEn: tauntEn,
      tauntZh: tauntZh,
    };
  }

  /**
   * Escalating tempo & shot-clock config for Sudden Death (1-life endless survival).
   */
  function suddenDeathConfig(survivedCount) {
    var n = survivedCount || 0;
    if (n >= 20) return { tier: 4, labelEn: 'KEYNOTE HELL', labelZh: '发布会地狱', timerSec: 5.0, playbackRate: 1.24 };
    if (n >= 12) return { tier: 3, labelEn: 'CODE REVIEW', labelZh: '代码评审高压', timerSec: 6.5, playbackRate: 1.16 };
    if (n >= 5) return { tier: 2, labelEn: 'STANDUP PACE', labelZh: '站会加速', timerSec: 8.0, playbackRate: 1.08 };
    return { tier: 1, labelEn: 'WARMUP', labelZh: '热身阶段', timerSec: 10.0, playbackRate: 1.0 };
  }

  function suddenDeathRank(survived) {
    var n = survived || 0;
    if (n >= 25) return { grade: 'S+', en: 'Immortal Principal', zh: '活化石级架构神', color: '#c6ff4d', emoji: '👑' };
    if (n >= 16) return { grade: 'S', en: 'Unkillable Staff', zh: '会议室不死战神', color: '#64d2ff', emoji: '⚡' };
    if (n >= 9) return { grade: 'A', en: 'Senior Survivor', zh: '资深防社死老兵', color: '#c084fc', emoji: '🛡️' };
    if (n >= 4) return { grade: 'B', en: 'Survived Standup', zh: '勉强熬过早会', color: '#ffb627', emoji: '😅' };
    return { grade: 'D', en: 'Instant Meeting Death', zh: '开场三秒即社死', color: '#ff4d3d', emoji: '💀' };
  }

  /**
   * Arcade scoring & Fever multiplier for 60s Blitz.
   */
  function scoreBlitzAnswer(correct, prevStreak) {
    if (!correct) {
      return { points: 0, streak: 0, multiplier: 1, timeDeltaSec: -3 };
    }
    var streak = (prevStreak || 0) + 1;
    var mult = streak >= 10 ? 4 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
    var bonusSec = streak % 3 === 0 ? 2 : 0;
    return {
      points: 100 * mult,
      streak: streak,
      multiplier: mult,
      timeDeltaSec: bonusSec,
    };
  }

  /**
   * Holy Wars camp alignment calculator — turns contested choices into a shareable tribe verdict.
   */
  function evaluateWarAlignment(choices) {
    var list = choices || [];
    var total = list.length || 1;
    var creatorCount = list.filter(function (c) { return c.pickedReal; }).length;
    var creatorPct = Math.round((creatorCount / total) * 100);
    var rebelPct = 100 - creatorPct;

    // Pick the spiciest rebel pick (or closest 50/50 split) as the "hill you die on"
    var hill = null;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].pickedReal) { hill = list[i]; break; }
    }
    if (!hill && list.length > 0) hill = list[0];

    var archetype;
    if (creatorPct >= 80) {
      archetype = {
        id: 'purist',
        emoji: '⚖️',
        color: '#c6ff4d',
        en: 'Creator Purist',
        zh: '原教旨正音卫士',
      };
    } else if (creatorPct >= 55) {
      archetype = {
        id: 'pragmatist',
        emoji: '🤝',
        color: '#64d2ff',
        en: 'Pragmatic Diplomat',
        zh: '实用主义端水大师',
      };
    } else if (creatorPct >= 30) {
      archetype = {
        id: 'rebel',
        emoji: '🏴‍☠️',
        color: '#ffb627',
        en: 'Chaos Rebel',
        zh: '开源江湖反骨仔',
      };
    } else {
      archetype = {
        id: 'menace',
        emoji: '🔥',
        color: '#ff4d3d',
        en: 'Pure Agent of Chaos',
        zh: '圣战拱火总教主',
      };
    }

    return {
      creatorCount: creatorCount,
      rebelCount: list.length - creatorCount,
      creatorPct: creatorPct,
      rebelPct: rebelPct,
      archetype: archetype,
      hillWord: hill ? hill.entry.word : '',
      hillEn: hill ? (hill.pickedReal ? hill.entry.realEn : hill.entry.trapEn) : '',
      hillZh: hill ? (hill.pickedReal ? hill.entry.realZh : hill.entry.trapZh) : '',
    };
  }

  /**
   * Compare a single turn against a 1v1 Ghost rival.
   */
  function compareGhostTurn(playerHit, playerMs, ghostHit, ghostMs) {
    if (playerHit && !ghostHit) return { winner: 'player', deltaMs: null };
    if (!playerHit && ghostHit) return { winner: 'ghost', deltaMs: null };
    if (!playerHit && !ghostHit) return { winner: 'tie', deltaMs: null };
    if (typeof ghostMs !== 'number' || ghostMs <= 0) return { winner: 'tie', deltaMs: null };
    var delta = Math.round((playerMs || 0) - ghostMs);
    if (delta < -100) return { winner: 'player', deltaMs: delta };
    if (delta > 100) return { winner: 'ghost', deltaMs: delta };
    return { winner: 'tie', deltaMs: delta };
  }

  /**
   * Compute points for a single Classic answer.
   * Correct answers earn 100 base + speed bonus (0..50 for <8s) + streak bonus (20 * (streak - 1), cap 80).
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
      return { grade: 'S', en: 'Native-Level Menace', zh: '硅谷原生大佬', color: '#c6ff4d', emoji: '👑' };
    }
    if (ratio >= 0.8) {
      return { grade: 'A', en: 'Standup Legend', zh: '会议室稳如老狗', color: '#64d2ff', emoji: '⚡' };
    }
    if (ratio >= 0.6) {
      return { grade: 'B', en: 'Meeting Survivor', zh: '外企惊险存活', color: '#ffb627', emoji: '😅' };
    }
    if (ratio >= 0.4) {
      return { grade: 'C', en: 'Accent Gambler', zh: '开口全靠蒙', color: '#ff8a3d', emoji: '😬' };
    }
    return { grade: 'D', en: 'Certified Meeting Menace', zh: '会议室社死之王', color: '#ff4d3d', emoji: '💀' };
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
   * Preserves vowels so minimal-pair traps (Claude/cloud, Suite/suit, Gauge/gouge) never false-pass.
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

  /**
   * Build a deterministic round from an explicit list of slugs (for Custom Team Roast quizzes).
   */
  function buildCustomRound(entries, slugs, seedStr) {
    var bySlug = {};
    entries.forEach(function (e) { bySlug[e.slug] = e; });
    var picked = [];
    var seen = {};
    (slugs || []).forEach(function (s) {
      if (bySlug[s] && !seen[s] && picked.length < 15) {
        seen[s] = true;
        picked.push(bySlug[s]);
      }
    });
    return assignSlots(picked, seedStr + '|custom');
  }

  /**
   * Compact URL codec for Custom Team Roast quizzes: "<title>|<idx1,idx2,...>"
   */
  function encodeCustomDeck(entries, title, slugs) {
    var idxBySlug = {};
    entries.forEach(function (e, idx) { idxBySlug[e.slug] = idx; });
    var indices = [];
    var seen = {};
    (slugs || []).forEach(function (s) {
      var idx = idxBySlug[s];
      if (typeof idx === 'number' && !seen[idx] && indices.length < 12) {
        seen[idx] = true;
        indices.push(idx);
      }
    });
    var cleanTitle = String(title || '').replace(/[|\r\n<>]/g, ' ').trim().slice(0, 36) || 'Team Roast';
    return cleanTitle + '|' + indices.join(',');
  }

  function decodeCustomDeck(entries, raw) {
    if (!raw || typeof raw !== 'string') return null;
    var sep = raw.lastIndexOf('|');
    if (sep <= 0) return null;
    var title = raw.slice(0, sep).trim().slice(0, 36);
    var idxStr = raw.slice(sep + 1);
    if (!/^\d{1,3}(,\d{1,3}){2,14}$/.test(idxStr)) return null;
    var slugs = [];
    var seen = {};
    idxStr.split(',').forEach(function (tok) {
      var idx = parseInt(tok, 10);
      if (idx >= 0 && idx < entries.length && !seen[idx]) {
        seen[idx] = true;
        slugs.push(entries[idx].slug);
      }
    });
    if (slugs.length < 3) return null;
    return { title: title || 'Team Roast', slugs: slugs };
  }

  function buildDuelUrl(baseUrl, opts) {
    var cleanBase = String(baseUrl || 'https://pronounce.renlab.ai/duel').split('?')[0].split('#')[0];
    var params = [];
    if (opts.mode && opts.mode !== 'classic' && MODE_IDS.indexOf(opts.mode) !== -1) {
      params.push('mode=' + encodeURIComponent(opts.mode));
    }
    if (opts.boss && BOSSES[opts.boss]) {
      params.push('boss=' + encodeURIComponent(opts.boss));
    }
    if (opts.custom) {
      params.push('custom=' + encodeURIComponent(String(opts.custom).slice(0, 120)));
    }
    params.push('deck=' + encodeURIComponent(opts.deck || 'today'));
    params.push('seed=' + encodeURIComponent(opts.seed || todayISO()));
    if (opts.rival) params.push('rival=' + encodeURIComponent(String(opts.rival).slice(0, 20)));
    if (typeof opts.rhits === 'number') params.push('rhits=' + opts.rhits);
    if (typeof opts.rpts === 'number') params.push('rpts=' + opts.rpts);
    if (Array.isArray(opts.rmarks) && opts.rmarks.length > 0) {
      params.push('rmarks=' + opts.rmarks.slice(0, 40).map(function (m) { return m ? '1' : '0'; }).join(''));
    }
    if (Array.isArray(opts.rtms) && opts.rtms.length > 0) {
      var encoded = opts.rtms.slice(0, 40).map(function (ms) {
        return Math.min(999, Math.max(1, Math.round((ms || 0) / 100)));
      }).join(',');
      params.push('rtms=' + encoded);
    }
    if (opts.lang) params.push('lang=' + encodeURIComponent(opts.lang));
    return cleanBase + '?' + params.join('&');
  }

  function parseDuelParams(searchStr) {
    var raw = String(searchStr || '').replace(/^\?/, '');
    var out = {
      mode: null,
      boss: null,
      custom: null,
      deck: null,
      seed: null,
      rival: null,
      rhits: null,
      rpts: null,
      rmarks: null,
      rtms: null,
      lang: null,
    };
    if (!raw) return out;
    raw.split('&').forEach(function (pair) {
      var eq = pair.indexOf('=');
      if (eq === -1) return;
      var k = decodeURIComponent(pair.slice(0, eq));
      var v = decodeURIComponent(pair.slice(eq + 1));
      if (k === 'mode' && MODE_IDS.indexOf(v) !== -1) out.mode = v;
      if (k === 'boss' && BOSSES[v]) out.boss = v;
      if (k === 'custom' && v.indexOf('|') > 0 && v.length <= 120) out.custom = v;
      if (k === 'deck' && /^(today|daily|ai|dev|papers|wars|fresh|mix)$/.test(v)) out.deck = v;
      if (k === 'seed' && /^[A-Za-z0-9_-]{4,24}$/.test(v)) out.seed = v;
      if (k === 'rival') out.rival = v.trim().slice(0, 20);
      if (k === 'rhits' && /^\d{1,3}$/.test(v)) out.rhits = parseInt(v, 10);
      if (k === 'rpts' && /^\d{1,6}$/.test(v)) out.rpts = parseInt(v, 10);
      if (k === 'rmarks' && /^[01]{1,40}$/.test(v)) {
        out.rmarks = v.split('').map(function (c) { return c === '1'; });
      }
      if (k === 'rtms' && /^\d{1,3}(,\d{1,3}){0,39}$/.test(v)) {
        out.rtms = v.split(',').map(function (s) { return parseInt(s, 10) * 100; });
      }
      if (k === 'lang' && (v === 'en' || v === 'zh')) out.lang = v;
    });
    return out;
  }

  function buildShareText(opts) {
    var mode = opts.mode || 'classic';
    var marks = opts.marks || [];
    var hits = marks.filter(Boolean).length;
    var total = marks.length || 10;
    var grid = marks.slice(0, 15).map(function (m) { return m ? '🟩' : '🟥'; }).join('');
    var lang = opts.lang === 'zh' ? 'zh' : 'en';
    var url = opts.duelUrl || 'https://pronounce.renlab.ai/duel';

    if (mode === 'boss') {
      var boss = BOSSES[opts.bossId] || BOSSES.staff;
      var won = Boolean(opts.bossWon);
      if (lang === 'zh') {
        return [
          '⚔️ 发音对不对 · BOSS 死斗（' + boss.icon + ' ' + boss.nameZh + '）',
          won
            ? '🏆 KO 获胜！剩余血量 ' + (opts.playerHp || 0) + ' HP · ' + hits + '/' + total + ' 命中'
            : '💀 被 BOSS 处决（BOSS 剩 ' + (opts.bossHp || 0) + ' HP）· ' + hits + '/' + total + ' 命中',
          grid,
          '敢不敢用同一套题干翻这个 BOSS：',
          url,
        ].join('\n');
      }
      return [
        '⚔️ Say-It Arena · BOSS BATTLE vs ' + boss.icon + ' ' + boss.nameEn,
        won
          ? '🏆 BOSS KO\'D with ' + (opts.playerHp || 0) + ' HP left (' + hits + '/' + total + ' hits)'
          : '💀 FIRED by ' + boss.nameEn + ' (Boss had ' + (opts.bossHp || 0) + ' HP left)',
        grid,
        'Try surviving the exact same Boss seed:',
        url,
      ].join('\n');
    }

    if (mode === 'sudden') {
      var survived = typeof opts.survived === 'number' ? opts.survived : hits;
      var sRank = suddenDeathRank(survived);
      var killer = opts.killedBy || '';
      if (lang === 'zh') {
        return [
          '💀 发音对不对 · 一命地狱连胜挑战',
          sRank.emoji + ' 连续存活 ' + survived + ' 词（' + sRank.zh + '）' + (killer ? ' · 死于「' + killer + '」' : ' · 120 词全通关！'),
          '⚔️ 敢不敢用同一套生死序列破我纪录：',
          url,
        ].join('\n');
      }
      return [
        '💀 Say-It Arena · SUDDEN DEATH (1 HP)',
        sRank.emoji + ' Survived ' + survived + ' words (' + sRank.en + ')' + (killer ? ' — killed by "' + killer + '"' : ' — CLEARED ALL 120!'),
        '⚔️ Bet you die earlier on this exact seed:',
        url,
      ].join('\n');
    }

    if (mode === 'blitz') {
      if (lang === 'zh') {
        return [
          '⏱️ 发音对不对 · 60 秒极速抢答',
          '⚡ 60 秒拿下 ' + hits + ' 词 · ' + (opts.points || 0) + ' 分' + (opts.maxCombo >= 3 ? ' · 最高 ' + opts.maxCombo + ' 连击狂热' : ''),
          '⚔️ 同题 60 秒看你能刷几分：',
          url,
        ].join('\n');
      }
      return [
        '⏱️ Say-It Arena · 60s BLITZ',
        '⚡ Cleared ' + hits + ' traps in 60s · ' + (opts.points || 0) + ' pts' + (opts.maxCombo >= 3 ? ' · ' + opts.maxCombo + 'x Fever' : ''),
        '⚔️ Beat my 60s score on the exact same words:',
        url,
      ].join('\n');
    }

    if (mode === 'wars') {
      var align = opts.alignment || { creatorPct: 50, rebelPct: 50, archetype: { emoji: '🔥', en: 'Chaos Rebel', zh: '圣战反骨仔' }, hillWord: 'GIF' };
      if (lang === 'zh') {
        return [
          '🔥 发音对不对 · 程序员千古圣战阵营',
          align.archetype.emoji + ' 我的阵营：' + align.archetype.zh + '（正统派 ' + align.creatorPct + '% / 反骨派 ' + align.rebelPct + '%）',
          align.hillWord ? '🚩 死守阵地：' + align.hillWord + ' → ' + align.hillZh : '',
          '来测测你站哪一边：',
          url,
        ].filter(Boolean).join('\n');
      }
      return [
        '🔥 Say-It Arena · DEV HOLY WARS',
        align.archetype.emoji + ' Alignment: ' + align.archetype.en + ' (' + align.creatorPct + '% Purist / ' + align.rebelPct + '% Rebel)',
        align.hillWord ? '🚩 Hill I die on: ' + align.hillWord + ' = ' + align.hillEn : '',
        'Pick your side on the same 10 holy wars:',
        url,
      ].filter(Boolean).join('\n');
    }

    // Classic 10 / 1v1 Ghost Duel
    var rank = rankForHits(hits, total);
    if (lang === 'zh') {
      var deckZh = {
        today: '每日10题', daily: '职场防社死', ai: 'AI圈不翻车', dev: '程序员地狱',
        papers: '论文大佬地狱', wars: '千古圣战', fresh: '2026新词坑', mix: '120词大乱斗',
      }[opts.deck] || '每日10题';
      return [
        '🔊 发音对不对大对决 · ' + deckZh,
        grid + '  ' + hits + '/' + total + '（' + (opts.points || 0) + '分）',
        rank.emoji + ' 段位：' + rank.zh + (opts.maxCombo >= 3 ? ' · 最高 ' + opts.maxCombo + ' 连击' : ''),
        '⚔️ 敢不敢用同一套 10 道题来破我纪录（实时幽灵竞速）：',
        url,
      ].join('\n');
    }

    var deckEn = {
      today: 'Daily 10', daily: 'Workplace Traps', ai: 'AI Frontier', dev: 'Dev Hell',
      papers: 'Papers & Legends', wars: 'Holy Wars', fresh: '2026 Frontier', mix: '120-Word Chaos',
    }[opts.deck] || 'Daily 10';
    return [
      '🔊 Say-It Duel · ' + deckEn + (opts.deck === 'today' ? ' (' + opts.seed + ')' : ''),
      grid + '  ' + hits + '/' + total + ' (' + (opts.points || 0) + ' pts)',
      rank.emoji + ' Rank: ' + rank.en + (opts.maxCombo >= 3 ? ' · ' + opts.maxCombo + 'x streak' : ''),
      '⚔️ Race my live ghost on the exact same 10 words:',
      url,
    ].join('\n');
  }

  return {
    DECK_IDS: DECK_IDS,
    MODE_IDS: MODE_IDS,
    BOSSES: BOSSES,
    fnv1a: fnv1a,
    todayISO: todayISO,
    prevDayISO: prevDayISO,
    randomSeedCode: randomSeedCode,
    buildRound: buildRound,
    buildBossRound: buildBossRound,
    buildCustomRound: buildCustomRound,
    encodeCustomDeck: encodeCustomDeck,
    decodeCustomDeck: decodeCustomDeck,
    resolveBossTurn: resolveBossTurn,
    suddenDeathConfig: suddenDeathConfig,
    suddenDeathRank: suddenDeathRank,
    scoreBlitzAnswer: scoreBlitzAnswer,
    evaluateWarAlignment: evaluateWarAlignment,
    compareGhostTurn: compareGhostTurn,
    scoreAnswer: scoreAnswer,
    rankForHits: rankForHits,
    evaluateSpoken: evaluateSpoken,
    buildDuelUrl: buildDuelUrl,
    parseDuelParams: parseDuelParams,
    buildShareText: buildShareText,
  };
});
