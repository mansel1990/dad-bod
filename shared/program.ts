/**
 * The weekly programme. This file is the only copy: the app reads it,
 * and synced logs refer to its day keys and exercise ids.
 */
export const PROGRAM_VERSION = 1;

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export type Item = {
  ex: string;
  /** Working sets. Warm-up and stretch items usually have one. */
  sets?: number;
  /** Rep range, or a single count. */
  reps?: [number, number] | number;
  /** Hold or duration in seconds. */
  seconds?: number;
  perSide?: boolean;
  /** Rest after each set, in seconds. */
  rest?: number;
  /** Items sharing a superset label are done back to back. */
  superset?: string;
  note?: string;
};

export type BlockKind = 'warmup' | 'main' | 'finisher' | 'cooldown';

export type Block = {
  kind: BlockKind;
  title: string;
  minutes: number;
  items: Item[];
};

export type Day = {
  key: DayKey;
  type: 'gym' | 'rest' | 'cricket';
  title: string;
  /** One line under the title. */
  why: string;
  blocks: Block[];
};

const cooldown: Block = {
  kind: 'cooldown',
  title: 'Cooldown',
  minutes: 10,
  items: [
    { ex: 'bike', seconds: 150, note: 'Or an easy walk' },
    { ex: 'hip_flexor_stretch', seconds: 40, perSide: true },
    { ex: 'quad_stretch', seconds: 30, perSide: true },
    { ex: 'hamstring_stretch', seconds: 40, perSide: true },
    { ex: 'figure4_stretch', seconds: 40, perSide: true },
    { ex: 'calf_stretch', seconds: 30, perSide: true },
    { ex: 'chest_stretch', seconds: 30 },
    { ex: 'lat_stretch', seconds: 30 },
    { ex: 'childs_pose', seconds: 60, note: 'Slow breathing' },
  ],
};

export const week: Record<DayKey, Day> = {
  mon: {
    key: 'mon',
    type: 'gym',
    title: 'Upper body + core',
    why: 'Legs recover from the weekend. Upper body is fresh.',
    blocks: [
      {
        kind: 'warmup', title: 'Warm-up', minutes: 12, items: [
          { ex: 'bike', seconds: 300 },
          { ex: 'cat_cow', reps: 8 },
          { ex: 'open_book', reps: 6, perSide: true },
          { ex: 'arm_circles', reps: 10, note: 'Each direction' },
          { ex: 'band_pull_apart', reps: 15 },
          { ex: 'scap_pushup', reps: 10 },
        ],
      },
      {
        kind: 'main', title: 'Main', minutes: 45, items: [
          { ex: 'db_bench', sets: 3, reps: [8, 10], rest: 90, note: 'Or the chest press machine' },
          { ex: 'lat_pulldown', sets: 3, reps: [8, 10], rest: 90 },
          { ex: 'cable_row', sets: 3, reps: [10, 10], rest: 75 },
          { ex: 'db_shoulder_press', sets: 2, reps: [10, 10], rest: 75, note: 'Or the shoulder press machine' },
          { ex: 'face_pull', sets: 2, reps: [15, 15], rest: 0, superset: 'A' },
          { ex: 'cable_ext_rotation', sets: 2, reps: [12, 12], perSide: true, rest: 60, superset: 'A' },
          { ex: 'pallof_press', sets: 2, reps: [10, 10], perSide: true, rest: 0, superset: 'B' },
          { ex: 'dead_bug', sets: 2, reps: [8, 8], perSide: true, rest: 45, superset: 'B' },
        ],
      },
      {
        kind: 'finisher', title: 'Finisher', minutes: 5, items: [
          { ex: 'bike', seconds: 300, note: 'Easy. Helps the knees recover from the weekend.' },
        ],
      },
      cooldown,
    ],
  },
  tue: {
    key: 'tue',
    type: 'gym',
    title: 'Lower body',
    why: 'Hardest leg day, with the most time to recover before the weekend.',
    blocks: [
      {
        kind: 'warmup', title: 'Warm-up', minutes: 15, items: [
          { ex: 'bike', seconds: 300 },
          { ex: 'glute_bridge', sets: 2, reps: 12 },
          { ex: 'band_side_walk', sets: 2, reps: 10, note: 'Steps each way' },
          { ex: 'leg_swings', reps: 10, note: 'Front-back and side-side, each leg' },
          { ex: 'box_squat_bw', reps: 10 },
          { ex: 'wall_sit', sets: 3, seconds: 40 },
        ],
      },
      {
        kind: 'main', title: 'Main', minutes: 45, items: [
          { ex: 'goblet_box_squat', sets: 3, reps: [10, 10], rest: 90, note: 'Tap the bench at 90°' },
          { ex: 'rdl', sets: 3, reps: [8, 8], rest: 90, note: 'Dumbbells or barbell' },
          { ex: 'split_squat', sets: 2, reps: [8, 8], perSide: true, rest: 75, note: 'Front shin vertical. Stop if the knee complains.' },
          { ex: 'leg_curl', sets: 3, reps: [10, 12], rest: 60 },
          { ex: 'leg_extension', sets: 2, reps: [15, 15], rest: 45, note: 'Light. Pause 1 second at the top.' },
          { ex: 'calf_raise', sets: 3, reps: [12, 15], rest: 45, note: 'Slow on the way down' },
          { ex: 'side_plank', sets: 2, seconds: 30, perSide: true, rest: 30 },
        ],
      },
      {
        kind: 'finisher', title: 'Finisher', minutes: 5, items: [
          { ex: 'bike', seconds: 300, note: 'Easy' },
        ],
      },
      cooldown,
    ],
  },
  wed: {
    key: 'wed',
    type: 'rest',
    title: 'Rest day',
    why: 'Muscles grow on rest days. A 20–30 minute walk is a bonus.',
    blocks: [],
  },
  thu: {
    key: 'thu',
    type: 'gym',
    title: 'Full body + power',
    why: 'Rotation and power for batting and bowling.',
    blocks: [
      {
        kind: 'warmup', title: 'Warm-up', minutes: 12, items: [
          { ex: 'bike', seconds: 300 },
          { ex: 'worlds_greatest', reps: 5, perSide: true },
          { ex: 'band_side_walk', reps: 10, note: 'Steps each way' },
          { ex: 'band_pull_apart', reps: 15 },
          { ex: 'cable_woodchop', reps: 8, perSide: true, note: 'Light' },
        ],
      },
      {
        kind: 'main', title: 'Main', minutes: 45, items: [
          { ex: 'cable_woodchop', sets: 3, reps: [6, 6], perSide: true, rest: 75, note: 'Explosive. First, while you\'re fresh.' },
          { ex: 'inverted_row', sets: 3, reps: [6, 8], rest: 90, note: 'Or band-assisted pull-ups on the high bar' },
          { ex: 'push_up', sets: 3, note: 'Stop 2–3 reps before you can\'t do another', rest: 75 },
          { ex: 'hip_thrust', sets: 3, reps: [10, 10], rest: 90, note: 'Back against the bench' },
          { ex: 'chest_supported_row', sets: 2, reps: [10, 10], rest: 60 },
          { ex: 'lateral_raise', sets: 2, reps: [12, 15], rest: 45 },
          { ex: 'plank', sets: 2, seconds: 40, rest: 45 },
        ],
      },
      {
        kind: 'finisher', title: 'Finisher', minutes: 5, items: [
          { ex: 'bike', seconds: 300, note: 'Easy spin to cool the legs down' },
        ],
      },
      cooldown,
    ],
  },
  fri: {
    key: 'fri',
    type: 'gym',
    title: 'Core + mobility',
    why: 'Your cardio is already good, so Friday builds core and keeps the legs fresh for the weekend.',
    blocks: [
      {
        kind: 'warmup', title: 'Warm-up', minutes: 5, items: [
          { ex: 'bike', seconds: 300, note: 'Easy, or a brisk walk' },
        ],
      },
      {
        kind: 'main', title: 'Core', minutes: 20, items: [
          { ex: 'push_up', sets: 2, note: 'Stop 2–3 reps before you can\'t do another', rest: 60 },
          { ex: 'plank', sets: 2, seconds: 40, rest: 45 },
          { ex: 'side_plank', sets: 2, seconds: 30, perSide: true, rest: 30 },
          { ex: 'dead_bug', sets: 2, reps: [8, 8], perSide: true, rest: 45 },
          { ex: 'wall_sit', sets: 3, seconds: 30, rest: 45, note: 'Keeps the knee tendon happy' },
        ],
      },
      {
        kind: 'cooldown', title: 'Mobility', minutes: 18, items: [
          { ex: 'hip_90_90', seconds: 60, perSide: true },
          { ex: 'couch_stretch', seconds: 45, perSide: true },
          { ex: 'hamstring_stretch', seconds: 45, perSide: true },
          { ex: 'thoracic_rotation', reps: 8, perSide: true },
          { ex: 'ankle_rock', reps: 10, perSide: true },
          { ex: 'foam_roll', seconds: 180 },
        ],
      },
    ],
  },
  sat: { key: 'sat', type: 'cricket', title: 'Cricket', why: 'Game day. Log your overs afterwards.', blocks: [] },
  sun: { key: 'sun', type: 'cricket', title: 'Cricket', why: 'Game day. Log your overs afterwards.', blocks: [] },
};

export function totalMinutes(day: Day): number {
  return day.blocks.reduce((sum, block) => sum + block.minutes, 0);
}

export function isLoggedItem(item: Item): boolean {
  return (item.sets ?? 0) > 0;
}
