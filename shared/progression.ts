import type { LogStyle } from './exercises';

export type LoggedSet = { weight: number | null; reps: number };

export type Suggestion = {
  weight: number | null;
  reason: 'first_time' | 'repeat' | 'step_up' | 'hold';
};

/**
 * What to load next time, from the sets done last time.
 * Every set at the top of the range → step up (or step assistance down).
 */
export function suggestNext(
  last: LoggedSet[],
  repsTop: number | null,
  log: LogStyle,
  step: number,
): Suggestion {
  if (last.length === 0) return { weight: null, reason: 'first_time' };
  // 0 kg means "not entered" (an early bug saved 0 for every set), so ignore it.
  const weights = last.map((s) => s.weight).filter((w): w is number => w != null && w > 0);
  const weight = weights.length ? weights[weights.length - 1] : null;
  if (weight == null && (log === 'weight' || log === 'assist')) return { weight: null, reason: 'first_time' };
  if (weight == null || repsTop == null) return { weight, reason: 'repeat' };

  const allTop = last.every((s) => s.reps >= repsTop);
  if (!allTop) return { weight, reason: 'hold' };

  if (log === 'assist') {
    return { weight: Math.max(0, roundTo(weight - step, step)), reason: 'step_up' };
  }
  return { weight: roundTo(weight + step, step), reason: 'step_up' };
}

function roundTo(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

export function suggestionLine(s: Suggestion, log: LogStyle): string | null {
  if (s.reason === 'step_up') {
    return log === 'assist'
      ? `You hit every rep last time. Drop assistance to ${fmtKg(s.weight)}.`
      : `You hit every rep last time. Try ${fmtKg(s.weight)}.`;
  }
  if (s.reason === 'hold') return `Same weight as last time: ${fmtKg(s.weight)}. Chase the top of the range.`;
  if (s.reason === 'first_time') return 'First time: pick a weight you could lift 3 more reps with.';
  return null;
}

export function fmtKg(kg: number | null): string {
  if (kg == null) return '—';
  return `${Number.isInteger(kg) ? kg : kg.toFixed(1)} kg`;
}
