/**
 * Every exercise the programme uses. `mwQuery` is the MuscleWiki search
 * text the API uses to find a demo video (see docs/PRD.md).
 */
export type ExerciseKind = 'warmup' | 'strength' | 'core' | 'power' | 'cardio' | 'mobility' | 'stretch';

/** How a set is logged. */
export type LogStyle =
  | 'weight'      // kg × reps
  | 'assist'      // assistance kg × reps (lower is better)
  | 'bodyweight'  // reps only
  | 'time'        // seconds held or minutes done
  | 'check';      // just tick it off

export type Exercise = {
  id: string;
  name: string;
  kind: ExerciseKind;
  log: LogStyle;
  /** Two or three short form cues. */
  cues: string[];
  breathing: string;
  /** Extra note shown because of the knee. */
  kneeNote?: string;
  /** Knee-friendlier or equipment-free alternatives. */
  swaps?: string[];
  /** kg added when every set hits the top of the range. */
  step?: number;
  mwQuery?: string;
};

const list: Exercise[] = [
  // Warm-up and cardio
  { id: 'bike', name: 'Stationary bike', kind: 'cardio', log: 'time', swaps: ['elliptical'], cues: ['Seat at hip height', 'Smooth, easy pace you can talk at'], breathing: 'Breathe through the nose if you can. Easy pace.', mwQuery: 'stationary bike' },
  { id: 'elliptical', name: 'Elliptical', kind: 'cardio', log: 'time', cues: ['Upright posture, light grip', 'Smooth, steady rhythm'], breathing: 'Steady, conversational breathing.', swaps: ['bike'], mwQuery: 'elliptical' },
  { id: 'incline_walk', name: 'Incline treadmill walk', kind: 'cardio', log: 'time', cues: ['Incline 6–10%, speed you can talk at', 'Don\'t hold the rails'], breathing: 'Steady, conversational breathing.', swaps: ['elliptical', 'bike'], mwQuery: 'incline treadmill walk' },
  { id: 'walk', name: 'Easy walk', kind: 'cardio', log: 'time', cues: ['Relaxed pace', 'Loosen shoulders and hips'], breathing: 'Relaxed breathing.' },
  { id: 'cat_cow', name: 'Cat-cow', kind: 'warmup', log: 'check', cues: ['On hands and knees', 'Round the back, then arch it, slowly'], breathing: 'Inhale as you arch, exhale as you round.', mwQuery: 'cat cow' },
  { id: 'open_book', name: 'Open-book rotation', kind: 'warmup', log: 'check', cues: ['Lie on your side, knees bent', 'Open the top arm across, eyes follow the hand'], breathing: 'Exhale as you open, inhale as you return.', mwQuery: 'open book' },
  { id: 'arm_circles', name: 'Arm circles', kind: 'warmup', log: 'check', cues: ['Small to big circles', 'Both directions'], breathing: 'Breathe normally.', mwQuery: 'arm circles' },
  { id: 'band_pull_apart', name: 'Band pull-apart', kind: 'warmup', log: 'check', cues: ['Arms straight at chest height', 'Squeeze the shoulder blades together'], breathing: 'Exhale as you pull apart, inhale as you return.', mwQuery: 'band pull apart' },
  { id: 'scap_pushup', name: 'Scapular push-up', kind: 'warmup', log: 'check', cues: ['Plank position, arms locked', 'Let the chest sink, then push the floor away'], breathing: 'Exhale as you push away.', mwQuery: 'scapular push up' },
  { id: 'glute_bridge', name: 'Glute bridge', kind: 'warmup', log: 'check', cues: ['Feet flat, hip-width', 'Squeeze glutes, ribs down at the top'], breathing: 'Exhale as you lift, inhale as you lower.', mwQuery: 'glute bridge' },
  { id: 'band_side_walk', name: 'Banded side walk', kind: 'warmup', log: 'check', cues: ['Band above the knees', 'Small steps, knees pushed out'], breathing: 'Breathe normally, stay braced.', mwQuery: 'banded lateral walk' },
  { id: 'leg_swings', name: 'Leg swings', kind: 'warmup', log: 'check', cues: ['Hold a rail', 'Front-to-back, then side-to-side'], breathing: 'Breathe normally.', mwQuery: 'leg swings' },
  { id: 'box_squat_bw', name: 'Bodyweight box squat', kind: 'warmup', log: 'check', cues: ['Sit back to a bench', 'Knees track over the toes'], breathing: 'Inhale down, exhale up.', mwQuery: 'box squat' },
  { id: 'wall_sit', name: 'Wall sit hold', kind: 'warmup', log: 'time', cues: ['Back flat on the wall', 'Knees about 60–90°, only as deep as feels okay'], breathing: 'Slow, steady breathing. Never hold your breath.', kneeNote: 'Long holds like this usually ease a sore knee. Go shallower if it hurts more than 3/10.', mwQuery: 'wall sit' },
  { id: 'worlds_greatest', name: 'World\'s greatest stretch', kind: 'warmup', log: 'check', cues: ['Long lunge, hand inside the front foot', 'Rotate and reach to the ceiling'], breathing: 'Exhale as you rotate open.', mwQuery: 'worlds greatest stretch' },

  // Upper
  { id: 'db_bench', name: 'Dumbbell bench press', kind: 'strength', log: 'weight', step: 2.5, swaps: ['machine_chest_press'], cues: ['Shoulder blades pinned back', 'Lower to chest level, elbows about 45°'], breathing: 'Inhale as you lower, exhale as you press.', mwQuery: 'dumbbell bench press' },
  { id: 'lat_pulldown', name: 'Lat pulldown', kind: 'strength', log: 'weight', step: 2.5, swaps: ['band_pullup'], cues: ['Pull to the upper chest', 'Don\'t swing back'], breathing: 'Exhale as you pull, inhale as you return.', mwQuery: 'lat pulldown' },
  { id: 'cable_row', name: 'Seated cable row', kind: 'strength', log: 'weight', step: 2.5, cues: ['Tall chest', 'Elbows back, squeeze the shoulder blades'], breathing: 'Exhale as you pull, inhale as you return.', mwQuery: 'seated cable row' },
  { id: 'db_shoulder_press', name: 'Seated dumbbell shoulder press', kind: 'strength', log: 'weight', step: 1, swaps: ['machine_shoulder_press'], cues: ['Back against the bench', 'Press up, not forward'], breathing: 'Exhale as you press, inhale as you lower.', mwQuery: 'seated dumbbell shoulder press' },
  { id: 'face_pull', name: 'Face pull', kind: 'strength', log: 'weight', step: 2.5, cues: ['Rope at face height', 'Pull to the ears, thumbs back'], breathing: 'Exhale as you pull.', mwQuery: 'face pull' },
  { id: 'cable_ext_rotation', name: 'Cable external rotation', kind: 'strength', log: 'weight', step: 1, cues: ['Elbow tucked at your side', 'Rotate out slowly, control back'], breathing: 'Exhale as you rotate out.', mwQuery: 'cable external rotation' },
  { id: 'band_pullup', name: 'Band-assisted pull-up', kind: 'strength', log: 'bodyweight', cues: ['Band looped on the high bar, under one knee or foot', 'Full hang, then chest to the bar'], breathing: 'Exhale as you pull, inhale as you lower.', swaps: ['lat_pulldown'], mwQuery: 'band assisted pull up' },
  { id: 'inverted_row', name: 'Smith machine inverted row', kind: 'strength', log: 'bodyweight', cues: ['Bar at hip height, heels on the floor, body straight', 'Pull your chest to the bar, squeeze the shoulder blades'], breathing: 'Exhale as you pull, inhale as you lower.', swaps: ['band_pullup'], mwQuery: 'inverted row' },
  { id: 'machine_chest_press', name: 'Chest press machine', kind: 'strength', log: 'weight', step: 2.5, cues: ['Handles at mid-chest', 'Press out, don\'t lock the elbows hard'], breathing: 'Exhale as you press, inhale as you return.', swaps: ['db_bench'], mwQuery: 'machine chest press' },
  { id: 'machine_shoulder_press', name: 'Shoulder press machine', kind: 'strength', log: 'weight', step: 2.5, cues: ['Back flat on the pad', 'Press up, not forward'], breathing: 'Exhale as you press, inhale as you lower.', swaps: ['db_shoulder_press'], mwQuery: 'machine shoulder press' },
  { id: 'push_up', name: 'Push-up', kind: 'strength', log: 'bodyweight', cues: ['Body in one straight line', 'Chest to a fist height off the floor'], breathing: 'Inhale going down, exhale pushing up.', mwQuery: 'push up' },
  { id: 'chest_supported_row', name: 'Chest-supported dumbbell row', kind: 'strength', log: 'weight', step: 2.5, cues: ['Chest on an incline bench', 'Elbows drive back'], breathing: 'Exhale as you pull, inhale as you lower.', mwQuery: 'chest supported row' },
  { id: 'lateral_raise', name: 'Lateral raise', kind: 'strength', log: 'weight', step: 1, cues: ['Slight bend in the elbows', 'Lift to shoulder height, no swinging'], breathing: 'Exhale as you lift, inhale as you lower.', mwQuery: 'dumbbell lateral raise' },

  // Core and power
  { id: 'plank', name: 'Plank', kind: 'core', log: 'time', cues: ['Elbows under shoulders', 'Squeeze glutes, ribs down'], breathing: 'Slow, steady breathing. Never hold your breath.', mwQuery: 'forearm plank' },
  { id: 'side_plank', name: 'Side plank', kind: 'core', log: 'time', cues: ['Elbow under the shoulder', 'Hips high, body straight'], breathing: 'Slow, steady breathing.', mwQuery: 'side plank' },
  { id: 'pallof_press', name: 'Pallof press', kind: 'core', log: 'weight', step: 1, cues: ['Stand side-on to the cable', 'Press straight out, don\'t let it turn you'], breathing: 'Exhale as you press out.', mwQuery: 'pallof press' },
  { id: 'dead_bug', name: 'Dead bug', kind: 'core', log: 'bodyweight', cues: ['Lower back pressed into the floor', 'Opposite arm and leg reach out slowly'], breathing: 'Exhale as you reach out, inhale back.', mwQuery: 'dead bug' },
  { id: 'cable_woodchop', name: 'Cable woodchop', kind: 'power', log: 'weight', step: 2.5, cues: ['High to low, arms long', 'Turn from the hips, pivot the back foot', 'Explosive on the way down, controlled on the way back'], breathing: 'Sharp exhale as you chop.', mwQuery: 'cable woodchopper' },

  // Lower
  { id: 'goblet_box_squat', name: 'Dumbbell goblet box squat', kind: 'strength', log: 'weight', step: 2, cues: ['Hold one dumbbell upright at your chest', 'Sit back to tap the bench at about 90°, torso upright', 'Knees track over the toes, don\'t let them drift far forward'], breathing: 'Inhale as you sit back, exhale as you stand.', kneeNote: 'Slow and controlled. The bench keeps the depth knee-friendly.', swaps: ['glute_bridge'], mwQuery: 'goblet box squat' },
  { id: 'leg_extension', name: 'Leg extension machine', kind: 'strength', log: 'weight', step: 2.5, cues: ['Light weight', 'Pause 1 second at the top and squeeze', 'Slow on the way down'], breathing: 'Exhale as you straighten, inhale as you lower.', kneeNote: 'Keep it light. Heavy leg extensions can irritate the knee early on. If it hurts, only do the top third of the movement.', swaps: ['band_knee_ext'], mwQuery: 'leg extension' },
  { id: 'rdl', name: 'Romanian deadlift', kind: 'strength', log: 'weight', step: 2.5, cues: ['Soft knees, push the hips back', 'Weights slide down the thighs, flat back'], breathing: 'Breathe in and brace before each rep, exhale at the top.', mwQuery: 'dumbbell romanian deadlift' },
  { id: 'split_squat', name: 'Split squat (short range)', kind: 'strength', log: 'weight', step: 1, cues: ['Long stance, torso tall', 'Go only as low as the knee is happy'], breathing: 'Inhale down, exhale up.', kneeNote: 'Stop if the knee complains. Skip it on a bad day.', swaps: ['glute_bridge'], mwQuery: 'split squat' },
  { id: 'leg_curl', name: 'Leg curl', kind: 'strength', log: 'weight', step: 2.5, cues: ['Hips stay down on the pad', 'Slow on the way back'], breathing: 'Exhale as you curl, inhale as you return.', mwQuery: 'lying leg curl' },
  { id: 'band_knee_ext', name: 'Band knee extension', kind: 'strength', log: 'bodyweight', cues: ['Band behind the knee, slightly bent', 'Straighten the leg and squeeze the thigh'], breathing: 'Exhale as you straighten.', kneeNote: 'This strengthens the muscle that protects the knee.', mwQuery: 'terminal knee extension' },
  { id: 'calf_raise', name: 'Standing calf raise (dumbbells)', kind: 'strength', log: 'weight', step: 2.5, cues: ['All the way up', 'Three seconds down'], breathing: 'Exhale up, inhale down.', mwQuery: 'standing calf raise' },
  { id: 'hip_thrust', name: 'Dumbbell hip thrust', kind: 'strength', log: 'weight', step: 2.5, cues: ['Upper back against the bench, dumbbell on the hips', 'Chin tucked, squeeze at the top'], breathing: 'Breathe in and brace, exhale as you drive up.', mwQuery: 'barbell hip thrust' },

  // Cooldown and mobility
  { id: 'hip_flexor_stretch', name: 'Hip flexor stretch', kind: 'stretch', log: 'check', cues: ['Half-kneeling', 'Tuck the pelvis, shift forward gently'], breathing: 'Long, slow exhales.', mwQuery: 'hip flexor stretch' },
  { id: 'quad_stretch', name: 'Quad stretch (gentle)', kind: 'stretch', log: 'check', cues: ['Hold the ankle, knees together', 'Gentle pull, no pain'], breathing: 'Long, slow exhales.', mwQuery: 'standing quad stretch' },
  { id: 'hamstring_stretch', name: 'Hamstring stretch', kind: 'stretch', log: 'check', cues: ['Leg straight on a low step', 'Hinge forward with a flat back'], breathing: 'Long, slow exhales.', mwQuery: 'hamstring stretch' },
  { id: 'figure4_stretch', name: 'Figure-4 glute stretch', kind: 'stretch', log: 'check', cues: ['Ankle over the opposite knee', 'Pull the bottom leg in'], breathing: 'Long, slow exhales.', mwQuery: 'figure four stretch' },
  { id: 'calf_stretch', name: 'Calf stretch', kind: 'stretch', log: 'check', cues: ['Hands on a wall, back leg straight', 'Heel down'], breathing: 'Long, slow exhales.', mwQuery: 'calf stretch' },
  { id: 'chest_stretch', name: 'Doorway chest stretch', kind: 'stretch', log: 'check', cues: ['Forearm on the door frame', 'Step through gently'], breathing: 'Long, slow exhales.', mwQuery: 'doorway chest stretch' },
  { id: 'lat_stretch', name: 'Lat stretch', kind: 'stretch', log: 'check', cues: ['Hang from the high Smith bar, or kneel with arms on a bench', 'Sink the chest down'], breathing: 'Long, slow exhales.', mwQuery: 'lat stretch' },
  { id: 'childs_pose', name: 'Child\'s pose', kind: 'stretch', log: 'time', cues: ['Knees wide, hips to heels', 'Arms long'], breathing: 'Four seconds in, six seconds out.', mwQuery: 'childs pose' },
  { id: 'hip_90_90', name: '90/90 hip stretch', kind: 'mobility', log: 'check', cues: ['Both knees bent at 90°', 'Tall chest, lean over the front shin'], breathing: 'Long, slow exhales.', mwQuery: '90 90 hip stretch' },
  { id: 'couch_stretch', name: 'Couch stretch (gentle)', kind: 'mobility', log: 'check', cues: ['Back shin up a bench or wall', 'Squeeze the glute, stay upright'], breathing: 'Long, slow exhales.', kneeNote: 'Pad the knee and keep it gentle.', mwQuery: 'couch stretch' },
  { id: 'thoracic_rotation', name: 'Thoracic rotation', kind: 'mobility', log: 'check', cues: ['On hands and knees, hand behind the head', 'Rotate the elbow up to the ceiling'], breathing: 'Exhale as you rotate.', mwQuery: 'thoracic rotation' },
  { id: 'ankle_rock', name: 'Ankle rock', kind: 'mobility', log: 'check', cues: ['Half-kneeling', 'Knee drives over the toes, heel down'], breathing: 'Breathe normally.', mwQuery: 'ankle mobility' },
  { id: 'foam_roll', name: 'Foam roll quads and calves', kind: 'mobility', log: 'check', cues: ['Slow passes', 'Pause on tight spots, skip the kneecap'], breathing: 'Slow breaths, relax into it.', mwQuery: 'foam roll quads' },
];

export const exercises: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]));

export function exercise(id: string): Exercise {
  const found = exercises[id];
  if (!found) throw new Error(`Unknown exercise: ${id}`);
  return found;
}

/** Fallback when there is no demo video yet. */
export function demoSearchUrl(ex: Exercise): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} proper form`)}`;
}
