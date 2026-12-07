import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { exercise as getExercise } from '../../../../shared/exercises';
import { isLoggedItem, week, type Block, type DayKey, type Item } from '../../../../shared/program';
import { fmtKg, suggestNext, suggestionLine } from '../../../../shared/progression';
import { effectiveSets, repsLabel, trainingWeek } from '../../../../shared/schedule';
import { Demo, HowTo } from '../../../src/Demo';
import {
  deleteSet,
  finishSession,
  lastTimeSets,
  loadProfile,
  logSet,
  openSession,
  setsInSession,
  updateSet,
  type SessionRow,
  type SetRow,
} from '../../../src/db/repo';
import { refreshFollowUp } from '../../../src/notifications';
import { useSession } from '../../../src/session';
import { syncSoon } from '../../../src/sync';
import { fonts, usePalette } from '../../../src/theme';
import { Body, Card, H1, H2, Icon, Kicker, Label, MainButton, Muted, Pill, Row, Scale, Screen, Stepper, TextButton, tap } from '../../../src/ui';

type Step = { block: Block; item: Item };

function useCountdown(endsAt: number | null): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return undefined;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [endsAt]);
  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Workout() {
  const { day: dayParam } = useLocalSearchParams<{ day: DayKey }>();
  const day = week[dayParam ?? 'mon'];
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();

  const steps = useMemo<Step[]>(() => day.blocks.flatMap((block) => block.items.map((item) => ({ block, item }))), [day]);
  const [index, setIndex] = useState(0);
  const [session, setSession] = useState<SessionRow | null>(null);
  const [sets, setSets] = useState<SetRow[]>([]);
  const [weekNo, setWeekNo] = useState(1);
  const [swaps, setSwaps] = useState<Record<number, string>>({});
  const [finishing, setFinishing] = useState(false);
  const [effort, setEffort] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<SetRow | null>(null);

  // Set inputs, prefilled from last time.
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [lastLine, setLastLine] = useState<string | null>(null);

  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [timerDone, setTimerDone] = useState(false);
  const rest = useCountdown(restEndsAt);
  const timer = useCountdown(timerEndsAt);

  const step = steps[index];
  const ex = getExercise(swaps[index] ?? step.item.ex);
  const logged = isLoggedItem(step.item);
  const target = logged ? effectiveSets(step.item, weekNo) : 0;
  const mine = sets.filter((s) => s.exercise_id === ex.id && stepOwns(steps, index, s, sets, ex.id));
  const doneSets = mine.length;
  const repsTop = Array.isArray(step.item.reps) ? step.item.reps[1] : typeof step.item.reps === 'number' ? step.item.reps : null;
  const isTimed = Boolean(step.item.seconds);

  useEffect(() => {
    (async () => {
      const s = await openSession(db, day.key);
      setSession(s);
      setSets(await setsInSession(db, s.id));
      const profile = await loadProfile(db);
      if (profile) setWeekNo(trainingWeek(profile.program_start, new Date()));
    })().catch(() => {});
  }, [db, day.key]);

  // Prefill when the exercise changes.
  useEffect(() => {
    if (!session) return;
    let active = true;
    setTimerEndsAt(null);
    setTimerDone(false);
    setEditing(null);
    (async () => {
      const last = await lastTimeSets(db, ex.id, session.id);
      if (!active) return;
      const suggestion = suggestNext(
        last.map((s) => ({ weight: s.weight_kg, reps: s.reps ?? 0 })),
        repsTop,
        ex.log,
        ex.step ?? 2.5,
      );
      setWeight(suggestion.weight ?? 0);
      setReps(last[0]?.reps ?? repsTop ?? 10);
      setHint(ex.log === 'weight' || ex.log === 'assist' ? suggestionLine(suggestion, ex.log) : null);
      setLastLine(
        last.length
          ? `Last time: ${(ex.log === 'weight' || ex.log === 'assist') && (last[0].weight_kg ?? 0) > 0 ? `${fmtKg(last[0].weight_kg)} × ` : ''}${last.map((s) => s.reps ?? `${s.seconds}s`).join(', ')}`
          : null,
      );
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [db, session, ex.id, ex.log, ex.step, repsTop]);

  const record = useCallback(
    async (input: { weight_kg: number | null; reps: number | null; seconds: number | null }) => {
      if (!session) return;
      await logSet(db, session.id, { exercise_id: ex.id, set_no: doneSets + 1, ...input });
      setSets(await setsInSession(db, session.id));
      if (doneSets + 1 < target && step.item.rest) setRestEndsAt(Date.now() + step.item.rest * 1000);
      else setRestEndsAt(null);
    },
    [db, session, ex.id, doneSets, target, step.item.rest],
  );

  // A timed set or hold finishing logs itself.
  useEffect(() => {
    if (!timerEndsAt || timer > 0) return;
    setTimerEndsAt(null);
    setTimerDone(true);
    tap();
    if (logged) void record({ weight_kg: null, reps: null, seconds: step.item.seconds ?? null });
  }, [timer, timerEndsAt, logged, record, step.item.seconds]);

  const saveEdit = async () => {
    if (!session || !editing) return;
    await updateSet(db, session.id, {
      ...editing,
      weight_kg: ex.log === 'weight' || ex.log === 'assist' ? weight : editing.weight_kg,
      reps: editing.seconds != null ? editing.reps : reps,
    });
    setSets(await setsInSession(db, session.id));
    setEditing(null);
  };

  const removeEditing = async () => {
    if (!session || !editing) return;
    await deleteSet(db, session.id, editing);
    setSets(await setsInSession(db, session.id));
    setEditing(null);
  };

  const startEdit = (set: SetRow) => {
    tap();
    setEditing(set);
    if (set.weight_kg != null) setWeight(set.weight_kg);
    if (set.reps != null) setReps(set.reps);
  };

  const next = () => {
    setRestEndsAt(null);
    if (index + 1 >= steps.length) setFinishing(true);
    else setIndex(index + 1);
  };

  if (finishing) {
    return (
      <Screen
        action={
          <MainButton
            label="Declare innings"
            icon="flag"
            busy={busy}
            disabled={effort == null || !session}
            onPress={async () => {
              if (!session || effort == null) return;
              setBusy(true);
              await finishSession(db, session, effort);
              syncSoon();
              refreshFollowUp(db).catch(() => {});
              router.replace('/journal');
            }}
          />
        }
      >
        <Kicker>{day.title.toUpperCase()}</Kicker>
        <H1>That's stumps.</H1>
        <Muted>{sets.length} sets logged. How hard did that feel overall?</Muted>
        <Card>
          <Scale values={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={effort} onChange={setEffort} labels={['Easy', 'All out']} />
        </Card>
        <TextButton label="Back to the last exercise" icon="arrow-left" onPress={() => setFinishing(false)} />
      </Screen>
    );
  }

  // The one main action for this step.
  let action: { label: string; onPress: () => void; disabled?: boolean; icon?: 'check' | 'play' | 'arrow-right' | 'flag' };
  const last = index + 1 >= steps.length;
  const nextLabel = last ? 'Finish' : 'Next exercise';
  if (editing) {
    action = editing.seconds != null
      ? { label: 'Done', icon: 'check', onPress: () => setEditing(null) }
      : { label: `Update set ${editing.set_no}`, icon: 'check', onPress: () => void saveEdit() };
  } else if (logged && doneSets < target) {
    if (isTimed) {
      action = timerEndsAt
        ? { label: clock(timer), onPress: () => {}, disabled: true }
        : { label: `Start set ${doneSets + 1} · ${step.item.seconds}s`, icon: 'play', onPress: () => setTimerEndsAt(Date.now() + (step.item.seconds ?? 0) * 1000) };
    } else {
      action = {
        label: `Log set ${doneSets + 1} of ${target}`,
        icon: 'check',
        onPress: () =>
          void record({
            weight_kg: ex.log === 'weight' || ex.log === 'assist' ? weight : null,
            reps,
            seconds: null,
          }),
      };
    }
  } else if (!logged && isTimed && !timerDone) {
    action = timerEndsAt
      ? { label: clock(timer), onPress: () => {}, disabled: true }
      : { label: `Start ${clock(step.item.seconds ?? 0)}`, icon: 'play', onPress: () => setTimerEndsAt(Date.now() + (step.item.seconds ?? 0) * 1000) };
  } else {
    action = { label: logged || timerDone ? nextLabel : `Done · ${last ? 'finish' : 'next'}`, icon: last ? 'flag' : 'arrow-right', onPress: next };
  }

  const progress = (index + 1) / steps.length;

  return (
    <Screen action={<MainButton {...action} />}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityLabel="Close" hitSlop={12} onPress={() => router.back()}>
          <Icon name="x" size={24} />
        </Pressable>
        <Muted>{step.block.title} · {index + 1}/{steps.length}</Muted>
        <Pressable accessibilityLabel="Skip" hitSlop={12} onPress={next}>
          <Muted>Skip</Muted>
        </Pressable>
      </Row>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.raised }}>
        <View style={{ height: 4, borderRadius: 2, width: `${progress * 100}%`, backgroundColor: colors.accent }} />
      </View>

      <Demo exercise={ex} />

      <View style={{ gap: 6 }}>
        <H1 style={{ fontSize: 28, lineHeight: 34 }}>{ex.name}</H1>
        <Row style={{ flexWrap: 'wrap' }}>
          <Pill label={logged ? repsLabel({ ...step.item, sets: target }) : repsLabel(step.item)} icon="repeat" />
          {step.item.rest && logged ? <Pill label={`Rest ${step.item.rest}s`} icon="clock" /> : null}
          {step.item.superset ? <Pill label={`Superset ${step.item.superset}`} icon="link" /> : null}
        </Row>
        {step.item.note ? <Muted>{step.item.note}</Muted> : null}
      </View>

      {restEndsAt && rest > 0 ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Muted>Rest</Muted>
            <H2 style={{ fontSize: 30, lineHeight: 36 }}>{clock(rest)}</H2>
          </View>
          <TextButton label="Skip rest" onPress={() => setRestEndsAt(null)} tone="text" />
        </Card>
      ) : null}

      {editing || (logged && !isTimed && doneSets < target) ? (
        <Card>
          {editing ? (
            <Row style={{ justifyContent: 'space-between' }}>
              <Label>Editing set {editing.set_no}</Label>
              <Row>
                <TextButton label="Delete" icon="trash-2" tone="danger" onPress={() => void removeEditing()} />
                <TextButton label="Cancel" onPress={() => setEditing(null)} />
              </Row>
            </Row>
          ) : null}
          {!editing && hint ? <Body style={{ color: colors.accent }}>{hint}</Body> : null}
          {!editing && lastLine ? <Muted>{lastLine}</Muted> : null}
          {editing && editing.seconds != null ? null : (
          <View style={{ gap: 14, marginTop: 4 }}>
            {ex.log === 'weight' || ex.log === 'assist' ? (
              <Stepper
                value={weight}
                onChange={setWeight}
                step={ex.step ?? 2.5}
                max={500}
                format={(v) => `${Number.isInteger(v) ? v : v.toFixed(1)}`}
                caption={ex.log === 'assist' ? 'assist kg' : 'kg'}
              />
            ) : null}
            <Stepper value={reps} onChange={setReps} step={1} min={0} max={100} decimals={false} caption={step.item.perSide ? 'reps / side' : 'reps'} />
          </View>
          )}
        </Card>
      ) : null}

      {mine.length ? (
        <Card>
          <Muted style={{ fontSize: 12 }}>Tap a set to fix it</Muted>
          {mine.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={`Edit set ${s.set_no}`}
              onPress={() => startEdit(s)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 6,
                opacity: pressed ? 0.6 : 1,
                borderRadius: 8,
                backgroundColor: editing?.id === s.id ? colors.raised : 'transparent',
              })}
            >
              <Label>Set {s.set_no}</Label>
              <Row>
                <Muted>
                  {s.seconds != null ? `${s.seconds}s` : `${s.weight_kg != null ? `${fmtKg(s.weight_kg)} × ` : ''}${s.reps ?? 0}`}
                </Muted>
                <Icon name="edit-2" size={14} />
                <Icon name="check-circle" color={colors.success} />
              </Row>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <Card>
        {ex.cues.map((cue) => (
          <Row key={cue} style={{ alignItems: 'flex-start' }}>
            <Icon name="chevron-right" color={colors.accent} />
            <Body style={{ flex: 1 }}>{cue}</Body>
          </Row>
        ))}
        <Row style={{ alignItems: 'flex-start' }}>
          <Icon name="wind" color={colors.accent} />
          <Body style={{ flex: 1, fontFamily: fonts.label }}>{ex.breathing}</Body>
        </Row>
        {ex.kneeNote ? (
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="alert-circle" color={colors.danger} />
            <Muted style={{ flex: 1 }}>{ex.kneeNote}</Muted>
          </Row>
        ) : null}
      </Card>

      <HowTo exercise={ex} />

      {getExercise(step.item.ex).swaps?.length || swaps[index] ? (
        <Row style={{ flexWrap: 'wrap' }}>
          <Muted>Swap:</Muted>
          {[step.item.ex, ...(getExercise(step.item.ex).swaps ?? [])]
            .filter((id) => id !== ex.id)
            .map((id) => (
              <TextButton
                key={id}
                label={getExercise(id).name}
                icon="shuffle"
                tone="text"
                onPress={() => setSwaps({ ...swaps, [index]: id })}
              />
            ))}
        </Row>
      ) : null}
    </Screen>
  );
}

/**
 * An exercise can appear twice in one day (dead bug on Monday is once, but
 * push-ups and planks repeat across blocks on other plans). Sets belong to the
 * earliest step of that exercise that still needs them.
 */
function stepOwns(steps: Step[], index: number, set: SetRow, all: SetRow[], exId: string): boolean {
  const occurrences = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.item.ex === exId);
  if (occurrences.length <= 1) return true;
  const ofEx = all.filter((s) => s.exercise_id === exId);
  let offset = 0;
  for (const { s, i } of occurrences) {
    const take = s.item.sets ?? 0;
    const mine = ofEx.slice(offset, offset + take);
    if (i === index) return mine.some((m) => m.id === set.id);
    offset += take;
  }
  return false;
}
