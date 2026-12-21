/* Say-It Duel — Web H5 interactive controller (Ear Duel + Speak Mode + 1v1 Seeded PK + Score Card PNG) */
(function () {
  'use strict';

  var E = window.SayItDuelEngine;
  var DECK = window.DUEL_DECK || [];
  if (!E || !DECK.length) return;

  var I18N = {
    en: {
      brand: 'SAY IT RIGHT!',
      heroTag: 'EAR DUEL · 60 TRAP WORDS',
      heroTitle: 'Two clips. One is real.',
      heroSub: 'Listen to how everyone says it wrong vs. how the creator says it. Pick the real one — then dare a friend on the exact same 10 words.',
      playDaily: '▶ Play Today\'s 10',
      chooseDeck: 'OR PICK A DECK',
      modeEar: '🎧 Ear Duel',
      modeSpeak: '🎤 Speak Mode',
      decks: {
        daily: { icon: '💼', name: 'Workplace Traps', desc: 'Cache, Queue, Suite, Niche, Colonel…' },
        ai: { icon: '🤖', name: 'AI Frontier', desc: 'arXiv, Claude, Gemini, NCCL, Paseo…' },
        dev: { icon: '⚡', name: 'Dev Hell', desc: 'nginx, Vite, Iosevka, Pkl, Guix, Tcl…' },
        mix: { icon: '🎲', name: 'Chaos Mix', desc: '10 random traps across all 60 words' },
      },
      rivalKicker: '⚔️ 1v1 PRONUNCIATION CHALLENGE',
      rivalBanner: function (r, h, p) { return r + ' scored ' + h + '/10 (' + p + ' pts) on these exact 10 words. Beat them.'; },
      acceptDuel: '⚔️ Accept Duel (Same 10 Words)',
      qOf: function (i, n) { return 'WORD ' + (i + 1) + ' OF ' + n; },
      earHint: 'Tap both clips, then pick the REAL pronunciation',
      speakHint: 'Tap the mic and say this word aloud in English',
      soundA: 'SOUND A',
      soundB: 'SOUND B',
      play: '▶ Play',
      playing: '🔊 Playing…',
      heard: '✓ Replay',
      pickA: 'Pick A',
      pickB: 'Pick B',
      realTag: '✅ REAL',
      trapTag: '💀 TRAP',
      nailedIt: '✅ NAILED IT!',
      busted: '💀 BUSTED!',
      caughtTrap: 'Classic trap:',
      nextWord: 'Next Word →',
      seeVerdict: 'See Final Verdict →',
      micTap: 'Tap mic & speak clearly',
      micListening: 'Listening… say it now!',
      micNoSupport: 'Mic speech recognition is not supported in this browser.',
      switchToEar: 'Switch to Ear Duel (works everywhere) →',
      micHeard: function (t) { return 'Mic heard: "' + t + '"'; },
      micEmpty: 'Didn\'t catch that — tap again or switch to Ear Duel.',
      namePlaceholder: 'Your name for 1v1 challenge link (optional)',
      challengeBtn: '⚔️ Copy 1v1 Challenge Link',
      postX: '𝕏 Post on X',
      saveCard: '🖼 Save Score Card',
      copyText: '📋 Copy Result',
      playAgain: '↻ New Random 10',
      backHome: '← All Decks',
      autopsyTitle: 'ROUND RECEIPTS (TAP TO HEAR REAL)',
      beatWin: function (r, mh, rh) { return '🏆 YOU BEAT ' + r + '! (' + mh + '/10 vs ' + rh + '/10)'; },
      beatLose: function (r, mh, rh) { return '💀 ' + r + ' STILL OWNS YOU! (' + mh + '/10 vs ' + rh + '/10)'; },
      beatTie: function (r, mh) { return '🤝 DEAD HEAT WITH ' + r + '! (Both ' + mh + '/10)'; },
      copiedLink: '1v1 challenge link copied — send it to a friend!',
      copiedText: 'Score copied — paste it anywhere!',
      savedCard: 'Score card saved!',
      streakText: function (n) { return '🔥 ' + n + '-day streak'; },
      pts: 'pts',
      combo: function (n) { return '🔥 ' + n + 'x COMBO'; },
      footerHtml: 'Built on <a href="/">Pronounce</a> (2,013 sourced dev words) · <a href="https://github.com/anzy-renlab-ai/pronounce" target="_blank" rel="noopener">GitHub</a>',
    },
    zh: {
      brand: '发音对不对！',
      heroTag: '听声辨真假 · 60 个高社死词',
      heroTitle: '两段发音，只有一个是真的',
      heroSub: '一段是大家天天念错的翻车音，一段是创始人/词典实锤的标准音。盲听二选一，打完把同一套 10 题甩给朋友 PK！',
      playDaily: '▶ 挑战今日 10 题',
      chooseDeck: '或直接选一个专场',
      modeEar: '🎧 盲听 PK（全端秒玩）',
      modeSpeak: '🎤 张嘴挑战（麦克风）',
      decks: {
        daily: { icon: '💼', name: '职场日常防社死', desc: 'Cache, Queue, Suite, Niche, Colonel…' },
        ai: { icon: '🤖', name: 'AI 圈不翻车', desc: 'arXiv, Claude, Gemini, NCCL, Paseo…' },
        dev: { icon: '⚡', name: '硬核程序员地狱', desc: 'nginx, Vite, Iosevka, Pkl, Guix, Tcl…' },
        mix: { icon: '🎲', name: '全词库大乱斗', desc: '60 个社死词里随机狂抽 10 题' },
      },
      rivalKicker: '⚔️ 好友 1v1 同题战书',
      rivalBanner: function (r, h, p) { return r + ' 在这 10 道原题拿下 ' + h + '/10（' + p + ' 分），敢不敢来破纪录？'; },
      acceptDuel: '⚔️ 立刻应战（完全同题）',
      qOf: function (i, n) { return '第 ' + (i + 1) + ' / ' + n + ' 题'; },
      earHint: '先点两个喇叭听一耳朵，再选出真正的读音',
      speakHint: '点麦克风，用英文大声念出这个词',
      soundA: '读法 A',
      soundB: '读法 B',
      play: '▶ 点我听',
      playing: '🔊 播放中…',
      heard: '✓ 再听一遍',
      pickA: '选 A 是真的',
      pickB: '选 B 是真的',
      realTag: '✅ 真读音',
      trapTag: '💀 翻车音',
      nailedIt: '✅ 听准了！',
      busted: '💀 社死翻车！',
      caughtTrap: '你踩了经典坑：',
      nextWord: '下一题 →',
      seeVerdict: '查看社死段位战报 →',
      micTap: '点麦克风，念出这个词',
      micListening: '正在听…现在读出来！',
      micNoSupport: '当前浏览器不支持网页麦克风识别',
      switchToEar: '切回「盲听 PK」（所有手机都能玩）→',
      micHeard: function (t) { return '系统听到你说："' + t + '"'; },
      micEmpty: '没听清，点一下再试，或切回盲听模式。',
      namePlaceholder: '填个昵称印在战书上（可选）',
      challengeBtn: '⚔️ 复制 1v1 同题战书链接',
      postX: '𝕏 发到 X 挑衅',
      saveCard: '🖼 保存段位战报图',
      copyText: '📋 复制战绩文字',
      playAgain: '↻ 再来随机 10 题',
      backHome: '← 返回选场',
      autopsyTitle: '本局翻车与实锤清单（点 ▶ 复听标准音）',
      beatWin: function (r, mh, rh) { return '🏆 你赢了 ' + r + '！（' + mh + '/10 vs ' + rh + '/10）'; },
      beatLose: function (r, mh, rh) { return '💀 没打过 ' + r + '！（' + mh + '/10 vs ' + rh + '/10）'; },
      beatTie: function (r, mh) { return '🤝 和 ' + r + ' 打成平手！（都是 ' + mh + '/10）'; },
      copiedLink: '1v1 同题战书已复制，快发微信/群里挑衅！',
      copiedText: '战绩已复制，直接粘贴分享！',
      savedCard: '战报图已保存！',
      streakText: function (n) { return '🔥 已连续打卡 ' + n + ' 天'; },
      pts: '分',
      combo: function (n) { return '🔥 ' + n + ' 连击'; },
      footerHtml: '词库源自开源项目 <a href="/zh">Pronounce</a>（2,013 词） · <a href="https://github.com/anzy-renlab-ai/pronounce" target="_blank" rel="noopener">GitHub</a>',
    },
  };

  var urlParams = E.parseDuelParams(window.location.search);
  var defaultLang = urlParams.lang || (navigator.language && navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');

  var state = {
    lang: defaultLang,
    sfxOn: true,
    playMode: 'ear', // 'ear' | 'speak'
    screen: 'home',  // 'home' | 'play' | 'result'
    deck: urlParams.deck || 'today',
    seed: urlParams.seed || E.todayISO(),
    rival: urlParams.rival ? { name: urlParams.rival, hits: urlParams.rhits, pts: urlParams.rpts } : null,
    questions: [],
    idx: 0,
    marks: [],
    points: 0,
    streak: 0,
    maxCombo: 0,
    qStartAt: 0,
    answered: false,
    pickedSlot: null,
    spokenResult: null,
    playedA: false,
    playedB: false,
    playingSlot: null,
    playerName: '',
  };

  try {
    state.playerName = localStorage.getItem('duel-name') || '';
  } catch (e) {}

  var activeAudio = null;
  var audioCache = {};
  var sfxCtx = null;

  function t() { return I18N[state.lang]; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function playSfx(kind, combo) {
    if (!state.sfxOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === 'suspended') sfxCtx.resume();
      var now = sfxCtx.currentTime;
      var osc = sfxCtx.createOscillator();
      var gain = sfxCtx.createGain();
      osc.connect(gain);
      gain.connect(sfxCtx.destination);
      if (kind === 'hit') {
        var base = 523.25 * Math.pow(1.06, Math.min(combo || 1, 7) - 1);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.12);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.23);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.22);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } catch (e) {}
  }

  function stopAudio() {
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch (e) {}
      activeAudio = null;
    }
    state.playingSlot = null;
  }

  function preloadPair(q) {
    if (!q) return;
    [q.audioA, q.audioB].forEach(function (src) {
      if (!audioCache[src]) {
        var a = new Audio(src);
        a.preload = 'auto';
        audioCache[src] = a;
      }
    });
  }

  function playClip(src, slotTag, onDone) {
    stopAudio();
    var audio = audioCache[src] || new Audio(src);
    audioCache[src] = audio;
    activeAudio = audio;
    state.playingSlot = slotTag;
    if (slotTag === 'A') state.playedA = true;
    if (slotTag === 'B') state.playedB = true;
    updatePlayingUI();

    audio.currentTime = 0;
    audio.onended = function () {
      if (activeAudio === audio) {
        state.playingSlot = null;
        activeAudio = null;
        updatePlayingUI();
      }
      if (onDone) onDone();
    };
    audio.onerror = function () {
      state.playingSlot = null;
      updatePlayingUI();
    };
    var p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        state.playingSlot = null;
        updatePlayingUI();
      });
    }
  }

  function updatePlayingUI() {
    ['A', 'B'].forEach(function (slot) {
      var pad = document.getElementById('pad-' + slot);
      var lbl = document.getElementById('play-lbl-' + slot);
      if (!pad || !lbl) return;
      var isPlaying = state.playingSlot === slot;
      var wasPlayed = slot === 'A' ? state.playedA : state.playedB;
      pad.classList.toggle('playing', isPlaying);
      lbl.textContent = isPlaying ? t().playing : wasPlayed ? t().heard : t().play;
    });
  }

  function readDailyStreak() {
    try { return JSON.parse(localStorage.getItem('duel-daily-streak') || 'null'); }
    catch (e) { return null; }
  }

  function bumpDailyStreak() {
    var today = E.todayISO();
    var prev = readDailyStreak();
    var next;
    if (prev && prev.last === today) next = prev;
    else if (prev && prev.last === E.prevDayISO(today)) next = { last: today, n: prev.n + 1 };
    else next = { last: today, n: 1 };
    try { localStorage.setItem('duel-daily-streak', JSON.stringify(next)); } catch (e) {}
    return next;
  }

  function startRound(deckId, customSeed, keepRival) {
    stopAudio();
    state.deck = deckId;
    if (customSeed) state.seed = customSeed;
    else if (deckId === 'today') state.seed = E.todayISO();
    else state.seed = E.randomSeedCode();

    if (!keepRival) state.rival = null;
    state.questions = E.buildRound(DECK, state.deck, state.seed, 10);
    state.idx = 0;
    state.marks = [];
    state.points = 0;
    state.streak = 0;
    state.maxCombo = 0;
    state.answered = false;
    state.pickedSlot = null;
    state.spokenResult = null;
    state.playedA = false;
    state.playedB = false;
    state.qStartAt = Date.now();
    state.screen = 'play';
    preloadPair(state.questions[0]);
    preloadPair(state.questions[1]);
    render();
  }

  function lockAnswer(correct, meta) {
    if (state.answered) return;
    stopAudio();
    state.answered = true;
    state.pickedSlot = meta.slot || null;
    state.spokenResult = meta.spoken || null;

    var scored = E.scoreAnswer(correct, Date.now() - state.qStartAt, state.streak);
    state.points += scored.points;
    state.streak = scored.streak;
    if (state.streak > state.maxCombo) state.maxCombo = state.streak;
    state.marks.push(Boolean(correct));
    state.lastPoints = scored.points;

    playSfx(correct ? 'hit' : 'miss', state.streak);
    render(correct ? 'pop' : 'shake');
    preloadPair(state.questions[state.idx + 1]);
  }

  function nextQuestion() {
    stopAudio();
    state.idx += 1;
    if (state.idx >= state.questions.length) {
      if (state.deck === 'today') bumpDailyStreak();
      state.screen = 'result';
      render();
      return;
    }
    state.answered = false;
    state.pickedSlot = null;
    state.spokenResult = null;
    state.playedA = false;
    state.playedB = false;
    state.qStartAt = Date.now();
    preloadPair(state.questions[state.idx + 1]);
    render();
  }

  function startSpeechRecognition() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var statusEl = document.getElementById('mic-status');
    var btnEl = document.getElementById('mic-btn');
    if (!SR) {
      if (statusEl) statusEl.textContent = t().micNoSupport;
      return;
    }
    stopAudio();
    var rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 5;

    if (btnEl) btnEl.classList.add('listening');
    if (statusEl) statusEl.textContent = t().micListening;

    var done = false;
    rec.onresult = function (ev) {
      done = true;
      if (btnEl) btnEl.classList.remove('listening');
      var alts = [];
      var res0 = ev.results && ev.results[0];
      if (res0) {
        for (var i = 0; i < res0.length; i++) alts.push(res0[i].transcript);
      }
      var q = state.questions[state.idx];
      var evalRes = E.evaluateSpoken(alts, q.entry);
      lockAnswer(evalRes.correct, { spoken: evalRes });
    };
    rec.onerror = function () {
      done = true;
      if (btnEl) btnEl.classList.remove('listening');
      if (statusEl) statusEl.textContent = t().micEmpty;
    };
    rec.onend = function () {
      if (btnEl) btnEl.classList.remove('listening');
      if (!done && statusEl) statusEl.textContent = t().micEmpty;
    };
    try { rec.start(); } catch (e) {
      if (btnEl) btnEl.classList.remove('listening');
      if (statusEl) statusEl.textContent = t().micEmpty;
    }
  }

  function buildCurrentDuelUrl() {
    var base = window.location.origin && window.location.origin.startsWith('http')
      ? window.location.origin + window.location.pathname
      : 'https://pronounce.renlab.ai/duel';
    return E.buildDuelUrl(base, {
      deck: state.deck,
      seed: state.seed,
      rival: state.playerName || (state.lang === 'zh' ? '神秘挑战者' : 'Challenger'),
      rhits: state.marks.filter(Boolean).length,
      rpts: state.points,
      lang: state.lang,
    });
  }

  function copyStr(str, toastMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(function () { showToast(toastMsg); }).catch(function () {
        fallbackCopy(str, toastMsg);
      });
    } else {
      fallbackCopy(str, toastMsg);
    }
  }

  function fallbackCopy(str, toastMsg) {
    var ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(toastMsg); } catch (e) {}
    document.body.removeChild(ta);
  }

  function downloadScoreCard() {
    var W = 1200, H = 630;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var hits = state.marks.filter(Boolean).length;
    var total = state.marks.length || 10;
    var rank = E.rankForHits(hits, total);
    var isZh = state.lang === 'zh';

    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, W, H);

    // Card frame
    ctx.fillStyle = '#15171e';
    ctx.strokeStyle = '#272b38';
    ctx.lineWidth = 3;
    roundRect(ctx, 32, 32, W - 64, H - 64, 26);
    ctx.fill();
    ctx.stroke();

    // Accent strip on left
    ctx.fillStyle = rank.color;
    roundRect(ctx, 32, 32, 14, H - 64, 7);
    ctx.fill();

    // Brand kicker
    ctx.fillStyle = '#8d95a6';
    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(isZh ? 'SAY IT RIGHT! · 发音对不对大对决' : 'SAY IT RIGHT! · PRONUNCIATION EAR DUEL', 86, 98);

    // Big Rank
    ctx.fillStyle = rank.color;
    ctx.font = '900 58px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(rank.emoji + ' ' + (isZh ? rank.zh : rank.en), 86, 186);

    // Score stats
    ctx.fillStyle = '#f7f4ec';
    ctx.font = '800 34px ui-monospace, SFMono-Regular, Menlo, monospace';
    var scoreLine = hits + ' / ' + total + '   ·   ' + state.points + (isZh ? ' 分' : ' pts');
    if (state.maxCombo >= 3) scoreLine += '   ·   🔥 ' + state.maxCombo + (isZh ? ' 连击' : 'x combo');
    ctx.fillText(scoreLine, 86, 248);

    // 10 visual tiles
    var tileW = 86, tileH = 54, gap = 14, startX = 86, startY = 290;
    for (var i = 0; i < total; i++) {
      ctx.fillStyle = state.marks[i] ? '#c6ff4d' : '#ff4d3d';
      roundRect(ctx, startX + i * (tileW + gap), startY, tileW, tileH, 12);
      ctx.fill();
    }

    // Missed words callout (spoiler-safe: shows words faced, not answers)
    var missed = state.questions.filter(function (q, i) { return !state.marks[i]; }).map(function (q) { return q.entry.word; });
    ctx.fillStyle = '#a4acbc';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    var subText;
    if (missed.length === 0) {
      subText = isZh ? '零失误通关！这 10 个高社死词一个没倒。' : 'Flawless run — dodged every single pronunciation trap.';
    } else {
      subText = (isZh ? '本局翻车词：' : 'Tripped on: ') + missed.slice(0, 5).join(' · ');
    }
    ctx.fillText(subText, 86, 412);

    // Challenge CTA footer
    ctx.strokeStyle = '#272b38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 488);
    ctx.lineTo(W - 86, 488);
    ctx.stroke();

    ctx.fillStyle = '#f7f4ec';
    ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('pronounce.renlab.ai/duel', 86, 544);

    ctx.fillStyle = '#c6ff4d';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(isZh ? '敢不敢同题 1v1 破我纪录？' : 'Beat my score on the same 10 words →', W - 86, 544);
    ctx.textAlign = 'left';

    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'say-it-duel-' + hits + 'of' + total + '.png';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast(t().savedCard);
    }, 'image/png');
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderTopbar() {
    return (
      '<header class="topbar">' +
        '<a class="brand" id="go-home"><span class="brand-dot"></span><span>' + esc(t().brand) + '</span></a>' +
        '<div class="top-controls">' +
          '<button class="chip-btn" id="toggle-sfx" aria-label="Toggle sound effects">' + (state.sfxOn ? '🔊 SFX' : '🔇 SFX') + '</button>' +
          '<button class="chip-btn" id="toggle-lang">' + (state.lang === 'zh' ? 'EN' : '中文') + '</button>' +
        '</div>' +
      '</header>'
    );
  }

  function renderHome() {
    var d = t().decks;
    var ds = readDailyStreak();
    var streakHtml = ds && ds.n >= 2 ? '<div class="streak-pill">' + esc(t().streakText(ds.n)) + '</div>' : '';

    var rivalHtml = '';
    if (state.rival && state.rival.name) {
      rivalHtml =
        '<section class="rival-banner">' +
          '<div class="rival-kicker">' + esc(t().rivalKicker) + '</div>' +
          '<p class="rival-title">' + esc(t().rivalBanner(state.rival.name, state.rival.hits != null ? state.rival.hits : '?', state.rival.pts != null ? state.rival.pts : 0)) + '</p>' +
          '<button class="primary-btn crimson" id="accept-duel">' + esc(t().acceptDuel) + '</button>' +
        '</section>';
    }

    return (
      rivalHtml +
      '<div class="mode-strip">' +
        '<button class="mode-tab ' + (state.playMode === 'ear' ? 'active' : '') + '" data-mode="ear">' + esc(t().modeEar) + '</button>' +
        '<button class="mode-tab ' + (state.playMode === 'speak' ? 'active' : '') + '" data-mode="speak">' + esc(t().modeSpeak) + '</button>' +
      '</div>' +
      '<section class="hero-card">' +
        '<span class="hero-tag">' + esc(t().heroTag) + '</span>' +
        '<h1 class="hero-h1">' + esc(t().heroTitle) + '</h1>' +
        '<p class="hero-sub">' + esc(t().heroSub) + '</p>' +
        '<button class="primary-btn" id="play-today">' + esc(t().playDaily) + '</button>' +
        streakHtml +
      '</section>' +
      '<div class="section-label">' + esc(t().chooseDeck) + '</div>' +
      '<div class="deck-grid">' +
        ['ai', 'daily', 'dev', 'mix'].map(function (id) {
          return (
            '<button class="deck-btn" data-deck="' + id + '">' +
              '<span class="deck-icon">' + d[id].icon + '</span>' +
              '<span class="deck-name">' + esc(d[id].name) + '</span>' +
              '<span class="deck-desc">' + esc(d[id].desc) + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderPlay(animClass) {
    var q = state.questions[state.idx];
    var e = q.entry;
    var isZh = state.lang === 'zh';
    var dots = state.questions.map(function (_, i) {
      var cls = 'p-dot';
      if (i < state.marks.length) cls += state.marks[i] ? ' hit' : ' miss';
      else if (i === state.idx) cls += ' current';
      return '<div class="' + cls + '"></div>';
    }).join('');

    var rivalHud = state.rival && state.rival.hits != null
      ? '<span class="hud-stat">⚔️ ' + esc(state.rival.name) + ': <strong>' + state.rival.hits + '/10</strong></span>'
      : '';

    var bodyHtml = '';
    if (state.playMode === 'ear' || state.answered) {
      var slots = ['A', 'B'];
      bodyHtml = '<div class="pads">' + slots.map(function (slot) {
        var isReal = q.realSlot === slot;
        var padCls = 'pad';
        if (state.playingSlot === slot) padCls += ' playing';
        if (state.answered) {
          if (isReal) padCls += ' correct';
          else if (state.pickedSlot === slot) padCls += ' wrong';
          else padCls += ' dimmed';
        }
        var label = isReal ? (isZh ? e.realZh : e.realEn) : (isZh ? e.trapZh : e.trapEn);
        var bottomHtml = state.answered
          ? '<div class="pad-revealed"><strong>' + esc(isReal ? t().realTag : t().trapTag) + '</strong><br>' + esc(label) + '</div>'
          : '<button class="pad-pick" data-pick="' + slot + '">' + esc(slot === 'A' ? t().pickA : t().pickB) + '</button>';

        var wasPlayed = slot === 'A' ? state.playedA : state.playedB;
        var playLbl = state.playingSlot === slot ? t().playing : wasPlayed ? t().heard : t().play;

        return (
          '<div class="' + padCls + '" id="pad-' + slot + '">' +
            '<button class="pad-listen" data-play="' + slot + '">' +
              '<span class="pad-badge">' + esc(slot === 'A' ? t().soundA : t().soundB) + '</span>' +
              '<div class="wave"><span></span><span></span><span></span><span></span><span></span></div>' +
              '<span class="pad-play-lbl" id="play-lbl-' + slot + '">' + esc(playLbl) + '</span>' +
            '</button>' +
            bottomHtml +
          '</div>'
        );
      }).join('') + '</div>';
    } else {
      bodyHtml =
        '<div class="mic-zone">' +
          '<button class="mic-btn" id="mic-btn" aria-label="Speak pronunciation">🎤</button>' +
          '<div class="mic-status" id="mic-status">' + esc(t().micTap) + '</div>' +
          '<button class="text-link-btn" id="switch-to-ear">' + esc(t().switchToEar) + '</button>' +
        '</div>';
    }

    var revealHtml = '';
    if (state.answered) {
      var hit = state.marks[state.marks.length - 1];
      var spokenNote = state.spokenResult && state.spokenResult.matched
        ? '<div class="ipa-line" style="color: var(--cyan);">' + esc(t().micHeard(state.spokenResult.matched)) + '</div>'
        : '';
      var receipt = isZh ? e.receiptZh : e.receiptEn;
      var badge = isZh ? e.badgeZh : e.badgeEn;
      var btnText = state.idx === state.questions.length - 1 ? t().seeVerdict : t().nextWord;

      revealHtml =
        '<div class="reveal-box">' +
          '<div class="verdict-row">' +
            '<span class="verdict-title ' + (hit ? 'hit' : 'miss') + '">' +
              esc(hit ? t().nailedIt + ' +' + (state.lastPoints || 100) : t().busted) +
            '</span>' +
            '<span class="source-pill">' + esc(badge) + '</span>' +
          '</div>' +
          spokenNote +
          '<div class="ipa-line">' + esc(e.ipa) + ' · ' + esc(isZh ? e.realZh : e.realEn) + '</div>' +
          '<p class="receipt-text">' + esc(receipt) + ' <a href="' + esc(e.sourceUrl) + '" target="_blank" rel="noopener">↗</a></p>' +
          '<button class="primary-btn" id="next-q">' + esc(btnText) + '</button>' +
        '</div>';
    }

    return (
      '<div class="hud">' +
        '<span class="hud-stat"><strong>' + state.points + '</strong> ' + esc(t().pts) + '</span>' +
        '<span class="combo-pill ' + (state.streak >= 2 ? 'shown' : '') + '">' + esc(t().combo(state.streak)) + '</span>' +
        rivalHud +
      '</div>' +
      '<div class="progress-dots">' + dots + '</div>' +
      '<section class="stage-card ' + (animClass || '') + '">' +
        '<div class="q-counter">' + esc(t().qOf(state.idx, state.questions.length)) + '</div>' +
        '<div class="word-display">' + esc(e.word) + '</div>' +
        '<p class="prompt-hint">' + esc(state.playMode === 'speak' && !state.answered ? t().speakHint : t().earHint) + '</p>' +
        bodyHtml +
        revealHtml +
      '</section>'
    );
  }

  function renderResult() {
    var hits = state.marks.filter(Boolean).length;
    var total = state.marks.length || 10;
    var rank = E.rankForHits(hits, total);
    var isZh = state.lang === 'zh';

    var vsHtml = '';
    if (state.rival && state.rival.hits != null) {
      var rName = state.rival.name;
      if (hits > state.rival.hits || (hits === state.rival.hits && state.points > (state.rival.pts || 0))) {
        vsHtml = '<div class="vs-result win">' + esc(t().beatWin(rName, hits, state.rival.hits)) + '</div>';
      } else if (hits < state.rival.hits || (hits === state.rival.hits && state.points < (state.rival.pts || 0))) {
        vsHtml = '<div class="vs-result lose">' + esc(t().beatLose(rName, hits, state.rival.hits)) + '</div>';
      } else {
        vsHtml = '<div class="vs-result tie">' + esc(t().beatTie(rName, hits)) + '</div>';
      }
    }

    var tiles = state.marks.map(function (m) {
      return '<div class="r-tile ' + (m ? 'hit' : '') + '"></div>';
    }).join('');

    var rows = state.questions.map(function (q, i) {
      var ok = state.marks[i];
      var e = q.entry;
      return (
        '<div class="autopsy-row">' +
          '<div class="a-left">' +
            '<div class="a-word ' + (ok ? 'hit' : 'miss') + '">' + (ok ? '✓ ' : '✗ ') + esc(e.word) + '</div>' +
            '<div class="a-sub">' + esc(e.ipa) + ' · ' + esc(isZh ? e.realZh : e.realEn) + '</div>' +
          '</div>' +
          '<button class="mini-play" data-replay="' + esc(e.realAudio) + '">▶ ' + esc(isZh ? '标准音' : 'Real') + '</button>' +
        '</div>'
      );
    }).join('');

    return (
      '<section class="result-card">' +
        vsHtml +
        '<div class="rank-emoji">' + rank.emoji + '</div>' +
        '<h2 class="rank-name" style="color:' + rank.color + '">' + esc(isZh ? rank.zh : rank.en) + '</h2>' +
        '<div class="result-score"><strong>' + hits + ' / ' + total + '</strong> · ' + state.points + ' ' + esc(t().pts) +
          (state.maxCombo >= 2 ? ' · 🔥 ' + state.maxCombo + 'x' : '') +
        '</div>' +
        '<div class="result-grid">' + tiles + '</div>' +
        '<div class="name-row">' +
          '<input class="name-input" id="player-name" maxlength="20" placeholder="' + esc(t().namePlaceholder) + '" value="' + esc(state.playerName) + '">' +
        '</div>' +
        '<button class="primary-btn" id="copy-duel-link">' + esc(t().challengeBtn) + '</button>' +
        '<div class="share-grid">' +
          '<button class="sec-btn x-btn" id="post-x">' + esc(t().postX) + '</button>' +
          '<button class="sec-btn" id="save-card">' + esc(t().saveCard) + '</button>' +
          '<button class="sec-btn" id="copy-text">' + esc(t().copyText) + '</button>' +
          '<button class="sec-btn" id="play-again">' + esc(t().playAgain) + '</button>' +
        '</div>' +
        '<div class="autopsy-list">' +
          '<div class="section-label">' + esc(t().autopsyTitle) + '</div>' +
          rows +
        '</div>' +
        '<button class="text-link-btn" id="back-home" style="margin-top:14px;">' + esc(t().backHome) + '</button>' +
      '</section>'
    );
  }

  function render(animClass) {
    var root = document.getElementById('app');
    if (!root) return;
    var mainHtml = state.screen === 'play' ? renderPlay(animClass)
      : state.screen === 'result' ? renderResult()
      : renderHome();

    root.innerHTML = renderTopbar() + '<main>' + mainHtml + '</main><footer class="footer">' + t().footerHtml + '</footer>';
    bindEvents();
  }

  function bindEvents() {
    var goHome = document.getElementById('go-home');
    if (goHome) goHome.addEventListener('click', function () { stopAudio(); state.screen = 'home'; render(); });

    var langBtn = document.getElementById('toggle-lang');
    if (langBtn) langBtn.addEventListener('click', function () {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      render();
    });

    var sfxBtn = document.getElementById('toggle-sfx');
    if (sfxBtn) sfxBtn.addEventListener('click', function () {
      state.sfxOn = !state.sfxOn;
      render();
    });

    document.querySelectorAll('.mode-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.playMode = btn.dataset.mode;
        render();
      });
    });

    var acceptBtn = document.getElementById('accept-duel');
    if (acceptBtn) acceptBtn.addEventListener('click', function () {
      startRound(state.deck || 'today', state.seed, true);
    });

    var todayBtn = document.getElementById('play-today');
    if (todayBtn) todayBtn.addEventListener('click', function () {
      startRound('today', E.todayISO(), false);
    });

    document.querySelectorAll('.deck-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        startRound(btn.dataset.deck, null, false);
      });
    });

    document.querySelectorAll('[data-play]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slot = btn.dataset.play;
        var q = state.questions[state.idx];
        playClip(slot === 'A' ? q.audioA : q.audioB, slot);
      });
    });

    document.querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slot = btn.dataset.pick;
        var q = state.questions[state.idx];
        lockAnswer(slot === q.realSlot, { slot: slot });
      });
    });

    var micBtn = document.getElementById('mic-btn');
    if (micBtn) micBtn.addEventListener('click', startSpeechRecognition);

    var swEar = document.getElementById('switch-to-ear');
    if (swEar) swEar.addEventListener('click', function () {
      state.playMode = 'ear';
      render();
    });

    var nextBtn = document.getElementById('next-q');
    if (nextBtn) nextBtn.addEventListener('click', nextQuestion);

    var nameInput = document.getElementById('player-name');
    if (nameInput) nameInput.addEventListener('input', function () {
      state.playerName = nameInput.value.trim().slice(0, 20);
      try { localStorage.setItem('duel-name', state.playerName); } catch (e) {}
    });

    var duelBtn = document.getElementById('copy-duel-link');
    if (duelBtn) duelBtn.addEventListener('click', function () {
      copyStr(buildCurrentDuelUrl(), t().copiedLink);
    });

    var copyTextBtn = document.getElementById('copy-text');
    if (copyTextBtn) copyTextBtn.addEventListener('click', function () {
      var txt = E.buildShareText({
        marks: state.marks,
        points: state.points,
        maxCombo: state.maxCombo,
        deck: state.deck,
        seed: state.seed,
        lang: state.lang,
        duelUrl: buildCurrentDuelUrl(),
      });
      copyStr(txt, t().copiedText);
    });

    var postXBtn = document.getElementById('post-x');
    if (postXBtn) postXBtn.addEventListener('click', function () {
      var txt = E.buildShareText({
        marks: state.marks,
        points: state.points,
        maxCombo: state.maxCombo,
        deck: state.deck,
        seed: state.seed,
        lang: state.lang,
        duelUrl: buildCurrentDuelUrl(),
      });
      window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    });

    var saveCardBtn = document.getElementById('save-card');
    if (saveCardBtn) saveCardBtn.addEventListener('click', downloadScoreCard);

    var againBtn = document.getElementById('play-again');
    if (againBtn) againBtn.addEventListener('click', function () {
      startRound(state.deck === 'today' ? 'mix' : state.deck, null, false);
    });

    var backHome = document.getElementById('back-home');
    if (backHome) backHome.addEventListener('click', function () {
      stopAudio();
      state.screen = 'home';
      render();
    });

    document.querySelectorAll('[data-replay]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        playClip(btn.dataset.replay, 'REPLAY');
      });
    });
  }

  // Desktop keyboard shortcuts (1/2 play A/B, A/B or Arrows pick, Enter/Space next)
  document.addEventListener('keydown', function (ev) {
    if (state.screen !== 'play' || ev.target && ev.target.tagName === 'INPUT') return;
    var q = state.questions[state.idx];
    if (!q) return;
    var k = ev.key.toLowerCase();
    if (k === '1') playClip(q.audioA, 'A');
    else if (k === '2') playClip(q.audioB, 'B');
    else if (!state.answered && state.playMode === 'ear' && (k === 'a' || ev.key === 'ArrowLeft')) lockAnswer('A' === q.realSlot, { slot: 'A' });
    else if (!state.answered && state.playMode === 'ear' && (k === 'b' || ev.key === 'ArrowRight')) lockAnswer('B' === q.realSlot, { slot: 'B' });
    else if (state.answered && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      nextQuestion();
    }
  });

  render();
})();
