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

test('curated duel deck has 60 unique entries (20 daily / 20 ai / 20 dev) and 120 valid MP3 files', () => {
  assert.equal(DECK.length, 60);
  const counts = { daily: 0, ai: 0, dev: 0 };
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

    for (const rel of [e.realAudio, e.trapAudio]) {
      const full = path.join(DUEL_DIR, rel);
      assert.ok(fs.existsSync(full), `missing audio file: ${rel}`);
      const size = fs.statSync(full).size;
      assert.ok(size > 500, `audio clip too small (${size}B): ${rel}`);
    }
  }

  assert.deepEqual(counts, { daily: 20, ai: 20, dev: 20 });
});

test('buildRound is deterministic for identical deck + seed and balanced for today/mix', () => {
  const r1 = Engine.buildRound(DECK, 'today', '2026-12-21', 10);
  const r2 = Engine.buildRound(DECK, 'today', '2026-12-21', 10);
  const r3 = Engine.buildRound(DECK, 'today', '2026-12-22', 10);

  assert.equal(r1.length, 10);
  assert.deepEqual(
    r1.map((q) => [q.entry.slug, q.realSlot, q.audioA, q.audioB]),
    r2.map((q) => [q.entry.slug, q.realSlot, q.audioA, q.audioB]),
  );
  assert.notDeepEqual(
    r1.map((q) => q.entry.slug),
    r3.map((q) => q.entry.slug),
  );

  // Balanced 4 ai + 3 daily + 3 dev
  const byDeck = r1.reduce((acc, q) => {
    acc[q.entry.deck] = (acc[q.entry.deck] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(byDeck, { ai: 4, daily: 3, dev: 3 });

  // Specific deck stays strictly inside that deck
  for (const id of ['daily', 'ai', 'dev']) {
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
});

test('scoreAnswer awards base + speed + capped streak bonus and resets on miss', () => {
  const fastFirst = Engine.scoreAnswer(true, 1500, 0);
  assert.equal(fastFirst.streak, 1);
  assert.equal(fastFirst.speedBonus, 50);
  assert.equal(fastFirst.streakBonus, 0);
  assert.equal(fastFirst.points, 150);

  const slowHighStreak = Engine.scoreAnswer(true, 9000, 6);
  assert.equal(slowHighStreak.streak, 7);
  assert.equal(slowHighStreak.speedBonus, 0);
  assert.equal(slowHighStreak.streakBonus, 80);
  assert.equal(slowHighStreak.points, 180);

  const miss = Engine.scoreAnswer(false, 1000, 5);
  assert.deepEqual(miss, { points: 0, streak: 0, speedBonus: 0, streakBonus: 0 });
});

test('rankForHits maps ratios cleanly across S/A/B/C/D', () => {
  assert.equal(Engine.rankForHits(10, 10).grade, 'S');
  assert.equal(Engine.rankForHits(8, 10).grade, 'A');
  assert.equal(Engine.rankForHits(6, 10).grade, 'B');
  assert.equal(Engine.rankForHits(4, 10).grade, 'C');
  assert.equal(Engine.rankForHits(2, 10).grade, 'D');
});

test('evaluateSpoken accepts exact/phonetic pronunciations and rejects minimal-pair traps', () => {
  const bySlug = (slug) => DECK.find((e) => e.slug === slug);

  assert.equal(Engine.evaluateSpoken(['archive'], bySlug('arxiv')).correct, true);
  assert.equal(Engine.evaluateSpoken(['ar ksiv'], bySlug('arxiv')).correct, false);

  assert.equal(Engine.evaluateSpoken(['clawed'], bySlug('claude')).correct, true);
  assert.equal(Engine.evaluateSpoken(['cloud'], bySlug('claude')).correct, false);

  assert.equal(Engine.evaluateSpoken(['sweet'], bySlug('suite')).correct, true);
  assert.equal(Engine.evaluateSpoken(['suit'], bySlug('suite')).correct, false);

  assert.equal(Engine.evaluateSpoken(['gage'], bySlug('gauge')).correct, true);
  assert.equal(Engine.evaluateSpoken(['gouge'], bySlug('gauge')).correct, false);

  assert.equal(Engine.evaluateSpoken(['engine X'], bySlug('nginx')).correct, true);
  assert.equal(Engine.evaluateSpoken(['en jinks'], bySlug('nginx')).correct, false);

  assert.equal(Engine.evaluateSpoken(['kernel'], bySlug('colonel')).correct, true);
  assert.equal(Engine.evaluateSpoken(['co lo nel'], bySlug('colonel')).correct, false);
});

test('1v1 duel URL round-trips cleanly and rejects invalid params', () => {
  const url = Engine.buildDuelUrl('https://pronounce.renlab.ai/duel', {
    deck: 'ai',
    seed: 'X7K2M9',
    rival: '安子岩',
    rhits: 9,
    rpts: 1420,
    lang: 'zh',
  });
  const parsed = Engine.parseDuelParams(url.split('?')[1]);
  assert.deepEqual(parsed, {
    deck: 'ai',
    seed: 'X7K2M9',
    rival: '安子岩',
    rhits: 9,
    rpts: 1420,
    lang: 'zh',
  });

  const bad = Engine.parseDuelParams('deck=hacked&seed=x&rhits=999&lang=fr');
  assert.deepEqual(bad, { deck: null, seed: null, rival: null, rhits: null, rpts: null, lang: null });
});

test('buildShareText produces bilingual spoiler-free grid + duel URL', () => {
  const marks = [true, true, false, true, true, true, false, true, true, true];
  const duelUrl = 'https://pronounce.renlab.ai/duel?deck=today&seed=2026-12-21';

  const en = Engine.buildShareText({ marks, points: 1120, maxCombo: 3, deck: 'today', seed: '2026-12-21', lang: 'en', duelUrl });
  assert.match(en, /🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩/);
  assert.match(en, /8\/10 \(1120 pts\)/);
  assert.match(en, /3x streak/);
  assert.ok(en.includes(duelUrl));

  const zh = Engine.buildShareText({ marks, points: 1120, maxCombo: 3, deck: 'today', seed: '2026-12-21', lang: 'zh', duelUrl });
  assert.match(zh, /🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩/);
  assert.match(zh, /8\/10（1120分）/);
  assert.match(zh, /最高 3 连击/);
  assert.ok(zh.includes(duelUrl));
});
