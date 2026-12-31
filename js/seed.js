// Seed data: the shared exercise pool, the starter template and the owner's full plan.
import { slug } from './plan.js';

// name, sets, reps, load, rest, note, log kg, log reps for N sets, category
const ROWS = [
  ['10 min abs workout', '1', '10 min', 'BW', '-', '', 0, 0, 'Abs'],
  ['50cm step-to-jump technique', '3', '3 / leg', '50cm box', '45s', 'Step off, push into the jump from low', 0, 0, 'Easy Plyometrics'],
  ['Back-to-rig red band protraction', '3', '6', 'Red band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Band side walk side to side', '3', '45 sec', 'Strong band', '30s', 'Band above knee, can move to ankle', 0, 0, 'Strengthening'],
  ['Banded pistol squat to a box', '3', '8', 'Band + box', '', 'Banded for help on the left leg', 0, 0, 'Strengthening'],
  ['Bench press', '4', '6-8', 'Heavy', '2 min', 'Warm up the shoulders with a few light sets first', 1, 0, 'Upper Body'],
  ['Biceps curls', '3', '10-12', 'Dumbbells', '60s', 'No swinging', 1, 0, 'Upper Body'],
  ['Box 12" scap pull up', '3', '6', 'BW', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Bulgarian split squat', '3', '8 / leg', 'Dumbbells', '90s', 'Rear foot on a bench, controlled down, drive up through the front heel', 1, 0, 'Strengthening'],
  ['Copenhagen hold', '2', '20 sec / side', 'Bench', '1 min', 'Top leg on the bench, body in a straight line, hips up', 0, 0, 'Strengthening'],
  ['Cossack squat on rowing machine', '3', '8 / side', 'Light band', '1 min', 'Start from the center, controlled', 0, 0, 'Strengthening'],
  ['Deep squat hip opener', '3', '60 sec', 'BW', '30s', 'Elbows push knees out, shift side to side', 0, 0, 'Morning Routine'],
  ['Depth jump from 50cm box', '3', '6', '50cm box', '45s', 'Absorb the landing low, then jump', 0, 0, 'Easy Plyometrics'],
  ['Full kneeling purple band scap depression', '3', '6', 'Purple band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Half squat explosive', '3', '5-6', '40-45-50 kg', '2 min', 'Controlled down, explode up to toes', 1, 0, 'Explosive Power'],
  ['Hamstring curls', '2', '10-15', 'Wall ball', '1 min', 'Feet on a high ball', 0, 0, 'Strengthening'],
  ['Hamstring curl machine', '3', '8-12', 'Machine', '1-2 min', 'Slow controlled lowering', 1, 0, 'Strengthening'],
  ['Hamstrings', '', '', '-', '-', '', 0, 0, 'Stretching'],
  ['Hip flexor stretch', '', '', 'BW', '-', 'Hip reset 1/5', 0, 0, 'Morning Routine'],
  ['Hamstring stretch', '', '', 'BW', '-', 'Hip reset 2/5', 0, 0, 'Morning Routine'],
  ['Kneeling lunge stretch', '', '', 'BW', '-', 'Hip reset 3/5', 0, 0, 'Morning Routine'],
  ['90/90 hip stretch', '', '', 'BW', '-', 'Hip reset 4/5', 0, 0, 'Morning Routine'],
  ['Hip adductor stretch', '', '', 'BW', '-', 'Hip reset 5/5', 0, 0, 'Morning Routine'],
  ['Hanging abs on the bar', '3', '1 min', 'Pull-up bar', '60s', 'Hang from the bar and raise the knees / legs', 0, 0, 'Upper Body'],
  ['Hip flexors', '', '', '-', '-', '', 0, 0, 'Stretching'],
  ['Tibialis raise (seated, KB on foot)', '3', '15-20', 'KB on the foot', '45s', 'For shin splints: sit on a bench, hang a kettlebell on the front of the foot, heel on the floor, lift the toes up slowly', 0, 0, 'Strengthening'],
  ['Hurdle jumps over KB', '3', '6', 'KBs as hurdles', '45s', 'Jump over the kettlebells in a row, short ground contact', 0, 0, 'Easy Plyometrics'],
  ['Hip thrust', '3', '8', 'Barbell', '90s', 'Drive through the heels, squeeze the glutes at the top', 1, 0, 'Explosive Power'],
  ['KB swing', '3', '8', '16-18-20 kg', '1 min', 'Explosive hip - NOT lower back or knees!', 1, 0, 'Explosive Power'],
  ['Knee to hip on a box', '2', '8 / leg', 'Box', '-', 'Bring the knee up to hip height onto the box, slow and controlled', 0, 0, 'Morning Routine'],
  ['L sit training', '3', 'max time', 'BW', '60s', 'Hands on the floor or parallettes, legs straight out in front, hold as long as you can', 0, 0, 'Morning Routine'],
  ['Prone Y raise', '3', '30 sec', 'BW', '-', 'Lie on your stomach, forehead on the floor, arms in a Y - lift the arms and hold', 0, 0, 'Morning Routine'],
  ['Prone back extension (hands by body)', '3', '8 + 10 sec hold', 'BW', '-', 'Hands close to the body, lift the head and the whole back, hold the last rep for 10 seconds', 0, 0, 'Morning Routine'],
  ['Lacrosse ball trap release', '3', '1 min', 'Lacrosse ball', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Lat pulldown', '3', '8-10', 'Moderate-heavy', '90s', 'Pull elbows to the hips', 1, 0, 'Upper Body'],
  ['Leg reach', '2', '15', 'Step', '-', '', 0, 0, 'Warm-up'],
  ['Light deadlift', '2', '10', '10-20 kg', '-', 'Warm the posterior chain', 0, 0, 'Warm-up'],
  ['Banded knee drive', '3', '8 / leg', 'Band on ankle', '1 min', 'Standing, band anchored behind you - drive the knee up fast like a jump takeoff, control it back down', 0, 0, 'Strengthening'],
  ['Standing psoas march hold', '3', '5 x 10 sec / leg', 'Band above knees', '1 min', 'Lift the knee to hip height and hold it, stay tall, no leaning back', 0, 0, 'Strengthening'],
  ['Lying band knee-to-chest', '3', '8 / leg + 10 sec hold', 'Band on foot', '30s', 'Lying on the floor, pull the knee to the chest, hold the last rep', 0, 0, 'Strengthening'],
  ['Max approach jumps - full effort', '', '', '-', '-', '', 0, 0, 'Jump Testing'],
  ['One leg calf raises', '', '', 'BW', '', 'One leg at a time, slow controlled lowering', 0, 0, 'Strengthening'],
  ['Pec deck / machine fly', '3', '10-12', 'Moderate', '60s', 'Squeeze at the middle', 1, 0, 'Upper Body'],
  ['Pissing dog (fire hydrant)', '2', '12 / side', 'BW', '30s', 'On all fours, lift the bent knee out to the side, keep the hips level', 0, 0, 'Strengthening'],
  ['Pogo jump', '3', '20-30', 'BW', '30s', 'First 3 exercises as a super-set', 0, 0, 'Easy Plyometrics'],
  ['Pull ups', '', '', 'BW', '', '', 0, 0, 'Upper Body'],
  ['Push ups', '4', 'max reps', 'BW', '90s', 'Chest to the floor, body in a straight line - log it on the Push-ups counter', 0, 0, 'Upper Body'],
  ['Quads', '', '', '-', '-', '', 0, 0, 'Stretching'],
  ['Rear delt fly (reverse pec deck)', '3', '12-15', 'Light-moderate', '60s', 'Face the pad, open arms wide, squeeze shoulder blades', 1, 0, 'Upper Body'],
  ['Seated calf raise', '2', '8-10', 'Heavy', '1 min', 'Slow controlled lowering', 1, 0, 'Strengthening'],
  ['Seated row', '3', '8-10', 'Moderate-heavy', '90s', 'Chest up, squeeze shoulder blades', 1, 0, 'Upper Body'],
  ['Seated straight-leg over dumbbells', '3', '8 / leg + 10 sec hold', '2 dumbbells', '30s', 'Legs open, leg straight, lift it back and forth over the dumbbells', 0, 0, 'Strengthening'],
  ['Side walk back & forth', '3', '10 m each way', 'Strong band', '30s', 'Wide diagonal steps', 0, 0, 'Strengthening'],
  ['Side-standing red band ABD eccentric', '3', '6', 'Red band', '-', 'Slow lowering', 0, 0, 'Shoulder Rehab'],
  ['Side-standing red band ABD hold', '3', '2 x 15 sec', 'Red band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Side-standing red band protraction hold', '3', '2 x 15 sec', 'Red band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Single leg deadlift hold', '2', '30 sec / side', 'BW', '-', 'Activate the glute', 0, 0, 'Warm-up'],
  ['Skater jumps banded side to side (easy)', '3', '8', 'Band', '', 'Easy - jump from side to side', 0, 0, 'Easy Plyometrics'],
  ['Stair jumps', '3', '6', 'Stairs', '30s', 'Jump up the stairs, land soft and quiet', 0, 0, 'Easy Plyometrics'],
  ['Standing close black band lateral + iso taps', '3', '5 + 5', 'Black band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Standing close black band lateral open', '3', '8', 'Black band', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Pogo jumps with jump rope', '1', '30 sec', 'Jump rope', '-', 'Light, springy ankles', 0, 0, 'Warm-up'],
  ['Single leg deadlift', '1', '8 / side', 'BW', '-', 'Hinge on one leg, slow and controlled', 0, 0, 'Warm-up'],
  ['Side to side squat', '2', '8 / side', 'BW', '-', 'Wide stance, shift side to side, sink as deep as you can to increase range', 0, 0, 'Morning Routine'],
  ['Standing KB trap stretch', '3', '1 min', '24 kg KB', '-', '', 0, 0, 'Shoulder Rehab'],
  ['Supinated pull-ups (chin-ups)', '4', '6-8', 'BW', '90s', 'Bicep grip, full hang to chin over bar - log reps per set', 0, 0, 'Upper Body'],
  ['Hanging on the bar', '3', 'max time', 'Pull-up bar', '-', 'Hang as long as you can each set', 0, 0, 'Upper Body'],
  ['One leg deadlift hold banded', '', '', 'Band', '-', '', 0, 0, 'Strengthening'],
  ['Clam shell banded', '', '', 'Band', '-', '', 0, 0, 'Strengthening'],
  ['Straight leg side push banded', '', '', 'Band', '-', 'Standing, straight leg pushed out to the side against the band - like the pulley machine side kick-backs', 0, 0, 'Strengthening'],
  ['Wall sit heel raise', '3', '30 sec', 'BW', '-', 'Knee strengthening Day 1', 0, 0, 'Knee Strengthening'],
  ['SL glute bridge hold', '3', '30 sec', 'BW', '-', 'Knee strengthening Day 1 - single leg, hold at the top', 0, 0, 'Knee Strengthening'],
  ['Seated close band knee ext hold', '3', '2 x 15 sec', 'Close band', '-', 'Knee strengthening Day 1', 0, 0, 'Knee Strengthening'],
  ['Prone banded knee flex hold', '3', '30 sec', 'Band', '-', 'Knee strengthening Day 1', 0, 0, 'Knee Strengthening'],
  ['Band: SL lateral step down', '3', '5', 'Band', '-', 'Knee strengthening Day 1 - single leg, step down to the side', 0, 0, 'Knee Strengthening'],
  ['60cm close band squat', '3', '6', 'Close band, 60cm box', '-', 'Knee strengthening Day 1', 0, 0, 'Knee Strengthening'],
  ['Wall spiderman', '3', '30 sec', 'BW', '-', 'Knee strengthening Day 2', 0, 0, 'Knee Strengthening'],
  ['SL glute bridge', '3', '6', 'BW', '-', 'Knee strengthening Day 2 - single leg reps', 0, 0, 'Knee Strengthening'],
  ['Seated close band knee ext', '3', '6', 'Close band', '-', 'Knee strengthening Day 2', 0, 0, 'Knee Strengthening'],
  ['Prone banded knee flex', '3', '6', 'Band', '-', 'Knee strengthening Day 2', 0, 0, 'Knee Strengthening'],
  ['Band: SL front step down', '3', '5', 'Band', '-', 'Knee strengthening Day 2 - single leg, step down to the front', 0, 0, 'Knee Strengthening'],
  ['60cm close band squat hold', '3', '2 x 15 sec', 'Close band, 60cm box', '-', 'Knee strengthening Day 2', 0, 0, 'Knee Strengthening'],
  ['Wall sit', '3', '60 sec', 'BW', '40s', '', 1, 0, 'Strengthening'],
  ["World's greatest stretch", '2', '8 / side', 'BW', '-', '', 0, 0, 'Warm-up'],
  ['↳ Deep squat between bench sets', '4', '1 min', 'BW', '-', 'Hold the deep squat in the rest between each bench set', 0, 0, 'Upper Body'],
  ['↳ Hip opener between pull-up sets', '4', '60 sec', 'BW', '-', 'Deep squat hip opener in the rest between each pull-up set', 0, 0, 'Upper Body'],
];

export const LIBRARY = ROWS.map(([name, sets, reps, load, rest, note, kg, logSets, category]) => (
  { id: slug(name), name, sets, reps, load, rest, note, weighted: !!kg, logSets, category }
));
if (LIBRARY.length < 71) throw new Error('Seed library must have at least 71 exercises, has ' + LIBRARY.length);

export const freshLibrary = () => JSON.parse(JSON.stringify(LIBRARY));

// ---- plan builders ----------------------------------------------------------
const C = {
  warm: '#38bdf8', plyo: '#4ade80', jump: '#f472b6', power: '#facc15', strength: '#fb923c',
  hg: '#22d3ee', add: '#4ade80', hips: '#facc15', flex: '#f472b6', calves: '#f87171', quads: '#fb923c',
  rehab: '#a78bfa', upper: '#f87171', stretch: '#2dd4bf', morning: '#fde68a', abs: '#c4b5fd', noy: '#f472b6',
};

const byName = Object.fromEntries(LIBRARY.map(l => [l.name, l]));
function E(name, over = {}) {
  const l = byName[name];
  if (!l) throw new Error('Unknown exercise ' + name);
  return { type: 'exercise', exerciseId: l.id, name: l.name, sets: l.sets, reps: l.reps, load: l.load, rest: l.rest, note: l.note, weighted: l.weighted, logSets: l.logSets, ...over };
}
const sub = (text, color) => ({ type: 'subtitle', text, color });
const S = (title, color, entries) => ({ title, color, entries });

const morningRoutine = (withAbs = false) => S('Morning Routine', C.morning, [
  E('Deep squat hip opener'), E('Knee to hip on a box'), ...(withAbs ? [E('10 min abs workout')] : []),
]);
// Owner's morning routine (the starter template keeps the simpler one above)
const myMorning = () => S('Morning Routine', C.morning, [
  E('Hip flexor stretch'), E('Hamstring stretch'), E('Kneeling lunge stretch'), E('90/90 hip stretch'), E('Hip adductor stretch'),
  E('One leg deadlift hold banded'),
  E('Side to side squat', { sets: '2', reps: '8 / side' }),
  E('Deep squat hip opener', { load: 'Bar, 5 kg each side' }),
  E('Hanging on the bar', { sets: '3', reps: 'max time' }),
  E('Skater jumps banded side to side (easy)', { sets: '3', reps: '8' }),
  E('Clam shell banded'),
  E('Straight leg side push banded'),
  E('L sit training'),
  E('Prone Y raise'),
  E('Prone back extension (hands by body)'),
]);
// Owner's extra pair: banded pistol squat to a box + easy banded skater jumps, 3 x 8 each
const bandedPair = () => [
  E('Banded pistol squat to a box', { sets: '3', reps: '8' }),
  E('Skater jumps banded side to side (easy)', { sets: '3', reps: '8' }),
];
const kneeDay1 = () => S('Knee Strengthening Day 1', C.hg, [
  E('Wall sit heel raise'), E('SL glute bridge hold'), E('Seated close band knee ext hold'),
  E('Prone banded knee flex hold'), E('Band: SL lateral step down'), E('60cm close band squat'),
]);
const kneeDay2 = () => S('Knee Strengthening Day 2', C.hg, [
  E('Wall spiderman'), E('SL glute bridge'), E('Seated close band knee ext'),
  E('Prone banded knee flex'), E('Band: SL front step down'), E('60cm close band squat hold'),
]);
const abs = () => S('Abs', C.abs, [E('10 min abs workout')]);
const warm2 = (mine = false) => S('Warm-up', C.warm, mine ? [
  E('Pogo jumps with jump rope', { sets: '1' }), E('Single leg deadlift', { sets: '1' }), E('Side to side squat', { sets: '1', reps: '8 / side' }),
] : [E('Leg reach'), E('Light deadlift'), E("World's greatest stretch"), E('Single leg deadlift hold')]);
const warm1 = (mine = false) => S('Warm-up', C.warm, [
  E('Band side walk side to side', { sets: '1', note: '' }), E("World's greatest stretch", { sets: '1' }),
  E('Leg reach', { sets: '1' }), E('Single leg deadlift hold', { sets: '1' }),
  ...(mine ? bandedPair() : []),
]);
const explosive = (mine = false) => S('Explosive Power', C.power, [E('Half squat explosive'), E(mine ? 'Hip thrust' : 'KB swing'),
  ...(mine ? [E('Bulgarian split squat'), E('Hamstring curls'), E('Hamstring curl machine'), E('Seated calf raise')] : [])]);
const strengthening = (withBulgarian = false) => S('Strengthening', C.strength, [
  sub('Hamstrings & Glutes', C.hg),
  E('Single leg deadlift hold', { sets: '3', reps: '45 sec / side', rest: '1 min', note: 'Hold & activate the glute' }),
  ...(withBulgarian ? [] : [E('Hamstring curls')]),
  sub('Adductors', C.add), E('Cossack squat on rowing machine'), ...(withBulgarian ? [] : [E('Copenhagen hold')]),
  sub('Hip Stability', C.hips), E('Side walk back & forth'), E('Band side walk side to side'), E('Pissing dog (fire hydrant)'),
  sub('Hip Flexors', C.flex), ...(withBulgarian ? [E('Banded knee drive'), E('Standing psoas march hold')] : [E('Lying band knee-to-chest'), E('Seated straight-leg over dumbbells')]),
  ...(withBulgarian ? [sub('Shins (shin splints)', C.calves), E('Tibialis raise (seated, KB on foot)')] : []),
  sub('Calves', C.calves), E('Seated calf raise'), ...(withBulgarian ? [E('One leg calf raises')] : []),
  sub('Quads', C.quads), ...(withBulgarian ? [E('Banded pistol squat to a box', { sets: '3', reps: '8' })] : [E('Wall sit')]),
]);
const plyo = (sets, title = 'Easy Plyometrics') => S(title, C.plyo, [
  E('Pogo jump', { sets: String(sets) }), E('Stair jumps', { sets: String(sets) }), E('Depth jump from 50cm box', { sets: String(sets) }),
  E('50cm step-to-jump technique', { sets: String(sets) }), E('Hurdle jumps over KB', { sets: String(sets) }),
]);
const rehabDay1 = () => S('Shoulder Rehab', C.rehab, [
  E('Back-to-rig red band protraction'), E('Standing KB trap stretch'), E('Side-standing red band ABD hold'),
  E('Side-standing red band protraction hold'), E('Side-standing red band ABD eccentric'), E('Lacrosse ball trap release'),
]);
const rehabDay2 = () => S('Shoulder Rehab', C.rehab, [
  E('Full kneeling purple band scap depression'), E('Standing KB trap stretch'), E('Standing close black band lateral + iso taps'),
  E('Box 12" scap pull up'), E('Lacrosse ball trap release'), E('Standing close black band lateral open'),
]);
const upper = () => S('Upper Body', C.upper, [
  E('Push ups'), E('Supinated pull-ups (chin-ups)'),
  E('Pec deck / machine fly'), E('Biceps curls'), E('Hanging abs on the bar'),
]);
const stretching = () => S('Stretching', C.stretch, [E('Hamstrings'), E('Quads'), E('Hip flexors')]);
const jumpTesting = () => S('Jump Testing', C.jump, [E('Max approach jumps - full effort')]);
const noy = () => S('Practice with Noy', C.noy, [
  { type: 'exercise', exerciseId: 'practice-with-noy', name: 'Practice with Noy', sets: '', reps: '', load: '-', rest: '-', note: '', weighted: false, logSets: 0 },
]);

const day = (title, subtitle, tip, accent, morning, evening) => ({ title, subtitle, tip, accent, morning, evening });
const ACC = ['#fb923c', '#a78bfa', '#f87171', '#facc15', '#60a5fa', '#2dd4bf', '#f472b6'];
const LEGTIP = 'Give the explosive block full intent - rest the full 2 min.';

export function starterPlan() {
  return {
    version: 1,
    days: [
      day('Legs - Strength + Power', '', LEGTIP, ACC[0], [morningRoutine(), abs()], [warm2(), explosive(), strengthening()]),
      day('Easy Plyometrics', '', 'Keep the plyo light and quick - quality over quantity.', ACC[1], [morningRoutine(), warm1(), plyo(3), abs()], []),
      day('Rest', '', 'Recover - an easy walk is great.', ACC[2], [], []),
      day('Legs - Strength + Power', '', LEGTIP, ACC[3], [morningRoutine(true), warm2(), explosive(), strengthening()], []),
      day('Rest', '', 'Recover - an easy walk is great.', ACC[4], [], []),
      day('Rest + Stretching', '', 'Easy stretching only - let the body recover.', ACC[5], [morningRoutine(true)], [stretching()]),
      day('Jump Testing', '+ Easy Plyometrics', '1 set of each plyo as the primer, then the full effort jumps, then the other 2 plyo sets.', ACC[6], [],
        [warm1(), plyo(1, 'Easy Plyometrics - 1 set before the jumps'), jumpTesting(), plyo(2, 'Easy Plyometrics - last 2 sets after the jumps')]),
    ],
  };
}

export function ownerPlan() {
  const UPTIP = 'Warm up the shoulders before the bench press. Use the rest between sets for the deep squat and hip opener.';
  return {
    version: 1,
    days: [
      day('Legs - Strength + Power', '+ Shoulder Rehab Day 1', 'Shoulder rehab: 3 rounds as a circuit. Evening: give the explosive block full intent - rest the full 2 min.', ACC[0],
        [myMorning(), rehabDay1()], [warm2(true), explosive(true)]),
      day('Easy Plyo + Practice with Noy', 'Evening practice with Noy', 'Morning: keep the plyo light. Evening: practice with Noy.', ACC[1],
        [myMorning(), rehabDay1(), warm1(true), plyo(3)], [noy()]),
      day('Upper Body (Push + Pull)', '+ Knee Strengthening Day 1', UPTIP, ACC[2], [kneeDay1(), strengthening(true)], [upper()]),
      day('Legs - Strength + Power', '+ Shoulder Rehab Day 2', 'Morning: give the explosive block full intent - rest the full 2 min. Evening shoulder rehab: 3 rounds as a circuit.', ACC[3],
        [myMorning(), warm2(true), explosive(true)], [rehabDay2()]),
      day('Upper Body (Push + Pull)', '+ Knee Strengthening Day 2', UPTIP, ACC[4], [kneeDay2(), strengthening(true)], [upper()]),
      day('Rest', 'Shoulder Rehab Day 1 + stretching', 'Shoulder rehab Day 1: 3 rounds as a circuit. Evening: easy stretching only - let the body recover.', ACC[5],
        [myMorning(), rehabDay1()], [stretching()]),
      day('Jump Testing + Upper Body', '+ Easy Plyometrics', '1 set of each easy plyo as the primer, then the full effort jumps with full rest, then the other 2 plyo sets, then the upper body.', ACC[6], [kneeDay1()],
        [warm1(true), plyo(1, 'Easy Plyometrics - 1 set before the jumps'), jumpTesting(), plyo(2, 'Easy Plyometrics - last 2 sets after the jumps'), upper()]),
    ],
  };
}

export const SECTION_PALETTE = ['#38bdf8', '#facc15', '#fb923c', '#4ade80', '#f472b6', '#a78bfa', '#22d3ee', '#f87171', '#2dd4bf', '#c4b5fd'];
