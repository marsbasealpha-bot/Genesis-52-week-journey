import { assetUrl } from './assets';
import type { ChapterId, ChapterMeta } from './types';

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const VIDEO_ASSET_URL = assetUrl('assets/aistudio/8TuKLAW-L6bHYLjn_d5835565.mp4');

export const CHAPTERS: Record<ChapterId, ChapterMeta> = {
  1: {
    id: 1,
    shortTag: 'CH 1 · DAY 0',
    timelineLabel: 'Ovulation & The Fallopian Run',
    title: 'The Great Voyage',
    subtitle: 'Weave through fast immune patrols, mucus webs, and ciliary eddies to reach the ampulla.',
    objective: 'Dodge lunging macrophages & break mucus webs with Space/Click',
    controlHint: 'WASD / Mouse Steer · Space / Click Flagellar Surge · Tab Map',
    scienceSummary:
      'Released from the ovarian follicle, the oocyte glides into the ciliated fallopian tube while hundreds of millions of swimmers brave viscous cervical mucus and patrolling macrophages.',
    narrationScript:
      'Chapter One: The Great Voyage. A mature egg is released from the ovary into the ciliated fallopian tube. Hundreds of millions of swimmers race upstream, dodging viscous mucus strands and patrolling macrophages on the path toward the ampulla.',
    scienceFacts: [
      'Cilia line the fallopian channel and sweep gently toward the uterine cavity.',
      'Macrophages patrol the mucosa, eliminating all but the fastest, most resilient swimmers.',
      'Only a tiny fraction of swimmers survive the journey to the fallopian ampulla.',
    ],
    clipStart: 8.5,
    clipEnd: 29.0,
    videoClips: [
      { label: '1. Ovulation', start: 8.5, end: 15.0, caption: 'Oocyte release into the ovarian fimbriae' },
      { label: '2. Ciliary Current', start: 15.0, end: 22.0, caption: 'Navigating cervical mucus and sweeping cilia' },
      { label: '3. Immune Patrols', start: 22.0, end: 29.0, caption: 'Macrophages patrolling the fallopian mucosa' },
    ],
    locationName: 'Ovarian Fimbriae & Fallopian Channel',
    mapX: 16,
    mapY: 36,
    accentHex: '#F3B474',
  },
  2: {
    id: 2,
    shortTag: 'CH 2 · DAY 1',
    timelineLabel: 'Fertilization & Zona Reaction',
    title: 'Molecular Fusion',
    subtitle: 'Align IZUMO1 with eight rotating JUNO receptors, then deflect rivals with a tight precision zona shield.',
    objective: 'Dock onto 8 rotating golden JUNO arcs · Deflect rivals with precision Zona Shield',
    controlHint: 'A/D or Mouse Orbit · Space / Click Receptor Lock & Shield Pulse',
    scienceSummary:
      'Sperm IZUMO1 surface proteins bind specifically to egg JUNO receptors to unite genetic helices, instantly triggering the crystalline zona reaction that blocks polyspermy.',
    narrationScript:
      'Chapter Two: Molecular Fusion. Deep inside the fallopian ampulla, your surface protein IZUMO1 must pair precisely with the egg’s golden JUNO receptors. Once the DNA helices unite, trigger the cortical zona shield to lock out rival swimmers.',
    scienceFacts: [
      'IZUMO1 and JUNO act as a molecular lock and key unique to mammalian fertilization.',
      'Genetic fusion combines maternal and paternal DNA into a complete diploid genome.',
      'The zona reaction hardens the outer shell within seconds to prevent polyspermy.',
    ],
    clipStart: 30.0,
    clipEnd: 41.5,
    videoClips: [
      { label: '1. IZUMO1–JUNO Lock', start: 30.0, end: 35.5, caption: 'Lock-and-key receptor pairing at the ampulla' },
      { label: '2. Genetic Fusion', start: 35.0, end: 38.5, caption: 'Maternal and paternal DNA double helices uniting' },
      { label: '3. Zona Shield', start: 38.0, end: 41.5, caption: 'Hardening the zona pellucida against polyspermy' },
    ],
    locationName: 'Fallopian Ampulla',
    mapX: 34,
    mapY: 22,
    accentHex: '#67E8F9',
  },
  3: {
    id: 3,
    shortTag: 'CH 3 · DAYS 2–12',
    timelineLabel: 'Molecular Assembly, Implantation & hCG',
    title: 'Cellular Blossom',
    subtitle: 'Lock organic molecular building shapes into complete DNA & membrane strands, then broadcast hCG.',
    objective: 'Rotate & lock molecular complexes to build 5 strands · Fire emerald hCG into the moving Corpus Luteum',
    controlHint: 'A/D Move · W/Up Rotate · S/Down Soft Drop · Space Lock · Click/Space Fire hCG',
    scienceSummary:
      'As the fertilized zygote replicates DNA and divides into a multicellular blastocyst, it burrows into the vascular endometrium and releases rising hCG hormone to sustain progesterone.',
    narrationScript:
      'Chapter Three: Cellular Blossom. As the embryo travels into the uterus, assemble nucleotides, lipids, and peptides into locked molecular strands to power rapid mitotic cleavage. Once implanted, launch emerald hCG signals across the capillaries to sustain the corpus luteum.',
    scienceFacts: [
      'Rapid mitotic cleavage requires tightly locked base-pair, peptide, and lipid bilayer structures.',
      'Around days six to ten, the blastocyst implants into the nutrient-rich endometrium.',
      'Syncytiotrophoblast cells secrete hCG, the key early biomarker that maintains gestation.',
    ],
    clipStart: 42.0,
    clipEnd: 55.5,
    videoClips: [
      { label: '1. Mitotic Cleavage', start: 42.0, end: 47.0, caption: 'Rapid 2-cell, 4-cell, and 8-cell division' },
      { label: '2. Blastocyst Cavity', start: 47.0, end: 51.5, caption: 'Compaction into a hatching blastocyst' },
      { label: '3. Endometrial hCG', start: 51.5, end: 57.5, caption: 'Implantation and emerald hCG signaling to the corpus luteum' },
    ],
    locationName: 'Uterine Cavity & Endometrium',
    mapX: 54,
    mapY: 44,
    accentHex: '#34D399',
  },
  4: {
    id: 4,
    shortTag: 'CH 4 · WEEK 4',
    timelineLabel: 'Days 22–28 · Neurulation & First Pulse',
    title: 'The Neural Zipper',
    subtitle: 'Stitch the fast-oscillating neural crest folds shut and ignite the primitive heart tube.',
    objective: 'Zip 10 glowing neural crest nodes while dodging spores · Sync 6 guided pacemaker beats',
    controlHint: 'WASD / Mouse Aim · Space / Click Zip Neural Fold & Sync Beat',
    scienceSummary:
      'Following gastrulation into three germ layers, the notochord signals the neural plate to fold and zipper shut into the central nervous system as the primitive heart begins beating.',
    narrationScript:
      'Chapter Four: The Neural Zipper. Entering Week Four, the three germ layers fold along the dorsal axis. Stitch the glowing neural crest folds shut from the center outward, then synchronize the first rhythmic beats of the primitive heart tube.',
    scienceFacts: [
      'Gastrulation organizes embryonic cells into ectoderm, mesoderm, and endoderm.',
      'Neural tube closure starts near the mid-spine and zips bidirectionally toward head and tail.',
      'By day twenty-eight, the primitive heart tube begins pumping embryonic blood.',
    ],
    clipStart: 63.0,
    clipEnd: 76.5,
    videoClips: [
      { label: '1. Gastrulation', start: 63.0, end: 68.0, caption: 'Three germ layers and primitive streak formation' },
      { label: '2. Neural Zipper', start: 68.0, end: 72.5, caption: 'Dorsal neural crest folds sealing center-outward' },
      { label: '3. First Heartbeat', start: 72.0, end: 77.5, caption: 'Day 22 ignition of the primitive heart tube' },
    ],
    locationName: 'Embryonic Disc & Dorsal Crest',
    mapX: 68,
    mapY: 66,
    accentHex: '#F472B6',
  },
  5: {
    id: 5,
    shortTag: 'CH 5 · WEEKS 5–6',
    timelineLabel: 'Days 29–42 · Organogenesis',
    title: 'Living Architecture',
    subtitle: 'Part 1: Route morphogens into all 4 organ buds · Part 2: Lock 8 dorsal somite vertebrae pairs.',
    objective: 'Part 1: Nourish 4 organ sites · Part 2: Align the golden notochord wave on 8 somite pairs',
    controlHint: 'WASD / Mouse Guide · Space / Click Shockwave & Somite Alignment · Tab Map',
    scienceSummary:
      'During weeks five and six, cerebral hemispheres expand, 20 to 30 somite pairs segment along the dorsal spine, the heart divides into four chambers, and optic cups, inner ears, liver, and limb plates emerge.',
    narrationScript:
      'Chapter Five: Living Architecture. Across weeks five and six, organogenesis accelerates. Route golden and crimson morphogen signals into the expanding brain vesicles, four-chambered heart, optic cups, and emerging limb buds while clearing metabolic stressors.',
    scienceFacts: [
      'Twenty to thirty somite pairs segment cranio-caudally along the dorsal spine, sculpting vertebrae and muscles.',
      'Cardiac septa divide the looping heart tube into four coordinated chambers.',
      'Optic vesicles invaginate into optic cups while upper and lower limb paddles extend outward.',
    ],
    clipStart: 80.0,
    clipEnd: 135.0,
    videoClips: [
      { label: '1. C-Shaped Embryo', start: 80.0, end: 94.0, caption: 'Expanding cerebral hemispheres and optic vesicles' },
      { label: '2. Somite Spine', start: 94.0, end: 112.0, caption: '20–30 dorsal somite pairs segmenting along the axis' },
      { label: '3. 4-Chamber Heart', start: 112.0, end: 125.0, caption: 'Cardiac septation dividing the four heart chambers' },
      { label: '4. Limb & Sensory Buds', start: 125.0, end: 140.0, caption: 'Flattening hand plates, retinal pigment, and ear hillocks' },
    ],
    locationName: 'Vascularized Chorionic Chamber',
    mapX: 80,
    mapY: 42,
    accentHex: '#FB7185',
  },
  6: {
    id: 6,
    shortTag: 'CH 6 · WEEKS 7–8+',
    timelineLabel: 'Days 43–56+ · Morphogenesis & Fetal Awakening',
    title: 'Sculpting Life',
    subtitle: 'Sculpt delicate fingers via interdigital apoptosis while dodging stress spores, then sync fetal rhythm.',
    objective: 'Pulse amber webbing cells without hitting white bone rays · Harmonize 6 fetal beats',
    controlHint: 'WASD / Mouse Reticle · Space / Click Apoptosis Sculpt & Sync',
    scienceSummary:
      'Programmed cell apoptosis clears interdigital webbing to separate fingers and toes, the embryonic tail regresses, and all major organ primordia complete—entering the fetal period.',
    narrationScript:
      'Chapter Six: Sculpting Life. In weeks seven and eight, programmed apoptosis delicately carves away the amber webbing between developing finger rays without harming the bone structure. Complete the final four-chamber heartbeat harmony to cross into the fetal period.',
    scienceFacts: [
      'Apoptosis is constructive programmed cell sculpting that separates all ten fingers and toes.',
      'The four-chambered heart completes septation with the fetal foramen ovale.',
      'At the close of week eight, all major organ blueprints are established—beginning the fetal period.',
    ],
    clipStart: 163.0,
    clipEnd: 192.0,
    videoClips: [
      { label: '1. Hand Plate Rays', start: 160.0, end: 171.0, caption: 'Cartilage rays condensing inside the flattened hand paddle' },
      { label: '2. Apoptosis Sculpting', start: 171.0, end: 183.0, caption: 'Programmed cell death carving ten distinct fingers and toes' },
      { label: '3. Fetal Awakening', start: 183.0, end: 201.0, caption: 'Tail regression and crossing into Week 9+ Fetal Period' },
    ],
    locationName: 'Amniotic Sanctuary (Week 9+)',
    mapX: 88,
    mapY: 74,
    accentHex: '#FCD34D',
  },
};

export const CHAPTER_LIST: ChapterMeta[] = [
  CHAPTERS[1],
  CHAPTERS[2],
  CHAPTERS[3],
  CHAPTERS[4],
  CHAPTERS[5],
  CHAPTERS[6],
];
