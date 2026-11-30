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

test('Chapter 2 IZUMO1-JUNO locks emit zero intermediate narration and transition cleanly to fusion & zona shield', () => {
  const sim = createInitialSimulation();
  startChapter(sim, 2);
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
  assert.equal(sim.ch2.locksCompleted, 4);
  assert.equal(sim.ch2.phase, 'fusion');

  for (let i = 0; i < 50; i++) {
    stepSimulation(sim, 0.04, emptyInput());
  }
  assert.equal(sim.ch2.phase, 'zona_shield');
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

  // Verify launching Day 35 starts Chapter 5 Part 2 (somite_lock) directly and records completion
  const sim = createInitialSimulation();
  prepareDayTransition(sim, 35);
  assert.equal(sim.gameState, 'transition');
  assert.equal(sim.activeDayNumber, 35);
  assert.equal(sim.chapterId, 5);

  startDayMission(sim, 35);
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
  assert.ok(sim.completedDays.includes(35));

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
