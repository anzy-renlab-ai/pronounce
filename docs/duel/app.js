/* Say-It Duel Arena — 120 Trap Words · 5 Adversarial Modes · Live 1v1 Ghost Duel · Battle Cards */
(function () {
  'use strict';

  var E = window.SayItDuelEngine;
  var DECK = window.DUEL_DECK || [];
  if (!E || !DECK.length) return;

  var API_BASE = 'https://say-it-arena-api.anzy.workers.dev';
  var TEAM_PRESETS = {
    ai: {
      en: 'AI Lab Onboarding',
      zh: 'AI 热门词早会防社死考卷',
      slugs: ['claude', 'gemini', 'arxiv', 'nvidia', 'anthropic', 'qwen', 'kettu', 'manus'],
    },
    frontend: {
      en: 'Frontend & Design Quiz',
      zh: '前端 & 设计团队防社死考卷',
      slugs: ['vite', 'vue', 'figma', 'vercel', 'svelte', 'cache', 'json', 'gui'],
    },
    infra: {
      en: 'Backend & DevOps Quiz',
      zh: '后端 & 运维灵魂拷问',
      slugs: ['nginx', 'docker', 'kubernetes', 'postgresql', 'redis', 'linux', 'sudo', 'sql'],
    },
    papers: {
      en: 'Big Tech & Brands Quiz',
      zh: '大厂品牌 & 科技名场面考卷',
      slugs: ['nike', 'hermes', 'ikea', 'tesla', 'spotify', 'xiaomi', 'huawei', 'turing'],
    },
  };

  var I18N = {
    en: {
      brand: 'SAY IT RIGHT!',
      arenaTag: 'PRONUNCIATION ARENA · 120 TRAPS · 5 MODES',
      arenas: {
        boss: { icon: '⚔️', name: 'Boss Battle', sub: 'HP tug-of-war vs savage AI Bosses', pill: 'HOT' },
        sudden: { icon: '💀', name: 'Sudden Death', sub: '1 HP endless · clock speeds up', pill: '1 HP' },
        blitz: { icon: '⏱️', name: '60s Blitz', sub: 'Auto-play A→B · Fever ×4 combo', pill: '60s' },
        wars: { icon: '🔥', name: 'Holy Wars', sub: 'GIF / SQL / JSON / Linux camp split', pill: 'VOTE' },
        classic: { icon: '🎧', name: 'Classic 10 / Speak Mic', sub: 'Today\'s 10 + 6 themed decks + voice mode', pill: '6 DECKS' },
      },
      bossHeroTitle: 'Defeat the Pedantic Boss',
      bossHeroSub: 'Both of you answer the exact same words. Answer faster for bonus damage, counter Boss misses for a 30 HP CRIT, or get fired at 0 HP.',
      startBoss: '⚔️ Enter Boss Fight',
      suddenHeroTitle: 'One Mistake. Instant Meeting Death.',
      suddenHeroSub: '1 HP across all 120 traps. Shot clock tightens from 10s down to 5s while playback accelerates to Silicon Valley standup speed.',
      startSudden: '💀 Start 1-HP Gauntlet',
      suddenBest: function (n) { return '🏆 Your Best Streak: ' + n + ' words'; },
      blitzHeroTitle: '60 Seconds. Non-Stop Audio Traps.',
      blitzHeroSub: 'Clips A and B auto-play back-to-back at 1.15× speed. Build 3x/6x/10x streaks for Fever multipliers & +2s bonuses. Misses burn -3s.',
      startBlitz: '⏱️ Start 60s Blitz',
      blitzBest: function (n) { return '⚡ Your High Score: ' + n + ' pts'; },
      warsHeroTitle: 'Pick Your Hill to Die On',
      warsHeroSub: '10 legendary pronunciation wars (GIF, SQL, JSON, Linux, regex, sudo…). Vote blind by ear and get your Purist vs Rebel alignment.',
      startWars: '🔥 Enter Holy Wars',
      classicHeroTitle: 'Two clips. One is real.',
      classicHeroSub: 'Listen to how everyone says it wrong vs. how the creator says it. Play Today\'s 10 or pick any of 6 decks — then send a Live Ghost 1v1 link.',
      playDaily: '▶ Play Today\'s 10 (All 6 Decks)',
      chooseDeck: 'OR PICK A DECK (20 WORDS EACH)',
      modeEar: '🎧 Ear Duel',
      modeSpeak: '🎤 Speak Mode',
      decks: {
        ai: { icon: '🤖', name: 'AI Frontier', desc: 'Claude, Gemini, arXiv, Nvidia, Kettu, Qwen…' },
        papers: { icon: '🏢', name: 'Big Tech & Brands', desc: 'Nike, Hermès, IKEA, Tesla, Spotify, Turing…' },
        fresh: { icon: '✨', name: 'Coding & Internet Hits', desc: 'Algorithm, Lambda, Matrix, Doge, Emoji, Beta…' },
        wars: { icon: '🔥', name: 'Holy Wars', desc: 'GIF, SQL, JSON, Linux, PNG, Data, Route…' },
        daily: { icon: '💼', name: 'Everyday Traps', desc: 'Adobe, Cache, Meme, Excel, Queue, Suite…' },
        dev: { icon: '⚡', name: 'Dev Household Names', desc: 'GitHub, Figma, Python, Docker, Vue, nginx…' },
        mix: { icon: '🎲', name: '120-Word Chaos Mix', desc: '10 random traps across the entire 120-word arena' },
      },
      rivalKicker: '⚔️ LIVE 1v1 GHOST CHALLENGE',
      rivalBanner: function (r, modeLbl, h, p, hasGhost) {
        return r + ' threw down a ' + modeLbl + ' gauntlet (' + h + ' hits · ' + p + ' pts).' + (hasGhost ? ' Race their live turn-by-turn ghost!' : ' Beat them on the exact same seed.');
      },
      acceptDuel: '⚔️ Accept Ghost Duel (Exact Same Seed)',
      qOf: function (i, n) { return 'WORD ' + (i + 1) + ' OF ' + n; },
      qEndless: function (i) { return 'SURVIVAL WORD #' + (i + 1); },
      earHint: 'Tap both clips, then pick the REAL pronunciation (Keys: 1/2, A/B)',
      warHint: 'Listen blind to both camps — pick the side YOU actually say',
      blitzHint: 'Auto-playing A → B at 1.15×! Tap A or B fast (Keys: A/B or ←/→)',
      speakHint: 'Tap the mic and say this word aloud in English',
      soundA: 'SOUND A',
      soundB: 'SOUND B',
      campA: 'CAMP A',
      campB: 'CAMP B',
      play: '▶ Play',
      playing: '🔊 Playing…',
      heard: '✓ Replay',
      pickA: 'Pick A',
      pickB: 'Pick B',
      voteA: 'Side with A',
      voteB: 'Side with B',
      realTag: '✅ REAL',
      trapTag: '💀 TRAP',
      officialTag: '⚖️ OFFICIAL',
      rebelTag: '🏴‍☠️ REBEL CAMP',
      nailedIt: '✅ NAILED IT!',
      busted: '💀 BUSTED!',
      timedOut: '⏰ TIME\'S UP!',
      voted: '🔥 CAMP LOCKED!',
      nextWord: 'Next Word →',
      seeVerdict: 'See Final Verdict →',
      micTap: 'Tap mic & speak clearly',
      micListening: 'Listening… say it now!',
      micNoSupport: 'Mic speech recognition is not supported in this browser.',
      switchToEar: 'Switch to Ear Duel (works everywhere) →',
      micHeard: function (t) { return 'Mic heard: "' + t + '"'; },
      micEmpty: 'Didn\'t catch that — tap again or switch to Ear Duel.',
      namePlaceholder: 'Your name for Ghost 1v1 challenge link (optional)',
      challengeBtn: '👻 Copy Live 1v1 Ghost Duel Link',
      rematchBtn: '⚔️ Send Rematch (Fresh Seed)',
      postX: '𝕏 Post on X',
      saveCard: '🖼 Save Battle Card',
      copyText: '📋 Copy Result',
      playAgain: '↻ Play Again',
      backHome: '← Arena Lobby',
      autopsyTitle: 'BATTLE RECEIPTS (TAP ▶ TO HEAR REAL)',
      beatWin: function (r, mh, rh) { return '🏆 YOU CRUSHED ' + r + '\'S GHOST! (' + mh + ' vs ' + rh + ')'; },
      beatLose: function (r, mh, rh) { return '💀 ' + r + '\'S GHOST STILL OWNS YOU! (' + mh + ' vs ' + rh + ')'; },
      beatTie: function (r, mh) { return '🤝 DEAD HEAT WITH ' + r + '\'S GHOST! (' + mh + ' each)'; },
      copiedLink: 'Live 1v1 Ghost Duel link copied — send it to provoke a friend!',
      copiedText: 'Battle report copied — paste anywhere!',
      savedCard: 'Battle card PNG saved!',
      streakText: function (n) { return '🔥 ' + n + '-day daily streak'; },
      pts: 'pts',
      combo: function (n) { return '🔥 ' + n + 'x COMBO'; },
      clashLabels: {
        crit: '💥 CRIT COUNTER! Boss tripped (-30 HP)',
        speed: '⚡ SPEED STRIKE! Faster than Boss (-22 HP)',
        clash: '🛡️ CLASH! Boss faster (-14 Boss / -8 You)',
        humiliated: '💀 BOSS PUNISHES YOU (-26 HP)',
        timeout: '⏰ SHOT CLOCK VIOLATION (-32 HP)',
        mutual: '🤡 BOTH TRIPPED (-10 HP each)',
      },
      bossKoTitle: '🏆 BOSS KO\'D!',
      bossFailTitle: '💀 YOU GOT FIRED',
      suddenKilledBy: 'KILLED IN MEETING BY',
      suddenCleared: '👑 IMMORTAL — CLEARED ALL 120 WORDS!',
      repoCtaTitle: 'Want 2,020 sourced words in your terminal or IDE?',
      repoCtaLink: 'Star on GitHub (anzy-renlab-ai/pronounce) ↗',
      boardBtn: '🏆 Board',
      roastBtn: '🧪 Roast',
      boardTitle: '🏆 Global Arena Leaderboard',
      boardSub: 'Real-time scores synced via Cloudflare KV. Add your GitHub @handle to flex on the board.',
      boardToday: 'Today',
      boardAll: 'All-Time',
      boardEmpty: 'No scores logged yet — be the first to claim #1!',
      submitTitle: '🏆 CLAIM YOUR SPOT ON THE GLOBAL BOARD',
      ghPlaceholder: 'GitHub @handle (optional)',
      submitBtn: 'Submit Score',
      submittedRank: function (r) { return '🎉 Live on board — Ranked #' + r + ' Today!'; },
      liveVotes: function (n) { return 'Live global votes: ' + n; },
      builderTitle: '🧪 Team Roast Quiz Builder',
      builderSub: 'Pick 5–12 trap words your coworkers mispronounce, name the exam, and drop the link in Slack or WeChat.',
      builderTitlePh: 'Quiz title (e.g. Frontend Onboarding Roast)',
      builderSearchPh: 'Search 120 trap words (Claude, Gemini, Adobe, Kettu…)',
      builderPlay: '▶ Preview Quiz',
      builderCopy: '⚔️ Copy Team Link',
      builderNeed5: 'Pick at least 5 words first!',
      builderCopied: 'Team Roast quiz link copied — drop it in your team chat!',
      customKicker: '🧪 CUSTOM TEAM ROAST EXAM',
      customAccept: '▶ Take This Team Exam',
      footerHtml: 'Built on <a href="/">Pronounce</a> (2,024 sourced words) · <a href="https://github.com/anzy-renlab-ai/pronounce" target="_blank" rel="noopener">GitHub</a>',
    },
    zh: {
      brand: '发音对不对！',
      arenaTag: '发音竞技场 · 120 个高社死词 · 5 大对抗模式',
      arenas: {
        boss: { icon: '⚔️', name: 'BOSS 死斗', sub: '与毒舌架构师/面试官血条互殴', pill: '热门' },
        sudden: { icon: '💀', name: '一命地狱', sub: '1 滴血无尽闯关 · 语速倒计时狂飙', pill: '1HP' },
        blitz: { icon: '⏱️', name: '60秒极速', sub: '自动连播 A→B · 最高 4 倍狂热', pill: '60s' },
        wars: { icon: '🔥', name: '千古圣战', sub: 'GIF/SQL/JSON/Linux 测正统还是反骨', pill: '投票' },
        classic: { icon: '🎧', name: '经典 10 题 · 麦克风', sub: '今日 10 题 + 6 大专场 + 张嘴挑战', pill: '6专场' },
      },
      bossHeroTitle: '干翻毒舌 BOSS，还是当场社死？',
      bossHeroSub: '你和 BOSS 同台答完全一样的词：比他快打暴击、趁他翻车打 30 点反杀，答错直接被他毒舌处决扣血！',
      startBoss: '⚔️ 立刻开打 BOSS',
      suddenHeroTitle: '一滴血，一错即当场社死',
      suddenHeroSub: '全库 120 个坑词无尽连击！答得越多倒计时越狠（10s → 5s），语音还会一路飙到 1.24 倍硅谷站会语速。',
      startSudden: '💀 开启一命地狱',
      suddenBest: function (n) { return '🏆 你的历史最高连胜：' + n + ' 词'; },
      blitzHeroTitle: '60 秒高压听声抢答',
      blitzHeroSub: '每题 1.15 倍速自动连播 A→B，一秒拍板！连对触发 2×/3×/4× 狂热并奖 +2 秒，踩坑扣 3 秒。',
      startBlitz: '⏱️ 开冲 60 秒极速',
      blitzBest: function (n) { return '⚡ 你的 60 秒最高纪录：' + n + ' 分'; },
      warsHeroTitle: '全网神仙打架，你死守哪个阵营？',
      warsHeroSub: '10 个全网吵了十年的发音圣战（GIF、SQL、JSON、Linux、regex、sudo…），盲听选边，看全球玩家投票分裂比！',
      startWars: '🔥 进入圣战投票',
      classicHeroTitle: '两段发音，只有一个是真的',
      classicHeroSub: '盲听对比“大家天天念错的翻车音”和“作者实锤的标准音”，打完把你的实时幽灵战书甩给朋友 1v1 竞速！',
      playDaily: '▶ 挑战今日 10 题（6 专场精选）',
      chooseDeck: '或单挑一个 20 词主题专场',
      modeEar: '🎧 盲听 PK（全端秒玩）',
      modeSpeak: '🎤 张嘴挑战（麦克风）',
      decks: {
        ai: { icon: '🤖', name: 'AI 顶流不翻车', desc: 'Claude, Gemini, arXiv, Nvidia, Kettu, Qwen…' },
        papers: { icon: '🏢', name: '大厂品牌 & 科技名场面', desc: 'Nike, Hermès, IKEA, Tesla, Spotify, 图灵…' },
        fresh: { icon: '✨', name: '编程热梗高频词', desc: 'Algorithm, Lambda, Matrix, Doge, Emoji, Beta…' },
        wars: { icon: '🔥', name: '千古圣战词库', desc: 'GIF, SQL, JSON, Linux, PNG, Data, Route…' },
        daily: { icon: '💼', name: '人人必见日常坑', desc: 'Adobe, Cache, Meme, Excel, Queue, Suite…' },
        dev: { icon: '⚡', name: '国民开发工具', desc: 'GitHub, Figma, Python, Docker, Vue, nginx…' },
        mix: { icon: '🎲', name: '120 词全库大乱斗', desc: '从全部 120 个热门坑词里随机狂抽 10 题' },
      },
      rivalKicker: '⚔️ 好友实时幽灵 1v1 战书',
      rivalBanner: function (r, modeLbl, h, p, hasGhost) {
        return r + ' 甩来一份「' + modeLbl + '」战书（' + h + ' 命中 · ' + p + ' 分）' + (hasGhost ? '，每题都会显示 TA 的实时幽灵用时，敢不敢逐题反杀？' : '，敢不敢同题破纪录？');
      },
      acceptDuel: '⚔️ 接受幽灵战书（完全同题）',
      qOf: function (i, n) { return '第 ' + (i + 1) + ' / ' + n + ' 题'; },
      qEndless: function (i) { return '生存挑战第 #' + (i + 1) + ' 词'; },
      earHint: '先听两段音，再选出真正的读音（键盘 1/2 播放，A/B 选答案）',
      warHint: '盲听两派读法，选出你平时开口真正在用的那一派',
      blitzHint: '1.15× 自动连播 A → B！听完立刻点选（键盘 A/B 或 ←/→）',
      speakHint: '点麦克风，用英文大声念出这个词',
      soundA: '读法 A',
      soundB: '读法 B',
      campA: '阵营 A',
      campB: '阵营 B',
      play: '▶ 点我听',
      playing: '🔊 播放中…',
      heard: '✓ 再听一遍',
      pickA: '选 A 是真的',
      pickB: '选 B 是真的',
      voteA: '我站 A 派',
      voteB: '我站 B 派',
      realTag: '✅ 真读音',
      trapTag: '💀 翻车音',
      officialTag: '⚖️ 官方正统派',
      rebelTag: '🏴‍☠️ 江湖反骨派',
      nailedIt: '✅ 听准了！',
      busted: '💀 社死翻车！',
      timedOut: '⏰ 超时社死！',
      voted: '🔥 已亮明阵营！',
      nextWord: '下一题 →',
      seeVerdict: '查看最终战报 →',
      micTap: '点麦克风，念出这个词',
      micListening: '正在听…现在读出来！',
      micNoSupport: '当前浏览器不支持网页麦克风识别',
      switchToEar: '切回「盲听 PK」（所有手机都能玩）→',
      micHeard: function (t) { return '系统听到你说："' + t + '"'; },
      micEmpty: '没听清，点一下再试，或切回盲听模式。',
      namePlaceholder: '填个昵称印在战书上（可选）',
      challengeBtn: '👻 复制 1v1 实时幽灵战书链接',
      rematchBtn: '⚔️ 换新题发回敬战书',
      postX: '𝕏 发到 X 挑衅',
      saveCard: '🖼 保存战报图',
      copyText: '📋 复制战绩文字',
      playAgain: '↻ 再来一局',
      backHome: '← 返回竞技场',
      autopsyTitle: '本局实锤与复盘清单（点 ▶ 复听标准音）',
      beatWin: function (r, mh, rh) { return '🏆 你正面击败了 ' + r + ' 的幽灵！（' + mh + ' vs ' + rh + '）'; },
      beatLose: function (r, mh, rh) { return '💀 没打过 ' + r + ' 的幽灵！（' + mh + ' vs ' + rh + '）'; },
      beatTie: function (r, mh) { return '🤝 和 ' + r + ' 的幽灵打成平手！（都是 ' + mh + '）'; },
      copiedLink: '实时幽灵 1v1 战书已复制，快发微信/群里挑衅！',
      copiedText: '战报文字已复制，直接粘贴分享！',
      savedCard: '战报 PNG 已保存！',
      streakText: function (n) { return '🔥 今日挑战已连续打卡 ' + n + ' 天'; },
      pts: '分',
      combo: function (n) { return '🔥 ' + n + ' 连击'; },
      clashLabels: {
        crit: '💥 暴击反杀！BOSS 自己踩坑了（BOSS -30 HP）',
        speed: '⚡ 极速压制！比 BOSS 更快抢答（BOSS -22 HP）',
        clash: '🛡️ 对拼互伤！BOSS 出手更快（BOSS -14 / 你 -8）',
        humiliated: '💀 被 BOSS 当场处决！（你 -26 HP）',
        timeout: '⏰ 超时违例！被直接扣血（你 -32 HP）',
        mutual: '🤡 菜鸡互啄！俩人都踩坑（各扣 10 HP）',
      },
      bossKoTitle: '🏆 成功 KO BOSS！',
      bossFailTitle: '💀 被 BOSS 当场处决',
      suddenKilledBy: '本局致命社死词',
      suddenCleared: '👑 不死神话！全库 120 词零失误通关！',
      repoCtaTitle: '想要在终端 / VS Code 里随时查 2,020 个技术词？',
      repoCtaLink: '去 GitHub 点个 Star（anzy-renlab-ai/pronounce）↗',
      boardBtn: '🏆 榜单',
      roastBtn: '🧪 出卷',
      boardTitle: '🏆 全球实时排行榜',
      boardSub: '全网实时同步（Cloudflare KV）。填上你的 GitHub 账号，上榜直接挂主页外链！',
      boardToday: '今日榜',
      boardAll: '总榜',
      boardEmpty: '今日榜暂无记录——快打一局抢下第 1 名！',
      submitTitle: '🏆 提交成绩冲上全球榜（可挂 GitHub ID）',
      ghPlaceholder: 'GitHub 账号（可选，如 torvalds）',
      submitBtn: '上榜打卡',
      submittedRank: function (r) { return '🎉 已实时上榜——当前今日第 #' + r + ' 名！'; },
      liveVotes: function (n) { return '全球实时投票：' + n + ' 票'; },
      builderTitle: '🧪 30 秒定制团队防社死考卷',
      builderSub: '勾 5–12 个你们组天天念错的词，起个毒舌考卷名，生成链接直接甩进飞书/微信群！',
      builderTitlePh: '考卷名称（如：前端组早会防社死考卷）',
      builderSearchPh: '搜索 120 个社死词（Claude / Gemini / Adobe / Kettu…）',
      builderPlay: '▶ 立刻试考',
      builderCopy: '⚔️ 复制考卷链接',
      builderNeed5: '请先至少选满 5 个词！',
      builderCopied: '定制考卷链接已复制，快甩进工作群！',
      customKicker: '🧪 团队定制防社死考卷',
      customAccept: '▶ 接受这份考卷',
      footerHtml: '词库源自开源项目 <a href="/zh">Pronounce</a>（2,024 词） · <a href="https://github.com/anzy-renlab-ai/pronounce" target="_blank" rel="noopener">GitHub</a>',
    },
  };

  var urlParams = E.parseDuelParams(window.location.search);
  var parsedCustom = urlParams.custom ? E.decodeCustomDeck(DECK, urlParams.custom) : null;
  var defaultLang = urlParams.lang || (navigator.language && navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');

  var state = {
    lang: defaultLang,
    sfxOn: true,
    arenaMode: urlParams.mode || (parsedCustom ? 'classic' : 'boss'), // 'boss' | 'sudden' | 'blitz' | 'wars' | 'classic'
    bossId: urlParams.boss || 'barraiser',
    playMode: 'ear', // 'ear' | 'speak' (used in classic)
    screen: 'home', // 'home' | 'play' | 'result' | 'board' | 'builder'
    deck: urlParams.deck || 'today',
    seed: urlParams.seed || E.todayISO(),
    customDeck: parsedCustom, // { title, slugs } | null
    rival: urlParams.rival ? {
      name: urlParams.rival,
      hits: urlParams.rhits,
      pts: urlParams.rpts,
      marks: urlParams.rmarks,
      tms: urlParams.rtms,
    } : null,
    questions: [],
    idx: 0,
    marks: [],
    timesMs: [],
    warChoices: [],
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
    githubHandle: '',
    // Boss state
    playerHp: 100,
    bossHp: 120,
    bossMaxHp: 120,
    lastBossTurn: null,
    bossWon: false,
    // Sudden Death state
    killedBy: null,
    // Blitz state
    blitzTimeLeft: 60.0,
    blitzMult: 1,
    blitzDeltaFlash: null,
    // Shot clock (Boss / Sudden)
    shotMaxSec: 0,
    shotLeftSec: 0,
    // Live ghost tracking
    ghostPlayerScore: 0,
    ghostRivalScore: 0,
    lastGhostVerdict: null,
    // Live Cloudflare KV state
    liveWars: {},
    lbMode: 'sudden',
    lbScope: 'daily', // 'daily' | 'allTime'
    lbData: { daily: [], allTime: [], loading: false },
    lbSubmitted: false,
    lbRank: null,
    // Team Roast Builder state
    builderTitle: '',
    builderQuery: '',
    builderSlugs: ['claude', 'gemini', 'adobe', 'nvidia', 'gif', 'cache', 'linux', 'kettu'],
  };

  try {
    state.playerName = localStorage.getItem('duel-name') || '';
    state.githubHandle = localStorage.getItem('duel-github') || '';
  } catch (e) {}

  function fetchLiveWars() {
    fetch(API_BASE + '/api/wars').then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok && d.wars) {
        state.liveWars = d.wars;
        if (state.screen === 'play' && state.arenaMode === 'wars' && state.answered) render();
      }
    }).catch(function () {});
  }

  function postWarVote(slug, pickedReal) {
    fetch(API_BASE + '/api/wars/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug, side: pickedReal ? 'real' : 'rebel' }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok && d.tally) {
        state.liveWars[slug] = d.tally;
        if (state.screen === 'play' && state.arenaMode === 'wars' && state.answered) render();
      }
    }).catch(function () {});
  }

  function fetchLeaderboard(mode) {
    var m = mode || state.lbMode || 'sudden';
    state.lbMode = m;
    state.lbData.loading = true;
    if (state.screen === 'board') render();
    fetch(API_BASE + '/api/leaderboard?mode=' + encodeURIComponent(m) + '&day=' + encodeURIComponent(E.todayISO()))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        state.lbData = {
          daily: (d && d.daily) || [],
          allTime: (d && d.allTime) || [],
          loading: false,
        };
        if (state.screen === 'board' || state.screen === 'result') render();
      })
      .catch(function () {
        state.lbData.loading = false;
        if (state.screen === 'board') render();
      });
  }

  function submitScoreToBoard() {
    if (state.lbSubmitted) return;
    var mode = state.arenaMode === 'wars' ? 'classic' : state.arenaMode;
    var hits = state.marks.filter(Boolean).length;
    fetch(API_BASE + '/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: mode,
        day: E.todayISO(),
        name: state.playerName || (state.githubHandle ? '@' + state.githubHandle : (state.lang === 'zh' ? '匿名极客' : 'Dev')),
        github: state.githubHandle,
        hits: hits,
        score: state.points,
        killedBy: state.killedBy ? state.killedBy.entry.word : '',
        bossId: state.arenaMode === 'boss' ? state.bossId : '',
      }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        state.lbSubmitted = true;
        state.lbRank = d.dailyRank || d.allRank || 1;
        state.lbMode = mode;
        state.lbData = { daily: d.daily || [], allTime: d.allTime || [], loading: false };
        showToast(t().submittedRank(state.lbRank));
        render();
      }
    }).catch(function () {
      showToast(state.lang === 'zh' ? '网络波动，稍后再试' : 'Network hiccup — try again');
    });
  }

  fetchLiveWars();

  var activeAudio = null;
  var audioCache = {};
  var sfxCtx = null;
  var tickTimer = null;
  var autoAdvanceTimer = null;
  var autoPlayTimer = null;

  function t() { return I18N[state.lang]; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function readLS(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }

  function writeLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function clearTimers() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    if (autoAdvanceTimer) { clearTimeout(autoAdvanceTimer); autoAdvanceTimer = null; }
    if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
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
      if (kind === 'crit') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.16);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.29);
      } else if (kind === 'hit') {
        var base = 523.25 * Math.pow(1.06, Math.min(combo || 1, 7) - 1);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.11);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
        osc.start(now);
        osc.stop(now + 0.22);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(105, now + 0.22);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      }
    } catch (e) {}
  }

  function stopAudio() {
    if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (e) {}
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

  function currentPlaybackRate() {
    if (state.arenaMode === 'blitz') return 1.15;
    if (state.arenaMode === 'sudden') return E.suddenDeathConfig(state.marks.length).playbackRate;
    return 1.0;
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
    try { audio.playbackRate = currentPlaybackRate(); } catch (e) {}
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

  function autoPlayBlitzPair(q) {
    if (!q || state.screen !== 'play' || state.answered) return;
    playClip(q.audioA, 'A', function () {
      if (state.screen !== 'play' || state.answered) return;
      autoPlayTimer = setTimeout(function () {
        if (state.screen === 'play' && !state.answered) {
          playClip(q.audioB, 'B');
        }
      }, 210);
    });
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

  function updateTimerDOM() {
    var valEl = document.getElementById('timer-val');
    var barEl = document.getElementById('timer-bar');
    if (!valEl || !barEl) return;
    var left = state.arenaMode === 'blitz' ? state.blitzTimeLeft : state.shotLeftSec;
    var max = state.arenaMode === 'blitz' ? 60.0 : (state.shotMaxSec || 10);
    var pct = Math.max(0, Math.min(100, (left / max) * 100));
    valEl.textContent = left.toFixed(1) + 's';
    barEl.style.width = pct.toFixed(1) + '%';
    var cls = left <= 3 ? 'danger' : left <= (max * 0.45) ? 'warn' : '';
    valEl.className = 'timer-val ' + cls;
    barEl.className = 'timer-bar ' + cls;
  }

  function startQuestionTimer() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    if (state.arenaMode === 'boss') {
      var boss = E.BOSSES[state.bossId] || E.BOSSES.staff;
      state.shotMaxSec = boss.timerSec;
      state.shotLeftSec = boss.timerSec;
      var startAt = Date.now();
      tickTimer = setInterval(function () {
        if (state.screen !== 'play' || state.answered) { clearInterval(tickTimer); tickTimer = null; return; }
        state.shotLeftSec = Math.max(0, state.shotMaxSec - (Date.now() - startAt) / 1000);
        updateTimerDOM();
        if (state.shotLeftSec <= 0) {
          clearInterval(tickTimer); tickTimer = null;
          lockAnswer(false, { timedOut: true });
        }
      }, 100);
    } else if (state.arenaMode === 'sudden') {
      var cfg = E.suddenDeathConfig(state.marks.length);
      state.shotMaxSec = cfg.timerSec;
      state.shotLeftSec = cfg.timerSec;
      var sStart = Date.now();
      tickTimer = setInterval(function () {
        if (state.screen !== 'play' || state.answered) { clearInterval(tickTimer); tickTimer = null; return; }
        state.shotLeftSec = Math.max(0, state.shotMaxSec - (Date.now() - sStart) / 1000);
        updateTimerDOM();
        if (state.shotLeftSec <= 0) {
          clearInterval(tickTimer); tickTimer = null;
          lockAnswer(false, { timedOut: true });
        }
      }, 100);
    }
  }

  function startBlitzClock() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    var lastTick = Date.now();
    tickTimer = setInterval(function () {
      if (state.screen !== 'play' || state.arenaMode !== 'blitz') { clearInterval(tickTimer); tickTimer = null; return; }
      var now = Date.now();
      var dt = (now - lastTick) / 1000;
      lastTick = now;
      state.blitzTimeLeft = Math.max(0, state.blitzTimeLeft - dt);
      updateTimerDOM();
      if (state.blitzTimeLeft <= 0) {
        clearTimers();
        stopAudio();
        finishGame();
      }
    }, 100);
  }

  function bumpDailyStreak() {
    var today = E.todayISO();
    var prev = readLS('duel-daily-streak', null);
    var next;
    if (prev && prev.last === today) next = prev;
    else if (prev && prev.last === E.prevDayISO(today)) next = { last: today, n: prev.n + 1 };
    else next = { last: today, n: 1 };
    writeLS('duel-daily-streak', next);
    return next;
  }

  function startGame(opts) {
    clearTimers();
    stopAudio();
    var mode = opts.mode || state.arenaMode || 'classic';
    state.arenaMode = mode;
    if (opts.bossId) state.bossId = opts.bossId;
    state.deck = opts.deck || (mode === 'wars' ? 'wars' : mode === 'sudden' || mode === 'blitz' ? 'mix' : state.deck || 'today');
    if (opts.seed) state.seed = opts.seed;
    else if (mode === 'classic' && state.deck === 'today') state.seed = E.todayISO();
    else state.seed = E.randomSeedCode();

    if (!opts.keepRival) state.rival = null;
    if (!opts.customDeck) state.customDeck = null;
    else state.customDeck = opts.customDeck;
    state.lbSubmitted = false;
    state.lbRank = null;

    if (opts.customDeck && opts.customDeck.slugs) {
      state.arenaMode = 'classic';
      state.questions = E.buildCustomRound(DECK, opts.customDeck.slugs, state.seed);
    } else if (mode === 'boss') {
      var boss = E.BOSSES[state.bossId] || E.BOSSES.staff;
      state.questions = E.buildBossRound(DECK, boss.id, state.seed);
      state.playerHp = boss.playerHp;
      state.bossHp = boss.hp;
      state.bossMaxHp = boss.hp;
      state.lastBossTurn = null;
      state.bossWon = false;
    } else if (mode === 'sudden' || mode === 'blitz') {
      state.questions = E.buildRound(DECK, 'mix', state.seed, 120);
      state.killedBy = null;
      state.blitzTimeLeft = 60.0;
      state.blitzMult = 1;
      state.blitzDeltaFlash = null;
    } else if (mode === 'wars') {
      state.questions = E.buildRound(DECK, 'wars', state.seed, 10);
      state.warChoices = [];
    } else {
      state.questions = E.buildRound(DECK, state.deck, state.seed, 10);
    }

    state.idx = 0;
    state.marks = [];
    state.timesMs = [];
    state.points = 0;
    state.streak = 0;
    state.maxCombo = 0;
    state.answered = false;
    state.pickedSlot = null;
    state.spokenResult = null;
    state.playedA = false;
    state.playedB = false;
    state.ghostPlayerScore = 0;
    state.ghostRivalScore = 0;
    state.lastGhostVerdict = null;
    state.qStartAt = Date.now();
    state.screen = 'play';

    preloadPair(state.questions[0]);
    preloadPair(state.questions[1]);
    render();

    if (mode === 'boss' || mode === 'sudden') startQuestionTimer();
    if (mode === 'blitz') {
      startBlitzClock();
      autoPlayBlitzPair(state.questions[0]);
    }
  }

  function finishGame() {
    clearTimers();
    stopAudio();
    if (state.arenaMode === 'classic' && state.deck === 'today') bumpDailyStreak();
    if (state.arenaMode === 'sudden') {
      var survived = state.marks.filter(Boolean).length;
      var bestS = readLS('duel-sudden-best', 0);
      if (survived > bestS) writeLS('duel-sudden-best', survived);
    }
    if (state.arenaMode === 'blitz') {
      var bestB = readLS('duel-blitz-best', 0);
      if (state.points > bestB) writeLS('duel-blitz-best', state.points);
    }
    state.screen = 'result';
    render();
  }

  function lockAnswer(correct, meta) {
    if (state.answered || state.screen !== 'play') return;
    stopAudio();
    if (state.arenaMode !== 'blitz' && tickTimer) { clearInterval(tickTimer); tickTimer = null; }

    var elapsedMs = Math.max(150, Date.now() - state.qStartAt);
    state.answered = true;
    state.pickedSlot = meta.slot || null;
    state.spokenResult = meta.spoken || null;
    state.timesMs.push(elapsedMs);
    var q = state.questions[state.idx];

    // Live Ghost turn comparison (if rival carries rmarks)
    state.lastGhostVerdict = null;
    if (state.rival && Array.isArray(state.rival.marks) && state.idx < state.rival.marks.length) {
      var gHit = state.rival.marks[state.idx];
      var gMs = Array.isArray(state.rival.tms) ? state.rival.tms[state.idx] : null;
      if (correct) state.ghostPlayerScore += 1;
      if (gHit) state.ghostRivalScore += 1;
      state.lastGhostVerdict = {
        ghostHit: gHit,
        ghostMs: gMs,
        playerMs: elapsedMs,
        cmp: E.compareGhostTurn(correct, elapsedMs, gHit, gMs),
      };
    }

    if (state.arenaMode === 'wars') {
      var pickedReal = meta.slot === q.realSlot;
      state.warChoices.push({ entry: q.entry, pickedReal: pickedReal });
      state.marks.push(pickedReal);
      state.points += 100;
      postWarVote(q.entry.slug, pickedReal);
      playSfx('hit', 2);
      render('pop');
      preloadPair(state.questions[state.idx + 1]);
      return;
    }

    if (state.arenaMode === 'boss') {
      var turn = E.resolveBossTurn({
        bossId: state.bossId,
        seed: state.seed,
        roundIndex: state.idx,
        playerCorrect: correct,
        playerMs: elapsedMs,
        timedOut: Boolean(meta.timedOut),
        streak: state.streak,
      });
      state.lastBossTurn = turn;
      state.bossHp = Math.max(0, state.bossHp - turn.bossDmg);
      state.playerHp = Math.max(0, state.playerHp - turn.playerDmg);
      var bScore = E.scoreAnswer(correct, elapsedMs, state.streak);
      state.points += bScore.points + (turn.outcome === 'crit' ? 100 : 0);
      state.streak = bScore.streak;
      if (state.streak > state.maxCombo) state.maxCombo = state.streak;
      state.marks.push(Boolean(correct));
      state.lastPoints = bScore.points + (turn.outcome === 'crit' ? 100 : 0);
      if (state.bossHp <= 0) state.bossWon = true;
      else if (state.playerHp <= 0) state.bossWon = false;
      else if (state.idx >= state.questions.length - 1) state.bossWon = state.playerHp >= state.bossHp;

      playSfx(turn.outcome === 'crit' ? 'crit' : correct ? 'hit' : 'miss', state.streak);
      render(correct ? 'pop' : 'shake');
      preloadPair(state.questions[state.idx + 1]);
      return;
    }

    if (state.arenaMode === 'sudden') {
      var sScored = E.scoreAnswer(correct, elapsedMs, state.streak);
      state.points += sScored.points;
      state.streak = sScored.streak;
      if (state.streak > state.maxCombo) state.maxCombo = state.streak;
      state.marks.push(Boolean(correct));
      state.lastPoints = sScored.points;
      if (!correct) {
        state.killedBy = { entry: q.entry, timedOut: Boolean(meta.timedOut) };
      }
      playSfx(correct ? 'hit' : 'miss', state.streak);
      render(correct ? 'pop' : 'shake');
      preloadPair(state.questions[state.idx + 1]);
      return;
    }

    if (state.arenaMode === 'blitz') {
      var bz = E.scoreBlitzAnswer(correct, state.streak);
      state.points += bz.points;
      state.streak = bz.streak;
      state.blitzMult = bz.multiplier;
      if (state.streak > state.maxCombo) state.maxCombo = state.streak;
      state.marks.push(Boolean(correct));
      state.lastPoints = bz.points;
      state.blitzTimeLeft = Math.max(0, Math.min(60, state.blitzTimeLeft + bz.timeDeltaSec));
      state.blitzDeltaFlash = bz.timeDeltaSec !== 0 ? bz.timeDeltaSec : null;
      playSfx(bz.multiplier >= 3 && correct ? 'crit' : correct ? 'hit' : 'miss', state.streak);
      render(correct ? 'pop' : 'shake');
      preloadPair(state.questions[state.idx + 1]);

      if (state.blitzTimeLeft <= 0 || state.idx >= state.questions.length - 1) {
        autoAdvanceTimer = setTimeout(finishGame, 420);
      } else {
        autoAdvanceTimer = setTimeout(nextQuestion, 480);
      }
      return;
    }

    // Classic 10
    var scored = E.scoreAnswer(correct, elapsedMs, state.streak);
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
    if (state.arenaMode === 'boss' && (state.bossHp <= 0 || state.playerHp <= 0)) {
      finishGame();
      return;
    }
    if (state.arenaMode === 'sudden' && state.killedBy) {
      finishGame();
      return;
    }

    state.idx += 1;
    if (state.idx >= state.questions.length) {
      finishGame();
      return;
    }

    state.answered = false;
    state.pickedSlot = null;
    state.spokenResult = null;
    state.playedA = false;
    state.playedB = false;
    state.blitzDeltaFlash = null;
    state.qStartAt = Date.now();
    preloadPair(state.questions[state.idx + 1]);
    render();

    if (state.arenaMode === 'boss' || state.arenaMode === 'sudden') startQuestionTimer();
    if (state.arenaMode === 'blitz') autoPlayBlitzPair(state.questions[state.idx]);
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

  function buildCurrentDuelUrl(freshSeed) {
    var base = window.location.origin && window.location.origin.startsWith('http')
      ? window.location.origin + window.location.pathname
      : 'https://pronounce.renlab.ai/duel';
    return E.buildDuelUrl(base, {
      mode: state.arenaMode,
      boss: state.arenaMode === 'boss' ? state.bossId : null,
      custom: state.customDeck ? E.encodeCustomDeck(DECK, state.customDeck.title, state.customDeck.slugs) : null,
      deck: state.deck,
      seed: freshSeed ? E.randomSeedCode() : state.seed,
      rival: state.playerName || (state.lang === 'zh' ? '神秘挑战者' : 'Challenger'),
      rhits: state.marks.filter(Boolean).length,
      rpts: state.points,
      rmarks: freshSeed ? null : state.marks,
      rtms: freshSeed ? null : state.timesMs,
      lang: state.lang,
    });
  }

  function buildCurrentShareText() {
    var align = state.arenaMode === 'wars' ? E.evaluateWarAlignment(state.warChoices) : null;
    return E.buildShareText({
      mode: state.arenaMode,
      bossId: state.bossId,
      bossWon: state.bossWon,
      playerHp: state.playerHp,
      bossHp: state.bossHp,
      survived: state.marks.filter(Boolean).length,
      killedBy: state.killedBy ? state.killedBy.entry.word : '',
      alignment: align,
      marks: state.marks,
      points: state.points,
      maxCombo: state.maxCombo,
      deck: state.deck,
      seed: state.seed,
      lang: state.lang,
      duelUrl: buildCurrentDuelUrl(false),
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

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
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
    var isZh = state.lang === 'zh';

    var accent = '#c6ff4d';
    var kicker = isZh ? 'SAY IT RIGHT! ARENA · 发音竞技场' : 'SAY IT RIGHT! ARENA · PRONUNCIATION DUEL';
    var headline = '';
    var statLine = '';
    var subText = '';
    var ctaRight = isZh ? '敢不敢同题 1v1 破我纪录？' : 'Race my live ghost on this exact seed →';

    if (state.arenaMode === 'boss') {
      var boss = E.BOSSES[state.bossId] || E.BOSSES.staff;
      accent = state.bossWon ? '#c6ff4d' : '#ff4d3d';
      kicker = (isZh ? '⚔️ BOSS 血条死斗 · ' : '⚔️ BOSS BATTLE · ') + boss.icon + ' ' + (isZh ? boss.nameZh : boss.nameEn);
      headline = state.bossWon ? (isZh ? '🏆 成功 KO BOSS！' : '🏆 BOSS KO\'D!') : (isZh ? '💀 被 BOSS 当场处决' : '💀 YOU GOT FIRED');
      statLine = (isZh ? '你的血量 ' : 'YOUR HP ') + state.playerHp + '   vs   BOSS ' + state.bossHp + ' HP   ·   ' + hits + '/' + total;
      subText = state.bossWon
        ? (isZh ? '完美压制毒舌 BOSS，敢不敢来打同一套题？' : 'Survived the boss fight. Try beating this exact seed.')
        : (isZh ? '在 ' + boss.nameZh + ' 面前翻车了，谁来替我报仇？' : 'Humbled by ' + boss.nameEn + '. Think you can survive?');
    } else if (state.arenaMode === 'sudden') {
      var sRank = E.suddenDeathRank(hits);
      accent = state.killedBy ? '#ff4d3d' : '#c6ff4d';
      kicker = isZh ? '💀 一命地狱连胜 · 死亡战报' : '💀 SUDDEN DEATH (1 HP) · OBITUARY';
      headline = sRank.emoji + ' ' + (isZh ? '连续存活 ' + hits + ' 词' : 'SURVIVED ' + hits + ' WORDS');
      statLine = (isZh ? sRank.zh : sRank.en) + '   ·   ' + state.points + (isZh ? ' 分' : ' pts');
      subText = state.killedBy
        ? (isZh ? '致命社死词：' + state.killedBy.entry.word + '（标准音 ' + state.killedBy.entry.ipa + '）' : 'Killed by "' + state.killedBy.entry.word + '" — real reading: ' + state.killedBy.entry.realEn)
        : (isZh ? '零失误通关全部 120 词！' : 'Cleared all 120 traps without a single miss!');
    } else if (state.arenaMode === 'blitz') {
      accent = '#64d2ff';
      kicker = isZh ? '⏱️ 60 秒极速听声抢答' : '⏱️ 60s BLITZ · ARCADE SPEEDRUN';
      headline = '⚡ ' + hits + (isZh ? ' 词 · ' : ' TRAPS · ') + state.points + (isZh ? ' 分' : ' PTS');
      var accPct = total ? Math.round((hits / total) * 100) : 0;
      statLine = (isZh ? '正确率 ' : 'ACCURACY ') + accPct + '%   ·   ' + (isZh ? '最高狂热 ' : 'MAX COMBO ') + state.maxCombo + 'x';
      subText = isZh ? '1.15 倍速高压连播，60 秒你能刷多少分？' : '1.15x rapid-fire traps. Beat my 60s score on the exact same words.';
    } else if (state.arenaMode === 'wars') {
      var align = E.evaluateWarAlignment(state.warChoices);
      accent = align.archetype.color;
      kicker = isZh ? '🔥 程序员千古发音圣战 · 阵营鉴定' : '🔥 DEV HOLY WARS · TRIBE ALIGNMENT';
      headline = align.archetype.emoji + ' ' + (isZh ? align.archetype.zh : align.archetype.en);
      statLine = (isZh ? '正统派 ' : 'PURIST ') + align.creatorPct + '%   /   ' + (isZh ? '反骨派 ' : 'REBEL ') + align.rebelPct + '%';
      subText = align.hillWord
        ? (isZh ? '死守阵地：' + align.hillWord + ' → ' + align.hillZh : 'Hill I die on: ' + align.hillWord + ' = ' + align.hillEn)
        : '';
      ctaRight = isZh ? '来测测你站哪一边 →' : 'Pick your side →';
    } else {
      var rank = E.rankForHits(hits, total);
      accent = rank.color;
      headline = rank.emoji + ' ' + (isZh ? rank.zh : rank.en);
      statLine = hits + ' / ' + total + '   ·   ' + state.points + (isZh ? ' 分' : ' pts') + (state.maxCombo >= 3 ? '   ·   🔥 ' + state.maxCombo + 'x' : '');
      var missed = state.questions.slice(0, total).filter(function (_, i) { return !state.marks[i]; }).map(function (q) { return q.entry.word; });
      subText = missed.length === 0
        ? (isZh ? '零失误通关！这 10 个高社死词一个没倒。' : 'Flawless run — dodged every single pronunciation trap.')
        : ((isZh ? '本局翻车词：' : 'Tripped on: ') + missed.slice(0, 5).join(' · '));
    }

    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#15171e';
    ctx.strokeStyle = '#272b38';
    ctx.lineWidth = 3;
    roundRect(ctx, 32, 32, W - 64, H - 64, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    roundRect(ctx, 32, 32, 14, H - 64, 7);
    ctx.fill();

    ctx.fillStyle = '#8d95a6';
    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(kicker, 86, 98);

    ctx.fillStyle = accent;
    ctx.font = '900 56px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(headline, 86, 186);

    ctx.fillStyle = '#f7f4ec';
    ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(statLine, 86, 248);

    // Visual result tiles (up to 15)
    var showN = Math.min(state.marks.length, 15);
    var tileW = showN > 10 ? 58 : 86;
    var gap = showN > 10 ? 10 : 14;
    for (var i = 0; i < showN; i++) {
      ctx.fillStyle = state.arenaMode === 'wars'
        ? (state.marks[i] ? '#c6ff4d' : '#c084fc')
        : (state.marks[i] ? '#c6ff4d' : '#ff4d3d');
      roundRect(ctx, 86 + i * (tileW + gap), 292, tileW, 50, 10);
      ctx.fill();
    }

    ctx.fillStyle = '#a4acbc';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(subText.slice(0, 74), 86, 412);

    ctx.strokeStyle = '#272b38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 488);
    ctx.lineTo(W - 86, 488);
    ctx.stroke();

    ctx.fillStyle = '#f7f4ec';
    ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('pronounce.renlab.ai/duel', 86, 544);

    ctx.fillStyle = accent;
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ctaRight, W - 86, 544);
    ctx.textAlign = 'left';

    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'say-it-arena-' + state.arenaMode + '-' + hits + '.png';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast(t().savedCard);
    }, 'image/png');
  }

  function renderTopbar() {
    return (
      '<header class="topbar">' +
        '<a class="brand" id="go-home"><span class="brand-dot"></span><span>' + esc(t().brand) + '</span></a>' +
        '<div class="top-controls">' +
          '<button class="chip-btn ' + (state.screen === 'board' ? 'active' : '') + '" id="open-board">' + esc(t().boardBtn) + '</button>' +
          '<button class="chip-btn ' + (state.screen === 'builder' ? 'active' : '') + '" id="open-builder">' + esc(t().roastBtn) + '</button>' +
          '<button class="chip-btn" id="toggle-sfx" aria-label="Toggle sound effects">' + (state.sfxOn ? '🔊' : '🔇') + '</button>' +
          '<button class="chip-btn" id="toggle-lang">' + (state.lang === 'zh' ? 'EN' : '中') + '</button>' +
        '</div>' +
      '</header>'
    );
  }

  function renderBoardRows(rows, mode) {
    if (state.lbData.loading) {
      return '<div class="lb-empty">' + esc(state.lang === 'zh' ? '正在拉取全网实时榜…' : 'Loading live global board…') + '</div>';
    }
    if (!rows || !rows.length) {
      return '<div class="lb-empty">' + esc(t().boardEmpty) + '</div>';
    }
    return rows.map(function (r, idx) {
      var ghHtml = r.github ? ' <a class="lb-gh" href="https://github.com/' + esc(r.github) + '" target="_blank" rel="noopener">@' + esc(r.github) + ' ↗</a>' : '';
      var meta = mode === 'sudden'
        ? (r.hits + (state.lang === 'zh' ? ' 词' : ' words') + (r.killedBy ? ' · 💀 ' + r.killedBy : ''))
        : (r.score + ' ' + t().pts + ' · ' + r.hits + (state.lang === 'zh' ? ' 命中' : ' hits'));
      return (
        '<div class="lb-row">' +
          '<span class="lb-rank">#' + (idx + 1) + '</span>' +
          '<div class="lb-who"><div class="lb-name">' + esc(r.name) + ghHtml + '</div></div>' +
          '<div class="lb-score">' + esc(meta) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderBoard() {
    var rows = state.lbScope === 'allTime' ? state.lbData.allTime : state.lbData.daily;
    return (
      '<section class="lb-card">' +
        '<h1 class="hero-h1" style="font-size:24px;">' + esc(t().boardTitle) + '</h1>' +
        '<p class="hero-sub" style="margin-bottom:10px;">' + esc(t().boardSub) + '</p>' +
        '<div class="lb-tabs">' +
          ['sudden', 'blitz', 'boss'].map(function (m) {
            var lbl = m === 'sudden' ? '💀 ' + t().arenas.sudden.name : m === 'blitz' ? '⏱️ ' + t().arenas.blitz.name : '⚔️ ' + t().arenas.boss.name;
            return '<button class="lb-tab ' + (state.lbMode === m ? 'active' : '') + '" data-lb-mode="' + m + '">' + esc(lbl) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="lb-tabs" style="margin-top:0;">' +
          '<button class="lb-tab ' + (state.lbScope === 'daily' ? 'active' : '') + '" data-lb-scope="daily">' + esc(t().boardToday) + '</button>' +
          '<button class="lb-tab ' + (state.lbScope === 'allTime' ? 'active' : '') + '" data-lb-scope="allTime">' + esc(t().boardAll) + '</button>' +
        '</div>' +
        '<div>' + renderBoardRows(rows, state.lbMode) + '</div>' +
        '<button class="primary-btn" id="back-home" style="margin-top:14px;">' + esc(t().backHome) + '</button>' +
      '</section>'
    );
  }

  function renderBuilder() {
    var isZh = state.lang === 'zh';
    var q = (state.builderQuery || '').toLowerCase().trim();
    var filtered = DECK.filter(function (e) {
      if (!q) return true;
      return e.word.toLowerCase().indexOf(q) !== -1 || e.slug.indexOf(q) !== -1 || e.deck.indexOf(q) !== -1;
    });
    var pickedSet = {};
    state.builderSlugs.forEach(function (s) { pickedSet[s] = true; });

    return (
      '<section class="builder-card">' +
        '<span class="hero-tag">🧪 TEAM ROAST · ZERO BACKEND</span>' +
        '<h1 class="hero-h1" style="font-size:24px;">' + esc(t().builderTitle) + '</h1>' +
        '<p class="hero-sub" style="margin-bottom:12px;">' + esc(t().builderSub) + '</p>' +
        '<input class="name-input" id="builder-title" style="width:100%;margin-bottom:8px;" maxlength="36" placeholder="' + esc(t().builderTitlePh) + '" value="' + esc(state.builderTitle) + '">' +
        '<div class="preset-row">' +
          Object.keys(TEAM_PRESETS).map(function (k) {
            var p = TEAM_PRESETS[k];
            return '<button class="preset-btn" data-preset="' + k + '">' + esc(isZh ? p.zh : p.en) + '</button>';
          }).join('') +
        '</div>' +
        '<input class="name-input" id="builder-search" style="width:100%;" placeholder="' + esc(t().builderSearchPh) + '" value="' + esc(state.builderQuery) + '">' +
        '<div class="section-label" style="margin-top:10px;">' + esc((isZh ? '已选 ' : 'SELECTED ') + state.builderSlugs.length + ' / 12') + '</div>' +
        '<div class="word-picker">' +
          filtered.map(function (e) {
            return '<button class="word-chip ' + (pickedSet[e.slug] ? 'picked' : '') + '" data-toggle-slug="' + esc(e.slug) + '">' + esc(e.word) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="primary-btn" id="builder-copy">' + esc(t().builderCopy) + '</button>' +
          '<button class="sec-btn" id="builder-play">' + esc(t().builderPlay) + '</button>' +
        '</div>' +
        '<button class="text-link-btn" id="back-home" style="margin-top:12px;width:100%;">' + esc(t().backHome) + '</button>' +
      '</section>'
    );
  }

  function renderHome() {
    var isZh = state.lang === 'zh';
    var arenas = t().arenas;
    var rivalHtml = '';
    if (state.rival && state.rival.name) {
      var mLbl = (arenas[state.arenaMode] && arenas[state.arenaMode].name) || arenas.classic.name;
      var hasGhost = Array.isArray(state.rival.marks) && state.rival.marks.length > 0;
      rivalHtml =
        '<section class="rival-banner">' +
          '<div class="rival-kicker">' + esc(t().rivalKicker) + '</div>' +
          '<p class="rival-title">' + esc(t().rivalBanner(state.rival.name, mLbl, state.rival.hits != null ? state.rival.hits : '?', state.rival.pts != null ? state.rival.pts : 0, hasGhost)) + '</p>' +
          '<button class="primary-btn crimson" id="accept-duel">' + esc(t().acceptDuel) + '</button>' +
        '</section>';
    }

    var arenaTabsHtml =
      '<div class="arena-grid">' +
        ['boss', 'sudden', 'blitz', 'wars', 'classic'].map(function (id) {
          var a = arenas[id];
          var cls = 'arena-tab' + (state.arenaMode === id ? ' active' : '') + (id === 'classic' ? ' full-span' : '');
          return (
            '<button class="' + cls + '" data-arena="' + id + '">' +
              '<div class="arena-tab-top">' + a.icon + ' <span>' + esc(a.name) + '</span>' +
                (id !== 'classic' ? '<span class="arena-pill">' + esc(a.pill) + '</span>' : '') +
              '</div>' +
              '<div class="arena-tab-sub">' + esc(a.sub) + '</div>' +
              (id === 'classic' ? '<span class="arena-pill">' + esc(a.pill) + '</span>' : '') +
            '</button>'
          );
        }).join('') +
      '</div>';

    var bodyCardHtml = '';
    if (state.arenaMode === 'boss') {
      var bossOrder = ['barraiser', 'neurips', 'staff'];
      var bossListHtml = '<div class="boss-list">' + bossOrder.map(function (bid) {
        var b = E.BOSSES[bid];
        return (
          '<button class="boss-card ' + (state.bossId === bid ? 'selected' : '') + '" data-boss="' + bid + '">' +
            '<div class="boss-avatar">' + b.icon + '</div>' +
            '<div class="boss-meta">' +
              '<div class="boss-name">' + esc(isZh ? b.nameZh : b.nameEn) + '</div>' +
              '<div class="boss-title">' + esc(isZh ? b.titleZh : b.titleEn) + '</div>' +
            '</div>' +
            '<div class="boss-stats">' + b.hp + ' HP<br>' + b.timerSec + 's ⏱️</div>' +
          '</button>'
        );
      }).join('') + '</div>';

      bodyCardHtml =
        '<section class="hero-card">' +
          '<span class="hero-tag">' + esc(t().arenaTag) + '</span>' +
          '<h1 class="hero-h1">' + esc(t().bossHeroTitle) + '</h1>' +
          '<p class="hero-sub">' + esc(t().bossHeroSub) + '</p>' +
          bossListHtml +
          '<button class="primary-btn crimson" id="start-boss">' + esc(t().startBoss) + '</button>' +
        '</section>';
    } else if (state.arenaMode === 'sudden') {
      var bestS = readLS('duel-sudden-best', 0);
      bodyCardHtml =
        '<section class="hero-card">' +
          '<span class="hero-tag">💀 1 HP · 120 WORDS · SPEED ESCALATION</span>' +
          '<h1 class="hero-h1">' + esc(t().suddenHeroTitle) + '</h1>' +
          '<p class="hero-sub">' + esc(t().suddenHeroSub) + '</p>' +
          '<button class="primary-btn amber" id="start-sudden">' + esc(t().startSudden) + '</button>' +
          (bestS > 0 ? '<div class="streak-pill">' + esc(t().suddenBest(bestS)) + '</div>' : '') +
        '</section>';
    } else if (state.arenaMode === 'blitz') {
      var bestB = readLS('duel-blitz-best', 0);
      bodyCardHtml =
        '<section class="hero-card">' +
          '<span class="hero-tag">⏱️ 60 SECONDS · 1.15× AUTO-PLAY · FEVER ×4</span>' +
          '<h1 class="hero-h1">' + esc(t().blitzHeroTitle) + '</h1>' +
          '<p class="hero-sub">' + esc(t().blitzHeroSub) + '</p>' +
          '<button class="primary-btn cyan" id="start-blitz">' + esc(t().startBlitz) + '</button>' +
          (bestB > 0 ? '<div class="streak-pill">' + esc(t().blitzBest(bestB)) + '</div>' : '') +
        '</section>';
    } else if (state.arenaMode === 'wars') {
      bodyCardHtml =
        '<section class="hero-card">' +
          '<span class="hero-tag">🔥 20 LEGENDARY HOLY WARS · BLIND VOTE</span>' +
          '<h1 class="hero-h1">' + esc(t().warsHeroTitle) + '</h1>' +
          '<p class="hero-sub">' + esc(t().warsHeroSub) + '</p>' +
          '<button class="primary-btn purple" id="start-wars">' + esc(t().startWars) + '</button>' +
        '</section>';
    } else {
      var d = t().decks;
      var ds = readLS('duel-daily-streak', null);
      var streakHtml = ds && ds.n >= 2 ? '<div class="streak-pill">' + esc(t().streakText(ds.n)) + '</div>' : '';
      bodyCardHtml =
        '<div class="mode-strip">' +
          '<button class="mode-tab ' + (state.playMode === 'ear' ? 'active' : '') + '" data-mode="ear">' + esc(t().modeEar) + '</button>' +
          '<button class="mode-tab ' + (state.playMode === 'speak' ? 'active' : '') + '" data-mode="speak">' + esc(t().modeSpeak) + '</button>' +
        '</div>' +
        '<section class="hero-card">' +
          '<span class="hero-tag">' + esc(t().arenaTag) + '</span>' +
          '<h1 class="hero-h1">' + esc(t().classicHeroTitle) + '</h1>' +
          '<p class="hero-sub">' + esc(t().classicHeroSub) + '</p>' +
          '<button class="primary-btn" id="play-today">' + esc(t().playDaily) + '</button>' +
          streakHtml +
        '</section>' +
        '<div class="section-label">' + esc(t().chooseDeck) + '</div>' +
        '<div class="deck-grid">' +
          ['ai', 'papers', 'fresh', 'wars', 'daily', 'dev', 'mix'].map(function (id) {
            return (
              '<button class="deck-btn ' + (id === 'mix' ? 'full-span' : '') + '" data-deck="' + id + '">' +
                '<span class="deck-icon">' + d[id].icon + '</span>' +
                '<span class="deck-name">' + esc(d[id].name) + '</span>' +
                '<span class="deck-desc">' + esc(d[id].desc) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    var customHtml = '';
    if (state.customDeck && state.customDeck.slugs && !state.rival) {
      customHtml =
        '<section class="custom-banner">' +
          '<div class="rival-kicker" style="color:var(--lime)">' + esc(t().customKicker) + '</div>' +
          '<p class="rival-title">' + esc(state.customDeck.title + ' (' + state.customDeck.slugs.length + (isZh ? ' 词' : ' words') + ')') + '</p>' +
          '<button class="primary-btn" id="accept-custom">' + esc(t().customAccept) + '</button>' +
        '</section>';
    }

    return customHtml + rivalHtml + arenaTabsHtml + bodyCardHtml;
  }

  function renderPlay(animClass) {
    var q = state.questions[state.idx];
    var e = q.entry;
    var isZh = state.lang === 'zh';
    var isWars = state.arenaMode === 'wars';
    var isBoss = state.arenaMode === 'boss';
    var isSudden = state.arenaMode === 'sudden';
    var isBlitz = state.arenaMode === 'blitz';

    // Top mode-specific HUD
    var topHudHtml = '';
    if (isBoss) {
      var boss = E.BOSSES[state.bossId] || E.BOSSES.staff;
      var youPct = Math.max(0, Math.min(100, state.playerHp));
      var bossPct = Math.max(0, Math.min(100, (state.bossHp / state.bossMaxHp) * 100));
      var tauntHtml = '';
      if (state.answered && state.lastBossTurn && (state.lastBossTurn.tauntEn || state.lastBossTurn.tauntZh)) {
        var isCounter = state.lastBossTurn.outcome === 'crit';
        tauntHtml = '<div class="boss-taunt ' + (isCounter ? 'counter' : '') + '">' + boss.icon + ' ' + esc(isZh ? state.lastBossTurn.tauntZh : state.lastBossTurn.tauntEn) + '</div>';
      }
      topHudHtml =
        '<div class="boss-hud">' +
          '<div class="hp-grid">' +
            '<div class="hp-side">' +
              '<div class="hp-label"><span>YOU</span><span>' + state.playerHp + ' HP</span></div>' +
              '<div class="hp-track"><div class="hp-fill you" style="width:' + youPct + '%"></div></div>' +
            '</div>' +
            '<div class="hp-vs">VS</div>' +
            '<div class="hp-side right">' +
              '<div class="hp-label"><span>' + state.bossHp + ' HP</span><span>' + boss.icon + ' ' + esc(isZh ? ({ staff: '架构师', neurips: '审稿人', barraiser: '终面官' }[boss.id] || boss.nameZh) : boss.nameEn) + '</span></div>' +
              '<div class="hp-track"><div class="hp-fill boss" style="width:' + bossPct + '%"></div></div>' +
            '</div>' +
          '</div>' +
          tauntHtml +
        '</div>';
    }

    // Live Ghost Duel ticker
    var ghostHudHtml = '';
    if (state.rival && Array.isArray(state.rival.marks) && state.rival.marks.length > 0) {
      ghostHudHtml =
        '<div class="ghost-hud">' +
          '<span>👻 ' + esc(isZh ? '实时幽灵赛' : 'LIVE GHOST') + '</span>' +
          '<span>YOU <strong>' + state.ghostPlayerScore + '</strong> — <strong>' + state.ghostRivalScore + '</strong> ' + esc(state.rival.name) + '</span>' +
        '</div>';
    }

    // Timer bar (Boss / Sudden / Blitz)
    var timerHtml = '';
    if (isBoss || isSudden || isBlitz) {
      var left = isBlitz ? state.blitzTimeLeft : state.shotLeftSec;
      var max = isBlitz ? 60.0 : (state.shotMaxSec || 10);
      var pct = Math.max(0, Math.min(100, (left / max) * 100));
      var tCls = left <= 3 ? 'danger' : left <= max * 0.45 ? 'warn' : '';
      var leftLabel = isBlitz
        ? '⏱️ BLITZ' + (state.blitzDeltaFlash ? '<span class="delta-flash ' + (state.blitzDeltaFlash > 0 ? 'plus' : 'minus') + '">' + (state.blitzDeltaFlash > 0 ? '+' : '') + state.blitzDeltaFlash + 's</span>' : '')
        : isSudden
          ? '❤️ 1 HP · ' + esc(isZh ? E.suddenDeathConfig(state.marks.length).labelZh : E.suddenDeathConfig(state.marks.length).labelEn) + ' (' + currentPlaybackRate().toFixed(2) + '×)'
          : '⏱️ ' + esc(isZh ? '限时抢答' : 'SHOT CLOCK');
      var rightExtras = isBlitz
        ? '<span class="fever-pill ' + (state.blitzMult >= 4 ? 'max' : state.blitzMult >= 2 ? 'hot' : '') + '">🔥 ×' + state.blitzMult + '</span> '
        : '';
      timerHtml =
        '<div class="timer-wrap">' +
          '<div class="timer-head"><span>' + leftLabel + '</span><span>' + rightExtras + '<span id="timer-val" class="timer-val ' + tCls + '">' + left.toFixed(1) + 's</span></span></div>' +
          '<div class="timer-track"><div id="timer-bar" class="timer-bar ' + tCls + '" style="width:' + pct.toFixed(1) + '%"></div></div>' +
        '</div>';
    }

    // Standard HUD & progress dots
    var hudRow =
      '<div class="hud">' +
        '<span class="hud-stat"><strong>' + state.points + '</strong> ' + esc(t().pts) + (isSudden ? ' · 🔥 ' + state.marks.filter(Boolean).length : '') + '</span>' +
        '<span class="combo-pill ' + (state.streak >= 2 ? 'shown' : '') + '">' + esc(t().combo(state.streak)) + '</span>' +
      '</div>';

    var dotsHtml = '';
    if (!isSudden && !isBlitz) {
      var dotCount = state.questions.length;
      dotsHtml = '<div class="progress-dots" style="grid-template-columns:repeat(' + dotCount + ',1fr)">' + state.questions.map(function (_, i) {
        var cls = 'p-dot';
        if (i < state.marks.length) cls += isWars ? ' hit' : (state.marks[i] ? ' hit' : ' miss');
        else if (i === state.idx) cls += ' current';
        return '<div class="' + cls + '"></div>';
      }).join('') + '</div>';
    }

    // Pads or Speak mic
    var bodyHtml = '';
    var useEar = state.arenaMode !== 'classic' || state.playMode === 'ear' || state.answered;
    if (useEar) {
      bodyHtml = '<div class="pads">' + ['A', 'B'].map(function (slot) {
        var isReal = q.realSlot === slot;
        var padCls = 'pad';
        if (state.playingSlot === slot) padCls += ' playing';
        if (state.answered) {
          if (isWars) {
            if (state.pickedSlot === slot) padCls += ' correct';
            else padCls += ' dimmed';
          } else {
            if (isReal) padCls += ' correct';
            else if (state.pickedSlot === slot) padCls += ' wrong';
            else padCls += ' dimmed';
          }
        }
        var label = isReal ? (isZh ? e.realZh : e.realEn) : (isZh ? e.trapZh : e.trapEn);
        var tagTxt = isWars
          ? (isReal ? t().officialTag : t().rebelTag)
          : (isReal ? t().realTag : t().trapTag);
        var pickLbl = isWars ? (slot === 'A' ? t().voteA : t().voteB) : (slot === 'A' ? t().pickA : t().pickB);
        var bottomHtml = state.answered
          ? '<div class="pad-revealed"><strong>' + esc(tagTxt) + '</strong><br>' + esc(label) + '</div>'
          : '<button class="pad-pick" data-pick="' + slot + '">' + esc(pickLbl) + '</button>';

        var wasPlayed = slot === 'A' ? state.playedA : state.playedB;
        var playLbl = state.playingSlot === slot ? t().playing : wasPlayed ? t().heard : t().play;
        var badgeLbl = isWars ? (slot === 'A' ? t().campA : t().campB) : (slot === 'A' ? t().soundA : t().soundB);

        return (
          '<div class="' + padCls + '" id="pad-' + slot + '">' +
            '<button class="pad-listen" data-play="' + slot + '">' +
              '<span class="pad-badge">' + esc(badgeLbl) + '</span>' +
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

    // Feedback reveal drawer (Blitz auto-advances fast so keep feedback ultra-compact)
    var revealHtml = '';
    if (state.answered) {
      var hit = state.marks[state.marks.length - 1];
      var receipt = isZh ? e.receiptZh : e.receiptEn;
      var badge = isZh ? e.badgeZh : e.badgeEn;

      var clashHtml = '';
      if (isBoss && state.lastBossTurn) {
        var o = state.lastBossTurn.outcome;
        var cCls = o === 'crit' ? 'crit' : o === 'speed' ? 'speed' : o === 'clash' ? 'clash' : 'bad';
        clashHtml = '<div class="clash-pill ' + cCls + '">' + esc(t().clashLabels[o]) + '</div>';
      }

      var ghostLine = '';
      if (state.lastGhostVerdict) {
        var gv = state.lastGhostVerdict;
        var gSecs = gv.ghostMs ? (gv.ghostMs / 1000).toFixed(1) + 's' : '';
        var msg = gv.ghostHit
          ? (isZh ? '👻 ' + state.rival.name + ' 用 ' + gSecs + ' 答对本题' : '👻 ' + state.rival.name + ' got this in ' + gSecs)
          : (isZh ? '👻 ' + state.rival.name + ' 在本题踩坑翻车了！' : '👻 ' + state.rival.name + ' fell for this trap!');
        ghostLine = '<div class="ghost-verdict">' + esc(msg) + '</div>';
      }

      var warSplitHtml = '';
      if (isWars && Array.isArray(e.campSplit)) {
        var live = state.liveWars[e.slug];
        var sp = (live && Array.isArray(live.split)) ? live.split : e.campSplit;
        var totalV = live ? live.total : 100;
        warSplitHtml =
          '<div class="war-split">' +
            '<div class="war-split-labels">' +
              '<span style="color:var(--lime)">' + sp[0] + '% ' + esc(isZh ? '官方/主流' : 'Official') + '</span>' +
              '<span style="color:var(--purple)">' + sp[1] + '% ' + esc(isZh ? '反骨派' : 'Rebel') + '</span>' +
            '</div>' +
            '<div class="war-bar">' +
              '<div class="war-bar-real" style="width:' + sp[0] + '%"></div>' +
              '<div class="war-bar-rebel" style="width:' + sp[1] + '%"></div>' +
            '</div>' +
            '<div class="live-votes-note">' + esc(t().liveVotes(totalV)) + '</div>' +
          '</div>';
      }

      var spokenNote = state.spokenResult && state.spokenResult.matched
        ? '<div class="ipa-line" style="color: var(--cyan);">' + esc(t().micHeard(state.spokenResult.matched)) + '</div>'
        : '';

      var isGameEnding = (isBoss && (state.bossHp <= 0 || state.playerHp <= 0))
        || (isSudden && Boolean(state.killedBy))
        || (state.idx >= state.questions.length - 1);
      var btnText = isGameEnding ? t().seeVerdict : t().nextWord;

      var vTitle = isWars ? t().voted
        : (!hit && state.lastBossTurn && state.lastBossTurn.outcome === 'timeout') || (state.killedBy && state.killedBy.timedOut)
          ? t().timedOut
          : (hit ? t().nailedIt + ' +' + (state.lastPoints || 100) : t().busted);

      revealHtml =
        '<div class="reveal-box">' +
          clashHtml +
          ghostLine +
          '<div class="verdict-row">' +
            '<span class="verdict-title ' + (isWars || hit ? 'hit' : 'miss') + '">' + esc(vTitle) + '</span>' +
            '<span class="source-pill">' + esc(badge) + '</span>' +
          '</div>' +
          warSplitHtml +
          spokenNote +
          '<div class="ipa-line">' + esc(e.ipa) + ' · ' + esc(isZh ? e.realZh : e.realEn) + '</div>' +
          (!isBlitz ? '<p class="receipt-text">' + esc(receipt) + ' <a href="' + esc(e.sourceUrl) + '" target="_blank" rel="noopener">↗</a></p>' : '') +
          (!isBlitz ? '<button class="primary-btn" id="next-q">' + esc(btnText) + '</button>' : '') +
        '</div>';
    }

    var hintTxt = isWars ? t().warHint
      : isBlitz ? t().blitzHint
      : (state.arenaMode === 'classic' && state.playMode === 'speak' && !state.answered) ? t().speakHint
      : t().earHint;

    return (
      topHudHtml +
      ghostHudHtml +
      timerHtml +
      hudRow +
      dotsHtml +
      '<section class="stage-card ' + (animClass || '') + '">' +
        '<div class="q-counter">' + esc(isSudden || isBlitz ? t().qEndless(state.idx) : t().qOf(state.idx, state.questions.length)) + '</div>' +
        '<div class="word-display">' + esc(e.word) + '</div>' +
        '<p class="prompt-hint">' + esc(hintTxt) + '</p>' +
        bodyHtml +
        revealHtml +
      '</section>'
    );
  }

  function renderResult() {
    var hits = state.marks.filter(Boolean).length;
    var total = state.marks.length || 1;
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

    var emoji, title, color, scoreLine, extraHtml = '';
    if (state.arenaMode === 'boss') {
      var boss = E.BOSSES[state.bossId] || E.BOSSES.staff;
      emoji = state.bossWon ? '🏆' : '💀';
      title = state.bossWon ? t().bossKoTitle : t().bossFailTitle;
      color = state.bossWon ? '#c6ff4d' : '#ff4d3d';
      scoreLine = '<strong>YOU ' + state.playerHp + ' HP</strong> vs ' + boss.icon + ' <strong>' + state.bossHp + ' HP</strong> · ' + hits + '/' + total;
    } else if (state.arenaMode === 'sudden') {
      var sRank = E.suddenDeathRank(hits);
      emoji = sRank.emoji;
      title = isZh ? sRank.zh : sRank.en;
      color = sRank.color;
      scoreLine = '<strong>' + hits + (isZh ? ' 词存活' : ' Words Survived') + '</strong> · ' + state.points + ' ' + esc(t().pts);
      if (state.killedBy) {
        var ke = state.killedBy.entry;
        extraHtml =
          '<div class="killer-box">' +
            '<div class="killer-kicker">💀 ' + esc(t().suddenKilledBy) + '</div>' +
            '<div class="killer-word">' + esc(ke.word) + ' <span style="font-size:13px;color:var(--lime)">' + esc(ke.ipa) + '</span></div>' +
            '<div class="killer-detail">' + esc(isZh ? ke.receiptZh : ke.receiptEn) + '</div>' +
          '</div>';
      } else {
        extraHtml = '<div class="vs-result win">' + esc(t().suddenCleared) + '</div>';
      }
    } else if (state.arenaMode === 'blitz') {
      var acc = Math.round((hits / total) * 100);
      emoji = hits >= 18 ? '👑' : hits >= 10 ? '⚡' : '⏱️';
      title = hits + (isZh ? ' 词极速通关' : ' Traps in 60s');
      color = '#64d2ff';
      scoreLine = '<strong>' + state.points + ' ' + esc(t().pts) + '</strong> · ' + acc + '% · 🔥 ' + state.maxCombo + 'x';
    } else if (state.arenaMode === 'wars') {
      var align = E.evaluateWarAlignment(state.warChoices);
      emoji = align.archetype.emoji;
      title = isZh ? align.archetype.zh : align.archetype.en;
      color = align.archetype.color;
      scoreLine = '<strong>' + align.creatorPct + '%</strong> ' + esc(isZh ? '正统' : 'Purist') + ' / <strong>' + align.rebelPct + '%</strong> ' + esc(isZh ? '反骨' : 'Rebel');
      if (align.hillWord) {
        extraHtml =
          '<div class="killer-box" style="border-color:var(--purple);background:var(--purple-dim);">' +
            '<div class="killer-kicker" style="color:var(--purple);">🚩 ' + esc(isZh ? '你死守的圣战阵地' : 'THE HILL YOU DIE ON') + '</div>' +
            '<div class="killer-word">' + esc(align.hillWord) + '</div>' +
            '<div class="killer-detail">' + esc(isZh ? align.hillZh : align.hillEn) + '</div>' +
          '</div>';
      }
    } else {
      var rank = E.rankForHits(hits, total);
      emoji = rank.emoji;
      title = isZh ? rank.zh : rank.en;
      color = rank.color;
      scoreLine = '<strong>' + hits + ' / ' + total + '</strong> · ' + state.points + ' ' + esc(t().pts) + (state.maxCombo >= 2 ? ' · 🔥 ' + state.maxCombo + 'x' : '');
    }

    var tileCount = Math.min(state.marks.length, 20);
    var tiles = state.marks.slice(0, tileCount).map(function (m) {
      var style = state.arenaMode === 'wars' && !m ? 'style="background:var(--purple)"' : '';
      return '<div class="r-tile ' + (m ? 'hit' : '') + '" ' + style + '></div>';
    }).join('');

    var rows = state.questions.slice(0, state.marks.length).map(function (q, i) {
      var ok = state.marks[i];
      var e = q.entry;
      return (
        '<div class="autopsy-row">' +
          '<div class="a-left">' +
            '<div class="a-word ' + (ok ? 'hit' : 'miss') + '">' + (state.arenaMode === 'wars' ? (ok ? '⚖️ ' : '🏴‍☠️ ') : (ok ? '✓ ' : '✗ ')) + esc(e.word) + '</div>' +
            '<div class="a-sub">' + esc(e.ipa) + ' · ' + esc(isZh ? e.realZh : e.realEn) + '</div>' +
          '</div>' +
          '<button class="mini-play" data-replay="' + esc(e.realAudio) + '">▶ ' + esc(isZh ? '标准音' : 'Real') + '</button>' +
        '</div>'
      );
    }).join('');

    return (
      '<section class="result-card">' +
        vsHtml +
        '<div class="rank-emoji">' + emoji + '</div>' +
        '<h2 class="rank-name" style="color:' + color + '">' + esc(title) + '</h2>' +
        '<div class="result-score">' + scoreLine + '</div>' +
        '<div class="result-grid">' + tiles + '</div>' +
        extraHtml +
        '<div class="lb-submit-box">' +
          '<div class="lb-submit-head">' + esc(t().submitTitle) + '</div>' +
          '<div class="lb-inputs">' +
            '<input class="name-input" id="player-name" maxlength="20" placeholder="' + esc(t().namePlaceholder) + '" value="' + esc(state.playerName) + '">' +
            '<input class="name-input" id="github-handle" maxlength="39" placeholder="' + esc(t().ghPlaceholder) + '" value="' + esc(state.githubHandle) + '">' +
          '</div>' +
          (state.lbSubmitted
            ? '<div class="lb-rank-badge">' + esc(t().submittedRank(state.lbRank || 1)) + '</div>'
            : '<button class="sec-btn" id="submit-lb" style="width:100%;border-color:var(--lime);color:var(--lime);">' + esc(t().submitBtn) + '</button>') +
        '</div>' +
        '<button class="primary-btn" id="copy-duel-link">' + esc(t().challengeBtn) + '</button>' +
        '<div class="share-grid">' +
          '<button class="sec-btn x-btn" id="post-x">' + esc(t().postX) + '</button>' +
          '<button class="sec-btn" id="save-card">' + esc(t().saveCard) + '</button>' +
          '<button class="sec-btn" id="copy-text">' + esc(t().copyText) + '</button>' +
          '<button class="sec-btn" id="play-again">' + esc(t().playAgain) + '</button>' +
        '</div>' +
        (state.rival ? '<button class="text-link-btn" id="send-rematch" style="margin-top:10px;color:var(--lime);">' + esc(t().rematchBtn) + '</button>' : '') +
        '<div class="repo-cta">' +
          '<div class="repo-cta-title"><span>' + esc(t().repoCtaTitle) + '</span></div>' +
          '<code>brew install anzy-renlab-ai/tap/say-it && say-it Kettu</code>' +
          '<a href="https://github.com/anzy-renlab-ai/pronounce" target="_blank" rel="noopener">' + esc(t().repoCtaLink) + '</a>' +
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
      : state.screen === 'board' ? renderBoard()
      : state.screen === 'builder' ? renderBuilder()
      : renderHome();
    root.innerHTML = renderTopbar() + '<main>' + mainHtml + '</main><footer class="footer">' + t().footerHtml + '</footer>';
    bindEvents();
  }

  function bindEvents() {
    var goHome = document.getElementById('go-home');
    if (goHome) goHome.addEventListener('click', function () { clearTimers(); stopAudio(); state.screen = 'home'; render(); });

    var openBoard = document.getElementById('open-board');
    if (openBoard) openBoard.addEventListener('click', function () {
      clearTimers(); stopAudio();
      state.screen = 'board';
      fetchLeaderboard(state.lbMode || 'sudden');
    });

    var openBuilder = document.getElementById('open-builder');
    if (openBuilder) openBuilder.addEventListener('click', function () {
      clearTimers(); stopAudio();
      state.screen = 'builder';
      render();
    });

    document.querySelectorAll('[data-lb-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () { fetchLeaderboard(btn.dataset.lbMode); });
    });

    document.querySelectorAll('[data-lb-scope]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.lbScope = btn.dataset.lbScope; render(); });
    });

    var bTitle = document.getElementById('builder-title');
    if (bTitle) bTitle.addEventListener('input', function () { state.builderTitle = bTitle.value.slice(0, 36); });

    var bSearch = document.getElementById('builder-search');
    if (bSearch) bSearch.addEventListener('input', function () {
      state.builderQuery = bSearch.value;
      render();
      var el = document.getElementById('builder-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });

    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = TEAM_PRESETS[btn.dataset.preset];
        if (!p) return;
        state.builderTitle = state.lang === 'zh' ? p.zh : p.en;
        state.builderSlugs = p.slugs.slice();
        render();
      });
    });

    document.querySelectorAll('[data-toggle-slug]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slug = btn.dataset.toggleSlug;
        var i = state.builderSlugs.indexOf(slug);
        if (i !== -1) state.builderSlugs.splice(i, 1);
        else if (state.builderSlugs.length < 12) state.builderSlugs.push(slug);
        render();
      });
    });

    var bCopy = document.getElementById('builder-copy');
    if (bCopy) bCopy.addEventListener('click', function () {
      if (state.builderSlugs.length < 5) { showToast(t().builderNeed5); return; }
      var base = window.location.origin && window.location.origin.startsWith('http')
        ? window.location.origin + window.location.pathname
        : 'https://pronounce.renlab.ai/duel';
      var encoded = E.encodeCustomDeck(DECK, state.builderTitle || (state.lang === 'zh' ? '团队防社死考卷' : 'Team Roast'), state.builderSlugs);
      var url = E.buildDuelUrl(base, { custom: encoded, seed: E.randomSeedCode(), lang: state.lang });
      copyStr(url, t().builderCopied);
    });

    var bPlay = document.getElementById('builder-play');
    if (bPlay) bPlay.addEventListener('click', function () {
      if (state.builderSlugs.length < 5) { showToast(t().builderNeed5); return; }
      startGame({
        mode: 'classic',
        customDeck: { title: state.builderTitle || (state.lang === 'zh' ? '团队防社死考卷' : 'Team Roast'), slugs: state.builderSlugs.slice() },
      });
    });

    var acceptCustom = document.getElementById('accept-custom');
    if (acceptCustom) acceptCustom.addEventListener('click', function () {
      startGame({ mode: 'classic', customDeck: state.customDeck, seed: state.seed });
    });

    var ghInput = document.getElementById('github-handle');
    if (ghInput) ghInput.addEventListener('input', function () {
      state.githubHandle = ghInput.value.trim().replace(/^@+/, '').slice(0, 39);
      try { localStorage.setItem('duel-github', state.githubHandle); } catch (e) {}
    });

    var submitLb = document.getElementById('submit-lb');
    if (submitLb) submitLb.addEventListener('click', submitScoreToBoard);

    var langBtn = document.getElementById('toggle-lang');
    if (langBtn) langBtn.addEventListener('click', function () { state.lang = state.lang === 'zh' ? 'en' : 'zh'; render(); });

    var sfxBtn = document.getElementById('toggle-sfx');
    if (sfxBtn) sfxBtn.addEventListener('click', function () { state.sfxOn = !state.sfxOn; render(); });

    document.querySelectorAll('[data-arena]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.arenaMode = btn.dataset.arena;
        render();
      });
    });

    document.querySelectorAll('[data-boss]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.bossId = btn.dataset.boss;
        render();
      });
    });

    document.querySelectorAll('.mode-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { state.playMode = btn.dataset.mode; render(); });
    });

    var acceptBtn = document.getElementById('accept-duel');
    if (acceptBtn) acceptBtn.addEventListener('click', function () {
      startGame({ mode: state.arenaMode, bossId: state.bossId, deck: state.deck, seed: state.seed, customDeck: state.customDeck, keepRival: true });
    });

    var startBossBtn = document.getElementById('start-boss');
    if (startBossBtn) startBossBtn.addEventListener('click', function () { startGame({ mode: 'boss', bossId: state.bossId }); });

    var startSuddenBtn = document.getElementById('start-sudden');
    if (startSuddenBtn) startSuddenBtn.addEventListener('click', function () { startGame({ mode: 'sudden' }); });

    var startBlitzBtn = document.getElementById('start-blitz');
    if (startBlitzBtn) startBlitzBtn.addEventListener('click', function () { startGame({ mode: 'blitz' }); });

    var startWarsBtn = document.getElementById('start-wars');
    if (startWarsBtn) startWarsBtn.addEventListener('click', function () { startGame({ mode: 'wars', deck: 'wars' }); });

    var todayBtn = document.getElementById('play-today');
    if (todayBtn) todayBtn.addEventListener('click', function () { startGame({ mode: 'classic', deck: 'today', seed: E.todayISO() }); });

    document.querySelectorAll('.deck-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { startGame({ mode: 'classic', deck: btn.dataset.deck }); });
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
    if (swEar) swEar.addEventListener('click', function () { state.playMode = 'ear'; render(); });

    var nextBtn = document.getElementById('next-q');
    if (nextBtn) nextBtn.addEventListener('click', nextQuestion);

    var nameInput = document.getElementById('player-name');
    if (nameInput) nameInput.addEventListener('input', function () {
      state.playerName = nameInput.value.trim().slice(0, 20);
      try { localStorage.setItem('duel-name', state.playerName); } catch (e) {}
    });

    var duelBtn = document.getElementById('copy-duel-link');
    if (duelBtn) duelBtn.addEventListener('click', function () { copyStr(buildCurrentDuelUrl(false), t().copiedLink); });

    var rematchBtn = document.getElementById('send-rematch');
    if (rematchBtn) rematchBtn.addEventListener('click', function () { copyStr(buildCurrentDuelUrl(true), t().copiedLink); });

    var copyTextBtn = document.getElementById('copy-text');
    if (copyTextBtn) copyTextBtn.addEventListener('click', function () { copyStr(buildCurrentShareText(), t().copiedText); });

    var postXBtn = document.getElementById('post-x');
    if (postXBtn) postXBtn.addEventListener('click', function () {
      window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(buildCurrentShareText()), '_blank', 'noopener');
    });

    var saveCardBtn = document.getElementById('save-card');
    if (saveCardBtn) saveCardBtn.addEventListener('click', downloadScoreCard);

    var againBtn = document.getElementById('play-again');
    if (againBtn) againBtn.addEventListener('click', function () {
      startGame({ mode: state.arenaMode, bossId: state.bossId, deck: state.deck === 'today' ? 'mix' : state.deck });
    });

    var backHome = document.getElementById('back-home');
    if (backHome) backHome.addEventListener('click', function () { clearTimers(); stopAudio(); state.screen = 'home'; render(); });

    document.querySelectorAll('[data-replay]').forEach(function (btn) {
      btn.addEventListener('click', function () { playClip(btn.dataset.replay, 'REPLAY'); });
    });
  }

  // Desktop keyboard shortcuts (1/2 play A/B, A/B or Arrows pick, Enter/Space next)
  document.addEventListener('keydown', function (ev) {
    if (state.screen !== 'play' || (ev.target && ev.target.tagName === 'INPUT')) return;
    var q = state.questions[state.idx];
    if (!q) return;
    var k = ev.key.toLowerCase();
    var canPick = state.arenaMode !== 'classic' || state.playMode === 'ear';
    if (k === '1') playClip(q.audioA, 'A');
    else if (k === '2') playClip(q.audioB, 'B');
    else if (!state.answered && canPick && (k === 'a' || ev.key === 'ArrowLeft')) lockAnswer('A' === q.realSlot, { slot: 'A' });
    else if (!state.answered && canPick && (k === 'b' || ev.key === 'ArrowRight')) lockAnswer('B' === q.realSlot, { slot: 'B' });
    else if (state.answered && state.arenaMode !== 'blitz' && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      nextQuestion();
    }
  });

  render();
})();
