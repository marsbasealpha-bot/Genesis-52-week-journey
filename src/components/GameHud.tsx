import type { RefObject } from 'react';
import { CHAPTERS } from '../game/chapters';
import { getOdysseyDay } from '../game/days56';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  progressBarRef: RefObject<HTMLDivElement | null>;
  energyBarRef: RefObject<HTMLDivElement | null>;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleNarration: () => void;
  onOpenMap: () => void;
}

function VitalityCellSocket({ state }: { state: 'full' | 'low' | 'empty' }) {
  return (
    <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
      {/* Dark outer silhouette */}
      <circle cx="14" cy="14" r="12" fill="#18080D" stroke="rgba(244,196,178,0.4)" strokeWidth="1.6" />
      {state === 'empty' ? (
        <circle cx="14" cy="14" r="6.5" fill="none" stroke="rgba(244,196,178,0.22)" strokeWidth="1.5" strokeDasharray="3 3" />
      ) : (
        <>
          <circle cx="14" cy="14" r="8.5" fill={state === 'low' ? '#F43F5E' : '#F59E6C'} />
          <circle cx="14" cy="14" r="4.2" fill={state === 'low' ? '#FDA4AF' : '#FFF4D6'} />
          <circle cx="11.5" cy="11" r="2" fill="rgba(255,255,255,0.75)" />
        </>
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  progressBarRef,
  energyBarRef,
  onPause,
  onRestart,
  onToggleMute,
  onToggleNarration,
  onOpenMap,
}: GameHudProps) {
  const chapter = CHAPTERS[hud.chapterId];
  const activeDay = hud.activeDayNumber ? getOdysseyDay(hud.activeDayNumber) : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Row: Left Vitality+Stage | Center Progress | Right Score+Utility */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Cluster: Vitality Cell Sockets & Chapter Identity */}
        <div className="hud-panel rounded-xl px-3.5 py-2.5 max-w-[260px] sm:max-w-xs">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <div
              className="flex items-center gap-1"
              role="status"
              aria-label={`Cellular integrity ${hud.integrity} of ${hud.maxIntegrity}`}
            >
              {Array.from({ length: hud.maxIntegrity }).map((_, idx) => {
                const filled = idx < hud.integrity;
                const state = !filled ? 'empty' : hud.integrity === 1 ? 'low' : 'full';
                return <VitalityCellSocket key={idx} state={state} />;
              })}
            </div>
            <span className="font-mono-tabular text-[11px] font-bold tracking-wider text-[#F3B474] whitespace-nowrap">
              {activeDay ? `DAY ${activeDay.day} / 56` : chapter.shortTag}
            </span>
          </div>
          <div className="text-sm font-semibold text-[#FFF4EE] leading-tight truncate">
            {hud.phaseLabel}
          </div>
          <div className="text-[11px] text-[#F4C4B2]/80 leading-snug mt-0.5 line-clamp-2">
            {hud.objectiveText}
          </div>
        </div>

        {/* Top-Center Compact Developmental Progress Bar (DOM-ref mutated at 60Hz) */}
        <div className="flex flex-col items-center w-36 sm:w-56 md:w-72 pt-1 shrink">
          <div className="flex items-center justify-between w-full text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#F4C4B2]/90 uppercase mb-1 hud-text-shadow">
            <span className="truncate">{activeDay ? `Day ${activeDay.day}: ${activeDay.title}` : chapter.title}</span>
            <span className="font-mono-tabular shrink-0 ml-2">{hud.elapsedSeconds}s</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#1C0A10]/90 border border-[#F4C4B2]/30 overflow-hidden p-0.5">
            <div
              ref={progressBarRef}
              className="h-full w-full rounded-full origin-left"
              style={{
                transform: 'scaleX(0)',
                backgroundColor: chapter.accentHex,
              }}
            />
          </div>
          {hud.milestoneText && (
            <div className="hidden sm:block mt-2.5 px-3.5 py-1.5 rounded-lg hud-panel text-xs font-semibold text-[#FEF08A] text-center max-w-sm">
              {hud.milestoneText}
            </div>
          )}
        </div>

        {/* Top-Right Cluster: Score + Compact Square Utility Controls */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="hud-panel rounded-xl px-3.5 py-2 text-right">
            <div className="text-[10px] font-semibold tracking-widest uppercase text-[#F4C4B2]/75">
              Score
            </div>
            <div
              className="font-mono-tabular text-xl sm:text-2xl font-bold leading-none text-[#FFF6EF] mt-0.5"
              data-testid="hud-score"
            >
              {hud.score.toLocaleString()}
            </div>
            {hud.combo > 1 && (
              <div className="font-mono-tabular text-[11px] font-bold text-[#FCD34D] mt-0.5">
                {hud.combo}x Flow
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-map-btn"
              aria-label="Open anatomical journey map"
              title="Anatomical Map [Tab]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FCD34D] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                <line x1="8" y1="2" x2="8" y2="18" />
                <line x1="16" y1="6" x2="16" y2="22" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-voice-btn"
              aria-label={hud.narrationEnabled ? 'Disable voice narration' : 'Enable voice narration'}
              title="Voice Narration [V]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleNarration();
              }}
              className={`w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center cursor-pointer transition-colors ${
                hud.narrationEnabled ? 'text-[#FDF4F0]' : 'text-[#F4C4B2]/40'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                {!hud.narrationEnabled && <line x1="3" y1="3" x2="21" y2="21" />}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title="Mute [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {hud.muted ? (
                  <>
                    <line x1="22" y1="9" x2="16" y2="15" />
                    <line x1="16" y1="9" x2="22" y2="15" />
                  </>
                ) : (
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart chapter"
              title="Restart [R]"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              title="Pause [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="9" y1="6" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Strip: Compact Ability/Energy Gauge & Quiet Controls */}
      <div className="flex items-end justify-between gap-4">
        <div className="hud-panel rounded-xl px-3.5 py-2 w-48 sm:w-56">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#F4C4B2]/90 mb-1">
            <span>{hud.energyLabel}</span>
            <span className="font-mono-tabular text-[10px] text-[#FCD34D]">SPACE / CLICK</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#15060B] overflow-hidden">
            <div
              ref={energyBarRef}
              className="h-full w-full rounded-full origin-left bg-[#FCD34D]"
              style={{ transform: 'scaleX(1)' }}
            />
          </div>
        </div>

        <div className="hidden sm:block text-xs text-[#F4C4B2]/75 hud-text-shadow">
          {activeDay?.mission.mode === 'day1_ciliary'
            ? 'W/S or Mouse Surf Ciliary Wave · Space/Click Flagellar Boost'
            : activeDay?.mission.mode === 'day2_mucus'
              ? 'W/S or Mouse Aim Seam · Space/Click Enzymatic Shear Dash'
              : activeDay?.mission.mode === 'day3_stealth'
                ? 'WASD or Mouse Swim Between Shadow Pockets · Space/Click Cloak Dash'
                : activeDay?.mission.mode === 'day6_spindle'
                  ? 'A/D or Mouse Align Blade · Space/Click Cleave on Emerald Metaphase Lock'
                  : activeDay?.mission.mode === 'day7_hatch'
                    ? 'A/D or Mouse Orbit Trophoblast Paddle · Space/Click Turbo Deflect'
                    : activeDay?.mission.mode === 'day8_burrow'
                      ? 'WASD or Mouse Dig Roots · Space/Click Enzymatic Drill Surge'
                      : activeDay?.mission.mode === 'day9_territory'
                        ? 'WASD or Mouse Expand Syncytial Ribbon · Space/Click Seal Pulse'
                        : activeDay?.mission.mode === 'day10_amniotic'
                          ? 'Hold Space/Click/W Pump Plasma · Hold S/Down Vent Pressure'
                          : activeDay?.mission.mode === 'day11_capillary'
                            ? 'Click Any Vessel Tile (or WASD + Space) to Rotate 90°'
                            : activeDay?.mission.mode === 'day13_villi'
                              ? 'Mouse or A/D Select Villus Frond · Space/Click Sprout & Clear Toxins'
                              : activeDay?.mission.mode === 'day14_compass'
                                ? 'WASD or Mouse Guide Wand · Space/Click Lock Dipoles North'
                                : activeDay?.mission.mode === 'day15_herding'
                                  ? 'WASD or Mouse Herd Cells to Groove · Space/Click Chemotactic Pull'
                                  : activeDay?.mission.mode === 'day16_sorter'
                                    ? 'W/S, Up/Down, Mouse Height, or Space to Switch Germ Layer Lane'
                                    : activeDay?.mission.mode === 'day17_shh_beam'
                                      ? 'Click Any Prism Mirror (or A/D + Space) to Flip Beam 90°'
                                      : activeDay?.mission.mode === 'day19_origami'
                                        ? 'Press Space / Click on Emerald Crease Band to Fold Neural Ridges'
                                        : activeDay?.mission.mode === 'day21_constellation'
                                          ? 'WASD or Mouse Link Islands Around Dead Zones · Space/Click Burst'
                                          : activeDay?.mission.mode === 'day24_cranial_iris'
                                            ? 'Press Space / Click on Emerald Iris Window to Cinch Cranial Dome'
                                            : activeDay?.mission.mode === 'day25_cardiac_loop'
                                              ? 'WASD or Mouse Over Heart Nodes · Hold/Tap Space or Click to Sculpt S-Loop'
                                              : activeDay?.mission.mode === 'day26_spinal_cascade'
                                                ? 'A/Left · W/Space · D/Right (or Click Lane) on Emerald Fusion Bar'
                                                : activeDay?.mission.mode === 'day28_twin_cups'
                                                  ? 'WASD or Mouse Mirror Twin Cursors · Space/Click Bilateral Lock'
                                                  : activeDay?.mission.mode === 'day29_twin_lobe'
                                                    ? 'Alternate A/Left (Left Click) & D/Right (Right Click) or Space to Inflate Lobes'
                                                    : activeDay?.mission.mode === 'day30_fgf_slingshot'
                                                      ? 'Mouse or WASD Aim Arc · Space/Click Launch FGF-8 Packet'
                                                      : activeDay?.mission.mode === 'day31_lens_focus'
                                                        ? 'A/D or Mouse Rotate Lens Ring · W/S Select Ring · Space/Click Lock Focus'
                                                        : activeDay?.mission.mode === 'day32_lung_tree'
                                                          ? 'A/D or Mouse Select Lung Tip · Space/Click Sprout on Emerald Band'
                                                          : activeDay?.mission.mode === 'day33_liver_forge'
                                                            ? 'WASD or Mouse Scoop Fe + Heme to Liver Forges · Space/Click Magnetic Pulse'
                                                            : activeDay?.mission.mode === 'day34_paddle_press'
                                                              ? 'A/D or Mouse Glide Roller · Hold Space/Click Flatten Hand Plate Ridge'
                                                              : activeDay?.mission.mode === 'day35_spine_chain'
                                                                ? 'WASD or Mouse Steer Notochord Spine · Space/Click Phase Glide'
                                                                : activeDay?.mission.mode === 'day36_four_valves'
                                                                  ? 'Tap Space (or A/W/D/Click Active Valve) on Emerald Cardiac Gate'
                                                                  : activeDay?.mission.mode === 'day37_melanin_mosaic'
                                                                    ? 'WASD or Mouse Aim Pigment Brush · Space/Click Flood Melanin Cells'
                                                                    : activeDay?.mission.mode === 'day38_ear_hillocks'
                                                                      ? 'WASD or Mouse Over Hillocks · Hold/Tap Space or Click to Fit Ear Arch'
                                                                      : activeDay?.mission.mode === 'day39_facial_merge'
                                                                        ? 'Press Space / Click on Emerald Midline Seam to Fuse Facial Arches'
                                                                        : activeDay?.mission.mode === 'day40_synapse_chain'
                                                                          ? 'Click Neurons (or A/D + Space) to Aim Axons & Trigger Reflex Cascade'
                                                                          : activeDay?.mission.mode === 'day41_ray_tracer'
                                                                            ? 'WASD or Mouse Trace All 5 Hand Rays · Hold Space/Click Boost Beam'
                                                                            : activeDay?.mission.mode === 'day42_joint_pendulum'
                                                                              ? 'Tap Space / Click When Forearms Cross the Emerald Heart Arc'
                                                                              : activeDay?.mission.mode === 'day44_calcium_match'
                                                                                ? 'Click Matching Adjacent Crystals (or WASD + Space) to Ossify Bone'
                                                                                : activeDay?.mission.mode === 'day45_posture_balance'
                                                                                  ? 'Counter-Steer A/D or Mouse · Space/Click Core Brace Pulse'
                                                                                  : activeDay?.mission.mode === 'day46_cornea_guard'
                                                                                    ? 'Hold Space / Click to Close Eyelid Shield · Release to Breathe Oxygen'
                                                                                    : activeDay?.mission.mode === 'day47_coronary_maze'
                                                                                      ? 'WASD or Mouse Steer Coronary Tip · Space/Click Angiogenic Surge'
                                                                                      : activeDay?.mission.mode === 'day48_toe_popper'
                                                                                        ? 'WASD or Mouse Aim Between Toe Rays · Space/Click Pop Webbing'
                                                                                        : activeDay?.mission.mode === 'day49_caudal_vortex'
                                                                                          ? 'WASD or Mouse Sweep Tail Cells · Hold Space/Click Swirl Vortex'
                                                                                          : activeDay?.mission.mode === 'day50_finger_piano'
                                                                                              ? 'A/D or Mouse Select Glowing Finger · Space/Click Play Arpeggio'
                                                                                              : activeDay?.mission.mode === 'day51_glial_climber'
                                                                                                ? 'A/D or Mouse Hop Glial Fiber · Space/Click Upward Surge'
                                                                                                : activeDay?.mission.mode === 'day52_foramen_shunt'
                                                                                                  ? 'W/S, Space, or Click to Flip Septal Flap · Red UP · Violet DOWN'
                                                                                                  : activeDay?.mission.mode === 'day53_gyro_labyrinth'
                                                                                                    ? 'WASD or Mouse Tilt 3-Axis Canals · Space/Click Calibrate Boost'
                                                                                                    : activeDay?.mission.mode === 'day54_amniotic_stretch'
                                                                                                      ? 'WASD or Mouse Reach Pose Ring · Hold/Tap Space or Click Stretch'
                                                                                                      : activeDay?.mission.mode === 'day55_systems_blitz'
                                                                                                        ? 'WASD or Mouse Aim Organ Hub · Space/Click Verify Blueprint'
                                                                                                        : chapter.controlHint}
        </div>
      </div>
    </div>
  );
}
