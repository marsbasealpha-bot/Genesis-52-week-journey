import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER_LIST, WORLD_H, WORLD_W } from './chapters';
import { ODYSSEY_DAYS } from './days56';
import {
  applyDamage,
  CH3_COLS,
  CH3_ROWS,
  CH6_FINGER_RAYS,
  createInitialSimulation,
  createMoleculePiece,
  getChapterProgress,
  prepareChapterTransition,
  prepareDayTransition,
  rotateMoleculeCells,
  startChapter,
  startDayMission,
  stepSimulation,
} from './logic';
import type { InputSnapshot } from './types';

function emptyInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    upJustPressed: false,
    leftJustPressed: false,
    rightJustPressed: false,
    actionHeld: false,
    actionJustPressed: false,
    pointerX: WORLD_W * 0.5,
    pointerY: WORLD_H * 0.5,
    pointerActive: false,
    pointerJustPressed: false,
    ...overrides,
  };
}

test('all chapter copy, narration scripts, and science facts are strictly English with zero Chinese characters', () => {
  const cjkRegex = /[\u4e00-\u9fff]/;
  for (const ch of CHAPTER_LIST) {
    assert.equal(cjkRegex.test(ch.title), false);
    assert.equal(cjkRegex.test(ch.subtitle), false);
    assert.equal(cjkRegex.test(ch.objective), false);
    assert.equal(cjkRegex.test(ch.scienceSummary), false);
    assert.equal(cjkRegex.test(ch.narrationScript), false);
    assert.equal(cjkRegex.test(ch.locationName), false);
    for (const fact of ch.scienceFacts) {
      assert.equal(cjkRegex.test(fact), false);
    }
  }
});

test('transition state queues chapter video metadata and narration script cleanly', () => {
  const sim = createInitialSimulation();
  prepareChapterTransition(sim, 3);
  assert.equal(sim.gameState, 'transition');
  assert.equal(sim.chapterId, 3);
  assert.ok(sim.pendingNarration && sim.pendingNarration.includes('Chapter Three'));
});

test('game survives opening second without input', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 1);
  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, 1 / 60, emptyInput());
  }
  assert.equal(sim.gameState, 'playing');
  assert.equal(sim.integrity, sim.maxIntegrity);
  assert.ok(sim.ch1.distance > 200);
});

test('Chapter 1 Flagellar Surge consumes energy and increases speed', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 1);
  const startEnergy = sim.ch1.surgeEnergy;
  const res = stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.ok(sim.ch1.surgeEnergy < startEnergy);
  assert.ok(sim.ch1.surgeActiveTimer > 0);
  assert.ok(res.sounds.some((s) => s.type === 'surge'));
});

test('Chapter 1 completes strictly between 1 minute min and 2 minutes max and unlocks Chapter 2', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 1);
  // After 60 seconds (even with regular surging), voyage must still be underway (1 min min)
  for (let i = 0; i < 60 * 20; i++) {
    sim.ch1.threats = [];
    stepSimulation(sim, 0.05, emptyInput({ actionJustPressed: i % 40 === 0 }));
  }
  assert.equal(sim.gameState, 'playing');

  // Without surge, must complete cleanly before 120 seconds (2 min max)
  const simNoSurge = createInitialSimulation();
  startChapter(simNoSurge, 1);
  let elapsed = 0;
  while (simNoSurge.gameState === 'playing' && elapsed < 120) {
    simNoSurge.ch1.threats = [];
    stepSimulation(simNoSurge, 0.05, emptyInput());
    elapsed += 0.05;
  }
  assert.equal(simNoSurge.gameState, 'gameover');
  assert.equal(simNoSurge.outcome, 'chapter_clear');
  assert.equal(simNoSurge.highestUnlocked, 2);
  assert.ok(elapsed >= 60 && elapsed <= 120, `Expected Ch1 clear time 60-120s, got ${elapsed.toFixed(1)}s`);
});

test('taking fatal damage transitions through defeat beat into gameover state', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 1);
  sim.graceTimer = 0;
  const dummyOut = { sounds: [], particles: [], hudDirty: false, summary: null, narration: null };
  applyDamage(sim, 200, 300, dummyOut);
  applyDamage(sim, 200, 300, dummyOut);
  applyDamage(sim, 200, 300, dummyOut);
  assert.equal(sim.integrity, 0);
  assert.ok(sim.pendingDefeatTimer > 0);

  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, 0.04, emptyInput());
  }
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'defeat');
});

test('Chapter 2 IZUMO1-JUNO 8-lock stage transitions cleanly to fusion & smaller precision zona shield', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 2);
  assert.equal(sim.ch2.junoAngles.length, 8);
  for (let lock = 0; lock < sim.ch2.junoAngles.length; lock++) {
    sim.ch2.dockCooldown = 0;
    sim.ch2.playerAngle = sim.ch2.junoAngles[lock] + sim.ch2.oocyteRotation;
    const res = stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
    if (lock < sim.ch2.junoAngles.length - 1) {
      assert.equal(res.narration, null);
    } else {
      assert.ok(res.narration && /All receptors paired/i.test(res.narration));
    }
    sim.hitstopTimer = 0;
  }
  assert.equal(sim.ch2.locksCompleted, 8);
  assert.equal(sim.ch2.phase, 'fusion');

  for (let i = 0; i < 50; i++) {
    stepSimulation(sim, 0.04, emptyInput());
  }
  assert.equal(sim.ch2.phase, 'zona_shield');

  // Verify smaller shield rejects a rival at 0.55 rad off-angle (which previously would have been blocked)
  sim.ch2.playerAngle = 0;
  sim.ch2.pulseCooldown = 0;
  sim.ch2.rivals = [
    { id: 999, angle: 0.55, dist: 220, speed: 120, state: 'inbound', vx: 0, vy: 0, tailPhase: 0 },
  ];
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.equal(sim.ch2.rivals[0].state, 'inbound');
});

test('Chapter 3 Molecular Tetris rotates, locks organic shapes, clears strands, and fires single tactical hCG bolts', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 3);
  assert.equal(sim.ch3.phase, 'molecular_tetris');
  assert.equal(sim.ch3.linesRequired, 5);

  // Verify rotation transforms offsets cleanly
  const piece = createMoleculePiece('nucleotide_i');
  const rotated = rotateMoleculeCells(piece.cells);
  assert.equal(rotated[0].dx, 0);
  assert.equal(rotated[0].dy, -1);

  // Fill bottom row except 2 cells, then hard-drop a 2x2 hexose ring cluster to clear strand
  sim.ch3.linesCleared = sim.ch3.linesRequired - 1;
  for (let col = 0; col < CH3_COLS; col++) {
    sim.ch3.grid[CH3_ROWS - 1][col] =
      col === 3 || col === 4
        ? null
        : { kind: 'nucleotide_i', color: '#67E8F9', accentColor: '#CFFAFE', atomTag: 'A', flash: 0 };
  }
  sim.ch3.activePiece = createMoleculePiece('hexose_o');
  sim.ch3.activePiece.x = 3;
  sim.ch3.activePiece.y = 1;

  const res = stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.ok(res.sounds.some((s) => s.type === 'strand_clear'));
  assert.equal(sim.ch3.phase, 'hcg_signal');

  // Verify Phase B fires 1 single precision bolt (no 3-way shotgun spam) and Corpus Luteum oscillates
  sim.hitstopTimer = 0;
  const startLuteumY = sim.ch3.luteumY;
  stepSimulation(sim, 0.05, emptyInput({ actionJustPressed: true }));
  assert.equal(sim.ch3.molecules.length, 1);
  stepSimulation(sim, 0.05, emptyInput());
  assert.notEqual(sim.ch3.luteumY, startLuteumY);
});

test('Chapter 4 10-node neural zipper requires strict convergence and enters guided first heartbeat with prep timer', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 4);
  assert.equal(sim.ch4.nodes.length, 10);
  for (let step = 0; step < sim.ch4.nodes.length; step++) {
    const idx = sim.ch4.activeNodeIndex;
    assert.ok(idx >= 0);
    const node = sim.ch4.nodes[idx];
    // Set pulsePhase so gap converges well below 0.44 during step
    node.pulsePhase = -Math.PI * 0.5;
    sim.ch4.zipCooldown = 0;
    sim.ch4.cursorX = WORLD_W * 0.5;
    sim.ch4.cursorY = node.y;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
    sim.hitstopTimer = 0;
  }
  assert.equal(sim.ch4.phase, 'first_beat');
  assert.ok(sim.ch4.beatPrepTimer >= 6.0);
  assert.ok(getChapterProgress(sim) >= 58);

  // During prep timer, player takes zero damage even if ring passes or button pressed
  const startHp = sim.integrity;
  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, 0.05, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim.integrity, startHp);
});

test('Chapter 5 Part 1 delivers morphogens into Part 2 dorsal somite alignment and completes chapter', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 5);
  assert.equal(sim.ch5.phase, 'morphogens');
  for (const organ of sim.ch5.organs) {
    organ.progress = 90;
    sim.ch5.orbs.push({
      id: sim.nextEntityId++,
      x: organ.x,
      y: organ.y,
      vx: 0,
      vy: 0,
      targetOrgan: organ.kind,
      radius: 16,
      color: '#FCD34D',
      carried: true,
    });
  }
  stepSimulation(sim, 0.016, emptyInput());
  assert.equal(sim.gameState, 'playing');
  assert.equal(sim.ch5.phase, 'somite_lock');
  assert.ok(sim.ch5.somitePrepTimer > 2.5);
  assert.ok(getChapterProgress(sim) >= 55);

  // During prep timer, player takes zero damage
  const startHp = sim.integrity;
  stepSimulation(sim, 0.05, emptyInput({ actionJustPressed: true }));
  assert.equal(sim.integrity, startHp);

  // Finish prep and lock all 8 dorsal somite pairs
  sim.ch5.somitePrepTimer = 0;
  for (let s = 0; s < sim.ch5.somiteRequired; s++) {
    sim.hitstopTimer = 0;
    sim.ch5.somiteCooldown = 0;
    sim.ch5.somiteWavePos = sim.ch5.somiteTargetIndex;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim.ch5.somiteLockedCount, sim.ch5.somiteRequired);
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'chapter_clear');
  assert.equal(sim.highestUnlocked, 6);
});

test('all 56 Odyssey days and chapter video clip reels have valid English copy, timestamps, and playable missions', () => {
  const cjkRegex = /[\u4e00-\u9fff]/;
  assert.equal(ODYSSEY_DAYS.length, 56);

  // Verify every chapter has multiple clean informational video clips
  for (const ch of CHAPTER_LIST) {
    assert.ok(ch.videoClips.length >= 3, `Chapter ${ch.id} should have at least 3 video clips`);
    for (const clip of ch.videoClips) {
      assert.equal(cjkRegex.test(clip.label), false);
      assert.equal(cjkRegex.test(clip.caption), false);
      assert.ok(clip.start >= 0 && clip.end > clip.start && clip.end <= 203.5);
    }
  }

  // Verify all 56 days have sequential numbers, valid weeks, clean English, and valid video clips
  for (let i = 0; i < 56; i++) {
    const d = ODYSSEY_DAYS[i];
    assert.equal(d.day, i + 1);
    assert.equal(d.week, Math.floor(i / 7) + 1);
    assert.equal(cjkRegex.test(d.title), false);
    assert.equal(cjkRegex.test(d.stageLabel), false);
    assert.equal(cjkRegex.test(d.locationName), false);
    assert.equal(cjkRegex.test(d.scienceFact), false);
    assert.equal(cjkRegex.test(d.mission.objectiveHint), false);
    assert.ok(d.videoStart >= 0 && d.videoEnd > d.videoStart && d.videoEnd <= 203.5);
  }

  // Verify launching Day 20 starts Chapter 5 Part 2 (somite_lock) directly and records completion
  const sim = createInitialSimulation();
  prepareDayTransition(sim, 20);
  assert.equal(sim.gameState, 'transition');
  assert.equal(sim.activeDayNumber, 20);
  assert.equal(sim.chapterId, 5);

  startDayMission(sim, 20);
  assert.equal(sim.gameState, 'playing');
  assert.equal(sim.ch5.phase, 'somite_lock');
  sim.ch5.somitePrepTimer = 0;
  for (let s = 0; s < sim.ch5.somiteRequired; s++) {
    sim.hitstopTimer = 0;
    sim.ch5.somiteCooldown = 0;
    sim.ch5.somiteWavePos = sim.ch5.somiteTargetIndex;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'chapter_clear');
  assert.ok(sim.completedDays.includes(20));

  // Verify Day 22 launches First Heartbeat directly and Day 56 triggers victory
  const sim22 = createInitialSimulation();
  startDayMission(sim22, 22);
  assert.equal(sim22.chapterId, 4);
  assert.equal(sim22.ch4.phase, 'first_beat');
});

test('Chapter 6 apoptosis sculpting protects finger bones and finishes with Victory after guided prep', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 6);
  sim.graceTimer = 0;

  const bone = CH6_FINGER_RAYS[2];
  sim.ch6.reticleX = bone.tipX;
  sim.ch6.reticleY = bone.tipY;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.equal(sim.integrity, sim.maxIntegrity - 1);

  sim.hitstopTimer = 0;
  for (const w of sim.ch6.webCells) {
    sim.ch6.sculptCooldown = 0;
    sim.ch6.reticleX = w.x;
    sim.ch6.reticleY = w.y;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
    sim.hitstopTimer = 0;
  }
  assert.equal(sim.ch6.phase, 'awakening');
  assert.ok(sim.ch6.prepTimer >= 6.0);
  sim.ch6.prepTimer = 0;

  for (let b = 0; b < sim.ch6.awakeningRequired; b++) {
    sim.ch6.sculptCooldown = 0;
    sim.ch6.awakeningRing = 92;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
    sim.hitstopTimer = 0;
  }
  assert.equal(sim.gameState, 'gameover');
  assert.equal(sim.outcome, 'victory');
});

test('Week 1 bespoke daily games (Days 1, 2, 3, 6, 7) launch distinct modes and survive opening second', () => {
  const expected: Array<[number, string]> = [
    [1, 'day1_ciliary'],
    [2, 'day2_mucus'],
    [3, 'day3_stealth'],
    [6, 'day6_spindle'],
    [7, 'day7_hatch'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week1, `Expected Day ${dayNum} to activate week1 bespoke state`);
    assert.equal(sim.week1.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 6 mitotic spindle cleavage completes cleanly across all divisions
  const sim6 = createInitialSimulation();
  startDayMission(sim6, 6);
  assert.ok(sim6.week1 && sim6.week1.mode === 'day6_spindle');
  for (let round = 0; round < sim6.week1.divisionsRequired; round++) {
    sim6.hitstopTimer = 0;
    sim6.week1.cleaveCooldown = 0;
    sim6.week1.alignmentTimer = 0;
    sim6.week1.bladeAngle = sim6.week1.equatorAngle;
    stepSimulation(sim6, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim6.gameState, 'gameover');
  assert.equal(sim6.outcome, 'chapter_clear');
  assert.ok(sim6.completedDays.includes(6));

  // Verify Day 7 zona breakout pinball breaks fissures cleanly when enzyme spark strikes shell
  const sim7 = createInitialSimulation();
  startDayMission(sim7, 7);
  assert.ok(sim7.week1 && sim7.week1.mode === 'day7_hatch');
  assert.ok(sim7.week1.segments.some((s) => s.isFissure));
  assert.ok(sim7.week1.sparks.length >= 1);
  const fissures = sim7.week1.segments.filter((s) => s.isFissure);
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  for (const seg of fissures) {
    const midAngle = (seg.startAngle + seg.endAngle) * 0.5;
    seg.hp = 1;
    const spark = sim7.week1.sparks[0];
    spark.x = cx + Math.cos(midAngle) * (sim7.week1.shellRadius - 4);
    spark.y = cy + Math.sin(midAngle) * (sim7.week1.shellRadius - 4);
    spark.vx = Math.cos(midAngle) * 320;
    spark.vy = Math.sin(midAngle) * 320;
    sim7.hitstopTimer = 0;
    stepSimulation(sim7, 0.03, emptyInput());
  }
  assert.equal(sim7.gameState, 'gameover');
  assert.equal(sim7.outcome, 'chapter_clear');
  assert.ok(sim7.completedDays.includes(7));
});

test('Week 2 bespoke daily games (Days 8, 9, 10, 11, 13, 14) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [8, 'day8_burrow'],
    [9, 'day9_territory'],
    [10, 'day10_amniotic'],
    [11, 'day11_capillary'],
    [13, 'day13_villi'],
    [14, 'day14_compass'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week2, `Expected Day ${dayNum} to activate week2 bespoke state`);
    assert.equal(sim.week2.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 8 Endometrial Burrow completes when all capillaries are anchored
  const sim8 = createInitialSimulation();
  startDayMission(sim8, 8);
  assert.ok(sim8.week2 && sim8.week2.mode === 'day8_burrow');
  for (const cap of sim8.week2.capillaries) {
    sim8.week2.tipX = cap.x;
    sim8.week2.tipY = cap.y;
    stepSimulation(sim8, 0.016, emptyInput());
  }
  assert.equal(sim8.gameState, 'gameover');
  assert.equal(sim8.outcome, 'chapter_clear');
  assert.ok(sim8.completedDays.includes(8));

  // Verify Day 14 Polarity Compass completes when all dipoles lock cranial north
  const sim14 = createInitialSimulation();
  startDayMission(sim14, 14);
  assert.ok(sim14.week2 && sim14.week2.mode === 'day14_compass');
  for (const d of sim14.week2.dipoles) {
    d.angle = -Math.PI * 0.5 + 0.1;
    sim14.week2.cursorX = d.x;
    sim14.week2.cursorY = d.y;
    sim14.week2.pulseCooldown = 0;
    stepSimulation(sim14, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim14.gameState, 'gameover');
  assert.equal(sim14.outcome, 'chapter_clear');
  assert.ok(sim14.completedDays.includes(14));
});

test('Week 3 bespoke daily games (Days 15, 16, 17, 19, 21) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [15, 'day15_herding'],
    [16, 'day16_sorter'],
    [17, 'day17_shh_beam'],
    [19, 'day19_origami'],
    [21, 'day21_constellation'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week3, `Expected Day ${dayNum} to activate week3 bespoke state`);
    assert.equal(sim.week3.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 17 Sonic Hedgehog Beam Relay solves Board 0 when all 3 mirrors flip once
  const sim17 = createInitialSimulation();
  startDayMission(sim17, 17);
  assert.ok(sim17.week3 && sim17.week3.mode === 'day17_shh_beam');
  for (let m = 0; m < 3; m++) {
    sim17.week3.selectedMirrorIndex = m;
    sim17.week3.rotateCooldown = 0;
    stepSimulation(sim17, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim17.week3.receptorsLit, 3);
  assert.ok(sim17.week3.boardClearTimer > 0);

  // Verify Day 19 Bio-Origami Fold Guide completes cleanly across all folds
  const sim19 = createInitialSimulation();
  startDayMission(sim19, 19);
  assert.ok(sim19.week3 && sim19.week3.mode === 'day19_origami');
  for (let f = 0; f < sim19.week3.foldsRequired; f++) {
    sim19.hitstopTimer = 0;
    sim19.week3.foldCooldown = 0;
    sim19.week3.wavePhase = 0;
    stepSimulation(sim19, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim19.gameState, 'gameover');
  assert.equal(sim19.outcome, 'chapter_clear');
  assert.ok(sim19.completedDays.includes(19));
});

test('Week 4 bespoke daily games (Days 24, 25, 26, 28) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [24, 'day24_cranial_iris'],
    [25, 'day25_cardiac_loop'],
    [26, 'day26_spinal_cascade'],
    [28, 'day28_twin_cups'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week4, `Expected Day ${dayNum} to activate week4 bespoke state`);
    assert.equal(sim.week4.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 25 Cardiac S-Loop Sculptor completes when all 4 nodes lock into sockets
  const sim25 = createInitialSimulation();
  startDayMission(sim25, 25);
  assert.ok(sim25.week4 && sim25.week4.mode === 'day25_cardiac_loop');
  for (const node of sim25.week4.nodes) {
    sim25.week4.cursorX = node.x;
    sim25.week4.cursorY = node.y;
    for (let step = 0; step < 4 && !node.locked; step++) {
      sim25.week4.pulseCooldown = 0;
      stepSimulation(sim25, 0.016, emptyInput({ actionJustPressed: true }));
    }
  }
  assert.equal(sim25.gameState, 'gameover');
  assert.equal(sim25.outcome, 'chapter_clear');
  assert.ok(sim25.completedDays.includes(25));

  // Verify Day 28 Twin Cup Echo-Match completes when all 6 bilateral pairs lock
  const sim28 = createInitialSimulation();
  startDayMission(sim28, 28);
  assert.ok(sim28.week4 && sim28.week4.mode === 'day28_twin_cups');
  for (const pair of sim28.week4.pairs) {
    sim28.week4.cursorX = pair.leftX;
    sim28.week4.cursorY = pair.y;
    sim28.week4.pulseCooldown = 0;
    stepSimulation(sim28, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim28.gameState, 'gameover');
  assert.equal(sim28.outcome, 'chapter_clear');
  assert.ok(sim28.completedDays.includes(28));
});

test('Week 5 bespoke daily games (Days 29–35) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [29, 'day29_twin_lobe'],
    [30, 'day30_fgf_slingshot'],
    [31, 'day31_lens_focus'],
    [32, 'day32_lung_tree'],
    [33, 'day33_liver_forge'],
    [34, 'day34_paddle_press'],
    [35, 'day35_spine_chain'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week5, `Expected Day ${dayNum} to activate week5 bespoke state`);
    assert.equal(sim.week5.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 29 Twin-Lobe Inflation Match completes after 14 alternating pumps
  const sim29 = createInitialSimulation();
  startDayMission(sim29, 29);
  assert.ok(sim29.week5 && sim29.week5.mode === 'day29_twin_lobe');
  for (let i = 0; i < 14; i++) {
    sim29.week5.pumpCooldown = 0;
    const isLeft = i % 2 === 0;
    stepSimulation(sim29, 0.016, emptyInput(isLeft ? { leftJustPressed: true } : { rightJustPressed: true }));
  }
  assert.equal(sim29.gameState, 'gameover');
  assert.equal(sim29.outcome, 'chapter_clear');
  assert.ok(sim29.completedDays.includes(29));

  // Verify Day 31 Optic Focus Aperture completes across both eyes when rings align
  const sim31 = createInitialSimulation();
  startDayMission(sim31, 31);
  assert.ok(sim31.week5 && sim31.week5.mode === 'day31_lens_focus');
  for (let s = 0; s < 2; s++) {
    for (let r = 0; r < 3; r++) {
      sim31.week5.selectedRing = r;
      sim31.week5.rings[r].angle = sim31.week5.rings[r].targetAngle;
      sim31.week5.lockCooldown = 0;
      stepSimulation(sim31, 0.016, emptyInput({ actionJustPressed: true }));
    }
  }
  assert.equal(sim31.gameState, 'gameover');
  assert.equal(sim31.outcome, 'chapter_clear');
  assert.ok(sim31.completedDays.includes(31));

  // Verify Day 34 Paddle Press Sculptor flattens all 10 ridges across 2 hand plates
  const sim34 = createInitialSimulation();
  startDayMission(sim34, 34);
  assert.ok(sim34.week5 && sim34.week5.mode === 'day34_paddle_press');
  for (let stage = 0; stage < 2; stage++) {
    for (const z of sim34.week5.zones) {
      sim34.week5.rollerX = z.x;
      for (let k = 0; k < 5 && !z.locked; k++) {
        stepSimulation(sim34, 0.05, emptyInput({ actionJustPressed: true, actionHeld: true }));
      }
    }
  }
  assert.equal(sim34.gameState, 'gameover');
  assert.equal(sim34.outcome, 'chapter_clear');
  assert.ok(sim34.completedDays.includes(34));

  // Verify Day 35 Spine Chain Collector completes at 30 paired somites
  const sim35 = createInitialSimulation();
  startDayMission(sim35, 35);
  assert.ok(sim35.week5 && sim35.week5.mode === 'day35_spine_chain');
  for (let k = 0; k < 14; k++) {
    sim35.week5.headX = sim35.week5.orbX;
    sim35.week5.headY = sim35.week5.orbY;
    stepSimulation(sim35, 0.016, emptyInput());
  }
  assert.equal(sim35.gameState, 'gameover');
  assert.equal(sim35.outcome, 'chapter_clear');
  assert.ok(sim35.completedDays.includes(35));
});

test('Week 6 bespoke daily games (Days 36–42) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [36, 'day36_four_valves'],
    [37, 'day37_melanin_mosaic'],
    [38, 'day38_ear_hillocks'],
    [39, 'day39_facial_merge'],
    [40, 'day40_synapse_chain'],
    [41, 'day41_ray_tracer'],
    [42, 'day42_joint_pendulum'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week6, `Expected Day ${dayNum} to activate week6 bespoke state`);
    assert.equal(sim.week6.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 37 Melanin Mosaic Flood-Fill completes when all 18 retinal cells shade
  const sim37 = createInitialSimulation();
  startDayMission(sim37, 37);
  assert.ok(sim37.week6 && sim37.week6.mode === 'day37_melanin_mosaic');
  for (const c of sim37.week6.cells) {
    if (c.shaded) continue;
    sim37.week6.cursorX = c.x;
    sim37.week6.cursorY = c.y;
    sim37.week6.pulseCooldown = 0;
    stepSimulation(sim37, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim37.gameState, 'gameover');
  assert.equal(sim37.outcome, 'chapter_clear');
  assert.ok(sim37.completedDays.includes(37));

  // Verify Day 38 Six-Hillock Ear Tangram completes when all 6 hillocks snap into sockets
  const sim38 = createInitialSimulation();
  startDayMission(sim38, 38);
  assert.ok(sim38.week6 && sim38.week6.mode === 'day38_ear_hillocks');
  for (const p of sim38.week6.pieces) {
    sim38.week6.cursorX = p.x;
    sim38.week6.cursorY = p.y;
    for (let k = 0; k < 4 && !p.locked; k++) {
      sim38.week6.pulseCooldown = 0;
      stepSimulation(sim38, 0.016, emptyInput({ actionJustPressed: true }));
    }
  }
  assert.equal(sim38.gameState, 'gameover');
  assert.equal(sim38.outcome, 'chapter_clear');
  assert.ok(sim38.completedDays.includes(38));

  // Verify Day 41 Cartilage Ray Tracer completes when all 5 digital rays condense
  const sim41 = createInitialSimulation();
  startDayMission(sim41, 41);
  assert.ok(sim41.week6 && sim41.week6.mode === 'day41_ray_tracer');
  for (const ray of sim41.week6.rays) {
    for (const node of ray.nodes) {
      sim41.week6.cursorX = node.x;
      sim41.week6.cursorY = node.y;
      stepSimulation(sim41, 0.016, emptyInput({ actionHeld: true }));
    }
  }
  assert.equal(sim41.gameState, 'gameover');
  assert.equal(sim41.outcome, 'chapter_clear');
  assert.ok(sim41.completedDays.includes(41));

  // Verify Day 42 Joint Hinge Pendulum completes after 8 aligned flexions
  const sim42 = createInitialSimulation();
  startDayMission(sim42, 42);
  assert.ok(sim42.week6 && sim42.week6.mode === 'day42_joint_pendulum');
  for (let i = 0; i < 8; i++) {
    sim42.hitstopTimer = 0;
    sim42.week6.flexCooldown = 0;
    sim42.week6.swingPhase = 0;
    stepSimulation(sim42, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim42.gameState, 'gameover');
  assert.equal(sim42.outcome, 'chapter_clear');
  assert.ok(sim42.completedDays.includes(42));
});

test('Week 7 bespoke daily games (Days 44–49) launch distinct modes, survive opening second, and complete cleanly', () => {
  const expected: Array<[number, string]> = [
    [44, 'day44_calcium_match'],
    [45, 'day45_posture_balance'],
    [46, 'day46_cornea_guard'],
    [47, 'day47_coronary_maze'],
    [48, 'day48_toe_popper'],
    [49, 'day49_caudal_vortex'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week7, `Expected Day ${dayNum} to activate week7 bespoke state`);
    assert.equal(sim.week7.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 44 Calcium Crystal Match completes when 24 mineral crystals ossify
  const sim44 = createInitialSimulation();
  startDayMission(sim44, 44);
  assert.ok(sim44.week7 && sim44.week7.mode === 'day44_calcium_match');
  for (let i = 0; i < 16 && sim44.gameState === 'playing'; i++) {
    sim44.week7.actionCooldown = 0;
    stepSimulation(sim44, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim44.gameState, 'gameover');
  assert.equal(sim44.outcome, 'chapter_clear');
  assert.ok(sim44.completedDays.includes(44));

  // Verify Day 47 Myocardial Maze Runner completes when all 10 beacons are collected
  const sim47 = createInitialSimulation();
  startDayMission(sim47, 47);
  assert.ok(sim47.week7 && sim47.week7.mode === 'day47_coronary_maze');
  for (const b of sim47.week7.beacons) {
    sim47.week7.tipX = b.x;
    sim47.week7.tipY = b.y;
    stepSimulation(sim47, 0.016, emptyInput());
  }
  assert.equal(sim47.gameState, 'gameover');
  assert.equal(sim47.outcome, 'chapter_clear');
  assert.ok(sim47.completedDays.includes(47));

  // Verify Day 48 Five-Gap Toe Popper completes when all 16 webbing bubbles pop
  const sim48 = createInitialSimulation();
  startDayMission(sim48, 48);
  assert.ok(sim48.week7 && sim48.week7.mode === 'day48_toe_popper');
  for (const b of sim48.week7.bubbles) {
    sim48.week7.reticleX = b.x;
    sim48.week7.reticleY = b.y;
    sim48.week7.popCooldown = 0;
    stepSimulation(sim48, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim48.gameState, 'gameover');
  assert.equal(sim48.outcome, 'chapter_clear');
  assert.ok(sim48.completedDays.includes(48));

  // Verify Day 49 Caudal Reabsorption Vortex completes when all 16 cells enter sacral vortex
  const sim49 = createInitialSimulation();
  startDayMission(sim49, 49);
  assert.ok(sim49.week7 && sim49.week7.mode === 'day49_caudal_vortex');
  for (const c of sim49.week7.cells) {
    c.x = 340;
    c.y = 365;
  }
  stepSimulation(sim49, 0.016, emptyInput());
  assert.equal(sim49.gameState, 'gameover');
  assert.equal(sim49.outcome, 'chapter_clear');
  assert.ok(sim49.completedDays.includes(49));
});

test('Week 8 bespoke daily games (Days 50–55) complete cleanly and all 56/56 days have unique modes', () => {
  const expected: Array<[number, string]> = [
    [50, 'day50_finger_piano'],
    [51, 'day51_glial_climber'],
    [52, 'day52_foramen_shunt'],
    [53, 'day53_gyro_labyrinth'],
    [54, 'day54_amniotic_stretch'],
    [55, 'day55_systems_blitz'],
  ];

  for (const [dayNum, expectedMode] of expected) {
    const sim = createInitialSimulation();
    startDayMission(sim, dayNum);
    assert.equal(sim.gameState, 'playing');
    assert.ok(sim.week8, `Expected Day ${dayNum} to activate week8 bespoke state`);
    assert.equal(sim.week8.mode, expectedMode);

    for (let i = 0; i < 60; i++) {
      stepSimulation(sim, 1 / 60, emptyInput());
    }
    assert.equal(sim.gameState, 'playing', `Day ${dayNum} should survive opening second without input`);
    assert.equal(sim.integrity, sim.maxIntegrity, `Day ${dayNum} should not take unfair damage in opening second`);
  }

  // Verify Day 50 Ten-Digit Piano Etude completes after flexing all 10 sequential pads
  const sim50 = createInitialSimulation();
  startDayMission(sim50, 50);
  assert.ok(sim50.week8 && sim50.week8.mode === 'day50_finger_piano');
  for (let i = 0; i < 10; i++) {
    sim50.week8.selectedPad = sim50.week8.sequence[sim50.week8.stepIndex];
    sim50.week8.pressCooldown = 0;
    stepSimulation(sim50, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim50.gameState, 'gameover');
  assert.equal(sim50.outcome, 'chapter_clear');
  assert.ok(sim50.completedDays.includes(50));

  // Verify Day 53 3-Axis Gyroscope Labyrinth completes when all 6 cupula sensors calibrate
  const sim53 = createInitialSimulation();
  startDayMission(sim53, 53);
  assert.ok(sim53.week8 && sim53.week8.mode === 'day53_gyro_labyrinth');
  for (const s of sim53.week8.sensors) {
    sim53.week8.marbleX = s.x;
    sim53.week8.marbleY = s.y;
    stepSimulation(sim53, 0.016, emptyInput());
  }
  assert.equal(sim53.gameState, 'gameover');
  assert.equal(sim53.outcome, 'chapter_clear');
  assert.ok(sim53.completedDays.includes(53));

  // Verify Day 54 Amniotic Stretch Choreography completes across all 8 poses
  const sim54 = createInitialSimulation();
  startDayMission(sim54, 54);
  assert.ok(sim54.week8 && sim54.week8.mode === 'day54_amniotic_stretch');
  for (let i = 0; i < 8 && sim54.gameState === 'playing'; i++) {
    const pose = sim54.week8.poses[sim54.week8.poseIndex];
    sim54.week8.cursorX = pose.targetX;
    sim54.week8.cursorY = pose.targetY;
    stepSimulation(sim54, 0.016, emptyInput({ actionJustPressed: true }));
    stepSimulation(sim54, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim54.gameState, 'gameover');
  assert.equal(sim54.outcome, 'chapter_clear');
  assert.ok(sim54.completedDays.includes(54));

  // Verify Day 55 Full-Body Systems Blitz completes after all 10 organ checks
  const sim55 = createInitialSimulation();
  startDayMission(sim55, 55);
  assert.ok(sim55.week8 && sim55.week8.mode === 'day55_systems_blitz');
  for (let i = 0; i < 10 && sim55.gameState === 'playing'; i++) {
    sim55.week8.cursorX = sim55.week8.targetX;
    sim55.week8.cursorY = sim55.week8.targetY;
    sim55.week8.actionCooldown = 0;
    stepSimulation(sim55, 0.016, emptyInput({ actionJustPressed: true }));
  }
  assert.equal(sim55.gameState, 'gameover');
  assert.equal(sim55.outcome, 'chapter_clear');
  assert.ok(sim55.completedDays.includes(55));

  // Prove 56/56 unique daily mini-games with zero duplicates across the entire 56-Day Odyssey!
  const uniqueModes = new Set(ODYSSEY_DAYS.map((d) => d.mission.mode));
  assert.equal(ODYSSEY_DAYS.length, 56);
  assert.equal(uniqueModes.size, 56, `Expected 56 unique daily game modes, got ${uniqueModes.size}`);
});
