import { describe, expect, it } from 'vitest';
import { exercises } from './exercises';
import { exerciseSteps } from './exerciseSteps';
import { DAY_KEYS, week } from './program';
import { suggestNext } from './progression';
import { dayKeyFor, effectiveSets, repsLabel, trainingWeek, weekendFor } from './schedule';

describe('program', () => {
  it('only uses known exercises, and every swap exists', () => {
    for (const key of DAY_KEYS) {
      for (const block of week[key].blocks) {
        for (const item of block.items) expect(exercises[item.ex], item.ex).toBeDefined();
      }
    }
    for (const ex of Object.values(exercises)) {
      for (const swap of ex.swaps ?? []) expect(exercises[swap], `${ex.id} → ${swap}`).toBeDefined();
    }
  });

  it('only has steps for known exercises', () => {
    for (const id of Object.keys(exerciseSteps)) expect(exercises[id], id).toBeDefined();
  });

  it('has four gym days', () => {
    expect(DAY_KEYS.filter((k) => week[k].type === 'gym')).toEqual(['mon', 'tue', 'thu', 'fri']);
  });
});

describe('schedule', () => {
  it('maps dates to day keys', () => {
    expect(dayKeyFor(new Date(2026, 11, 7))).toBe('mon');
    expect(dayKeyFor(new Date(2026, 11, 13))).toBe('sun');
  });

  it('counts training weeks from the Monday of the start week', () => {
    expect(trainingWeek('2026-12-07', new Date(2026, 11, 7))).toBe(1);
    expect(trainingWeek('2026-12-09', new Date(2026, 11, 14))).toBe(2);
    expect(trainingWeek('2026-12-07', new Date(2026, 11, 21))).toBe(3);
  });

  it('caps sets at 2 in weeks 1–2', () => {
    expect(effectiveSets({ ex: 'db_bench', sets: 3 }, 1)).toBe(2);
    expect(effectiveSets({ ex: 'db_bench', sets: 3 }, 3)).toBe(3);
  });

  it('finds the weekend on Sunday and Monday only', () => {
    expect(weekendFor(new Date(2026, 11, 13))).toEqual(['2026-12-12', '2026-12-13']);
    expect(weekendFor(new Date(2026, 11, 14))).toEqual(['2026-12-12', '2026-12-13']);
    expect(weekendFor(new Date(2026, 11, 15))).toBeNull();
  });

  it('labels reps', () => {
    expect(repsLabel({ ex: 'db_bench', sets: 3, reps: [8, 10] })).toBe('3 × 8–10');
    expect(repsLabel({ ex: 'plank', sets: 2, seconds: 40 })).toBe('2 × 40s');
    expect(repsLabel({ ex: 'bike', seconds: 300 })).toBe('5 min');
  });
});

describe('progression', () => {
  it('steps up when every set hits the top', () => {
    expect(suggestNext([{ weight: 10, reps: 10 }, { weight: 10, reps: 10 }], 10, 'weight', 2.5))
      .toEqual({ weight: 12.5, reason: 'step_up' });
  });
  it('holds when a set falls short', () => {
    expect(suggestNext([{ weight: 10, reps: 10 }, { weight: 10, reps: 8 }], 10, 'weight', 2.5))
      .toEqual({ weight: 10, reason: 'hold' });
  });
  it('lowers assistance for assisted pull-ups', () => {
    expect(suggestNext([{ weight: 30, reps: 8 }, { weight: 30, reps: 8 }], 8, 'assist', 5))
      .toEqual({ weight: 25, reason: 'step_up' });
  });
  it('treats 0 kg as not entered', () => {
    expect(suggestNext([{ weight: 0, reps: 10 }, { weight: 0, reps: 10 }], 10, 'weight', 2.5).reason).toBe('first_time');
  });
  it('has nothing to suggest the first time', () => {
    expect(suggestNext([], 10, 'weight', 2.5).reason).toBe('first_time');
  });
});
