import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO = path.resolve(import.meta.dirname, '..');
const DUEL_DIR = path.join(REPO, 'docs', 'duel');
const Engine = require(path.join(DUEL_DIR, 'engine.js'));
const DECK = JSON.parse(fs.readFileSync(path.join(DUEL_DIR, 'deck.json'), 'utf8'));

test('expanded arena deck has 120 unique entries (6 decks x 20) and 240 valid MP3 files', () => {
  assert.equal(DECK.length, 120);
  const counts = { daily: 0, ai: 0, dev: 0, papers: 0, wars: 0, fresh: 0 };
  const slugs = new Set();

  for (const e of DECK) {
    assert.ok(e.slug && !slugs.has(e.slug), `duplicate or empty slug: ${e.slug}`);
    slugs.add(e.slug);
    assert.ok(counts[e.deck] !== undefined, `unexpected deck: ${e.deck}`);
    counts[e.deck] += 1;

    assert.ok(e.word && e.ipa, `missing word/ipa for ${e.slug}`);
    assert.ok(e.realEn && e.trapEn && e.realZh && e.trapZh, `missing bilingual labels for ${e.slug}`);
    assert.ok(e.receiptEn && e.receiptZh, `missing receipts for ${e.slug}`);
    assert.ok(Array.isArray(e.speakAccept) && e.speakAccept.length > 0, `missing speakAccept for ${e.slug}`);

    if (e.deck === 'wars') {
      assert.ok(Array.isArray(e.campSplit) && e.campSplit.length === 2, `missing campSplit for wars word ${e.slug}`);
      assert.equal(e.campSplit[0] + e.campSplit[1], 100, `campSplit must sum to 100 for ${e.slug}`);
    }

    for (const rel of [e.realAudio, e.trapAudio]) {
      const full = path.join(DUEL_DIR, rel);
      assert.ok(fs.existsSync(full), `missing audio file: ${rel}`);
      const size = fs.statSync(full).size;
      assert.ok(size > 500, `audio clip too small (${size}B): ${rel}`);
    }
  }

  assert.deepEqual(counts, { daily: 20, ai: 20, dev: 20, papers: 20, wars: 20, fresh: 20 });
});

test('buildRound is deterministic across all 6 decks, balanced for today, and supports full 120-word gauntlets', () => {
  const r1 = Engine.buildRound(DECK, 'today', '2026-12-25', 10);
  const r2 = Engine.buildRound(DECK, 'today', '2026-12-25', 10);
  const r3 = Engine.buildRound(DECK, 'today', '2026-12-26', 10);

  assert.equal(r1.length, 10);
  assert.deepEqual(
    r1.map((q) => [q.entry.slug, q.realSlot, q.audioA, q.audioB]),
    r2.map((q) => [q.entry.slug, q.realSlot, q.audioA, q.audioB]),
  );
  assert.notDeepEqual(
    r1.map((q) => q.entry.slug),
    r3.map((q) => q.entry.slug),
  );

  // Today's 10 draws from all 6 decks
  const decksHit = new Set(r1.map((q) => q.entry.deck));
  assert.equal(decksHit.size, 6);

  // Every single deck stays strictly inside that deck
  for (const id of ['daily', 'ai', 'dev', 'papers', 'wars', 'fresh']) {
    const round = Engine.buildRound(DECK, id, 'SEED42', 10);
    assert.equal(round.length, 10);
    assert.ok(round.every((q) => q.entry.deck === id));
    assert.equal(new Set(round.map((q) => q.entry.slug)).size, 10);
    for (const q of round) {
      assert.ok(q.realSlot === 'A' || q.realSlot === 'B');
      if (q.realSlot === 'A') {
        assert.equal(q.audioA, q.entry.realAudio);
        assert.equal(q.audioB, q.entry.trapAudio);
      } else {
        assert.equal(q.audioA, q.entry.trapAudio);
        assert.equal(q.audioB, q.entry.realAudio);
      }
    }
  }

  // Full 120-word gauntlet for Sudden Death / Blitz
  const gauntlet = Engine.buildRound(DECK, 'mix', 'GAUNTLET1', 120);
  assert.equal(gauntlet.length, 120);
  assert.equal(new Set(gauntlet.map((q) => q.entry.slug)).size, 120);
});

test('Boss Battle builds deterministic domain rounds and resolves HP damage & taunts accurately', () => {
  for (const bossId of ['staff', 'neurips', 'barraiser']) {
    const q1 = Engine.buildBossRound(DECK, bossId, 'BOSS99');
    const q2 = Engine.buildBossRound(DECK, bossId, 'BOSS99');
    assert.equal(q1.length, 12);
    assert.deepEqual(q1.map((q) => q.entry.slug), q2.map((q) => q.entry.slug));
    const allowed = new Set(Engine.BOSSES[bossId].deckPool);
    assert.ok(q1.every((q) => allowed.has(q.entry.deck)));
  }

  // Deterministic turn math
  const tA = Engine.resolveBossTurn({ bossId: 'barraiser', seed: 'S1', roundIndex: 0, playerCorrect: true, playerMs: 800, timedOut: false });
  const tB = Engine.resolveBossTurn({ bossId: 'barraiser', seed: 'S1', roundIndex: 0, playerCorrect: true, playerMs: 800, timedOut: false });
  assert.deepEqual(tA, tB);
  assert.ok(tA.bossDmg >= 22 && tA.playerDmg === 0);

  // Slow player right when boss is right -> clash
  let foundClash = false;
  let foundCrit = false;
  let foundTimeout = false;
  for (let i = 0; i < 40; i++) {
    const slow = Engine.resolveBossTurn({ bossId: 'staff', seed: 'MIX', roundIndex: i, playerCorrect: true, playerMs: 9000 });
    if (slow.outcome === 'clash') {
      assert.equal(slow.bossDmg, 14);
      assert.equal(slow.playerDmg, 8);
      foundClash = true;
    }
    if (slow.outcome === 'crit') {
      assert.equal(slow.bossDmg, 30);
      assert.equal(slow.playerDmg, 0);
      assert.ok(slow.tauntEn && slow.tauntZh);
      foundCrit = true;
    }
    const tout = Engine.resolveBossTurn({ bossId: 'barraiser', seed: 'MIX', roundIndex: i, playerCorrect: false, playerMs: 6000, timedOut: true });
    if (tout.outcome === 'timeout') {
      assert.equal(tout.playerDmg, 32);
      assert.ok(tout.tauntEn && tout.tauntZh);
      foundTimeout = true;
    }
  }
  assert.ok(foundClash && foundCrit && foundTimeout);
});

test('Sudden Death escalates shot clock and playback speed across survival tiers', () => {
  const t1 = Engine.suddenDeathConfig(0);
  const t2 = Engine.suddenDeathConfig(7);
  const t3 = Engine.suddenDeathConfig(14);
  const t4 = Engine.suddenDeathConfig(22);

  assert.ok(t1.timerSec > t2.timerSec && t2.timerSec > t3.timerSec && t3.timerSec > t4.timerSec);
  assert.ok(t1.playbackRate < t2.playbackRate && t2.playbackRate < t3.playbackRate && t3.playbackRate < t4.playbackRate);
  assert.equal(Engine.suddenDeathRank(2).grade, 'D');
  assert.equal(Engine.suddenDeathRank(10).grade, 'A');
  assert.equal(Engine.suddenDeathRank(26).grade, 'S+');
});

test('60s Blitz awards Fever multipliers and +2s / -3s time deltas', () => {
  const h1 = Engine.scoreBlitzAnswer(true, 0);
  assert.equal(h1.multiplier, 1);
  assert.equal(h1.points, 100);
  assert.equal(h1.timeDeltaSec, 0);

  const h3 = Engine.scoreBlitzAnswer(true, 2);
  assert.equal(h3.streak, 3);
  assert.equal(h3.multiplier, 2);
  assert.equal(h3.points, 200);
  assert.equal(h3.timeDeltaSec, 2);

  const h10 = Engine.scoreBlitzAnswer(true, 9);
  assert.equal(h10.multiplier, 4);
  assert.equal(h10.points, 400);

  const miss = Engine.scoreBlitzAnswer(false, 8);
  assert.deepEqual(miss, { points: 0, streak: 0, multiplier: 1, timeDeltaSec: -3 });
});

test('Holy Wars evaluates Purist vs Rebel alignment and picks a spicy hill to die on', () => {
  const warWords = DECK.filter((e) => e.deck === 'wars').slice(0, 10);
  const purist = Engine.evaluateWarAlignment(warWords.map((e) => ({ entry: e, pickedReal: true })));
  assert.equal(purist.creatorPct, 100);
  assert.equal(purist.archetype.id, 'purist');

  const rebel = Engine.evaluateWarAlignment(warWords.map((e, i) => ({ entry: e, pickedReal: i < 2 })));
  assert.equal(rebel.creatorPct, 20);
  assert.equal(rebel.rebelPct, 80);
  assert.equal(rebel.archetype.id, 'menace');
  assert.equal(rebel.hillWord, warWords[2].word);
});

test('Ghost Duel URL round-trips legacy params and live per-question rmarks/rtms cleanly', () => {
  const url = Engine.buildDuelUrl('https://pronounce.renlab.ai/duel', {
    mode: 'boss',
    boss: 'barraiser',
    deck: 'papers',
    seed: 'X7K2M9',
    rival: '安子岩',
    rhits: 9,
    rpts: 1420,
    rmarks: [true, true, false, true, true],
    rtms: [1820, 2490, 4100, 1510, 2200],
    lang: 'zh',
  });
  const parsed = Engine.parseDuelParams(url.split('?')[1]);
  assert.deepEqual(parsed, {
    mode: 'boss',
    boss: 'barraiser',
    custom: null,
    deck: 'papers',
    seed: 'X7K2M9',
    rival: '安子岩',
    rhits: 9,
    rpts: 1420,
    rmarks: [true, true, false, true, true],
    rtms: [1800, 2500, 4100, 1500, 2200],
    lang: 'zh',
  });

  // Legacy classic params without mode/rmarks remain 100% compatible
  const legacy = Engine.parseDuelParams('deck=ai&seed=SEED12&rival=Alex&rhits=8&rpts=1100&lang=en');
  assert.equal(legacy.mode, null);
  assert.equal(legacy.deck, 'ai');
  assert.equal(legacy.rival, 'Alex');
  assert.equal(legacy.rmarks, null);

  // Ghost turn comparison
  assert.equal(Engine.compareGhostTurn(true, 1800, true, 2400).winner, 'player');
  assert.equal(Engine.compareGhostTurn(true, 3200, true, 2000).winner, 'ghost');
  assert.equal(Engine.compareGhostTurn(true, 3000, false, 1500).winner, 'player');
  assert.equal(Engine.compareGhostTurn(false, 1000, true, 4000).winner, 'ghost');

  // Rejects invalid values cleanly
  const bad = Engine.parseDuelParams('mode=hack&boss=nope&custom=bad&deck=hacked&seed=x&rhits=9999&rmarks=abc&rtms=bad&lang=fr');
  assert.deepEqual(bad, {
    mode: null, boss: null, custom: null, deck: null, seed: null, rival: null,
    rhits: null, rpts: null, rmarks: null, rtms: null, lang: null,
  });
});

test('Custom Team Roast deck encoder/decoder round-trips cleanly and builds exact rounds', () => {
  const slugs = ['garak', 'kubectl', 'nginx', 'dijkstra', 'parquet'];
  const encoded = Engine.encodeCustomDeck(DECK, 'Infra Team Quiz', slugs);
  const decoded = Engine.decodeCustomDeck(DECK, encoded);
  assert.deepEqual(decoded, { title: 'Infra Team Quiz', slugs });

  const url = Engine.buildDuelUrl('https://pronounce.renlab.ai/duel', { custom: encoded, seed: 'TEAM01', lang: 'en' });
  const parsed = Engine.parseDuelParams(url.split('?')[1]);
  assert.equal(parsed.custom, encoded);

  const round = Engine.buildCustomRound(DECK, decoded.slugs, 'TEAM01');
  assert.equal(round.length, 5);
  assert.deepEqual(round.map((q) => q.entry.slug), slugs);
  assert.equal(Engine.decodeCustomDeck(DECK, 'too-few|1,2'), null);
});

test('scoreAnswer, rankForHits, and evaluateSpoken work on both classic and new 2026 words', () => {
  const fastFirst = Engine.scoreAnswer(true, 1500, 0);
  assert.equal(fastFirst.points, 150);
  assert.equal(Engine.rankForHits(10, 10).grade, 'S');
  assert.equal(Engine.rankForHits(2, 10).grade, 'D');

  const bySlug = (slug) => DECK.find((e) => e.slug === slug);
  assert.equal(Engine.evaluateSpoken(['archive'], bySlug('arxiv')).correct, true);
  assert.equal(Engine.evaluateSpoken(['ar ksiv'], bySlug('arxiv')).correct, false);
  assert.equal(Engine.evaluateSpoken(['clawed'], bySlug('claude')).correct, true);
  assert.equal(Engine.evaluateSpoken(['cloud'], bySlug('claude')).correct, false);
  assert.equal(Engine.evaluateSpoken(['oiler'], bySlug('euler')).correct, true);
  assert.equal(Engine.evaluateSpoken(['you ler'], bySlug('euler')).correct, false);
  assert.equal(Engine.evaluateSpoken(['traffic'], bySlug('traefik')).correct, true);
  assert.equal(Engine.evaluateSpoken(['tray feek'], bySlug('traefik')).correct, false);
  assert.equal(Engine.evaluateSpoken(['gair ack'], bySlug('garak')).correct, true);
  assert.equal(Engine.evaluateSpoken(['guh rack'], bySlug('garak')).correct, false);
});

test('buildShareText produces mode-specific bilingual provocation text across all 5 modes', () => {
  const url = 'https://pronounce.renlab.ai/duel?seed=TEST12';
  const bossEn = Engine.buildShareText({ mode: 'boss', bossId: 'barraiser', bossWon: true, playerHp: 62, marks: [true, true, true], lang: 'en', duelUrl: url });
  assert.match(bossEn, /BOSS KO'D with 62 HP/);

  const sudZh = Engine.buildShareText({ mode: 'sudden', survived: 14, killedBy: 'garak', lang: 'zh', duelUrl: url });
  assert.match(sudZh, /连续存活 14 词.*死于「garak」/);

  const blitzEn = Engine.buildShareText({ mode: 'blitz', marks: [true, true, true, true], points: 1600, maxCombo: 6, lang: 'en', duelUrl: url });
  assert.match(blitzEn, /Cleared 4 traps in 60s.*1600 pts/);

  const warsZh = Engine.buildShareText({
    mode: 'wars',
    alignment: { creatorPct: 40, rebelPct: 60, archetype: { emoji: '🏴‍☠️', en: 'Chaos Rebel', zh: '开源江湖反骨仔' }, hillWord: 'kubectl', hillZh: 'kube-cuddle' },
    lang: 'zh',
    duelUrl: url,
  });
  assert.match(warsZh, /开源江湖反骨仔[\s\S]*kubectl/);
});
