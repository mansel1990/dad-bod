import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { exercises } from '../../../../shared/exercises';
import { week } from '../../../../shared/program';
import { fmtKg } from '../../../../shared/progression';
import { parseIsoDate } from '../../../../shared/schedule';
import { dayDetail, type DayDetail, type SetRow } from '../../../src/db/repo';
import { useDataVersion } from '../../../src/events';
import { useSession } from '../../../src/session';
import { usePalette } from '../../../src/theme';
import { Body, Card, H1, H2, Kicker, Label, MainButton, Muted, Row, Screen } from '../../../src/ui';

function setsLine(sets: SetRow[]): string {
  if (sets.every((s) => s.seconds != null)) return sets.map((s) => `${s.seconds}s`).join(', ');
  const w = sets[0]?.weight_kg;
  const sameWeight = sets.every((s) => s.weight_kg === w);
  if (w != null && sameWeight) return `${fmtKg(w)} × ${sets.map((s) => s.reps ?? 0).join(', ')}`;
  return sets.map((s) => (s.weight_kg != null ? `${fmtKg(s.weight_kg)} × ${s.reps ?? 0}` : `${s.reps ?? 0}`)).join(', ');
}

const ENERGY = ['', 'Flat', 'Low', 'OK', 'Good', 'Fired up'];

export default function HistoryDayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();
  const version = useDataVersion();
  const [detail, setDetail] = useState<DayDetail | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (date) dayDetail(db, date).then(setDetail).catch(() => {});
    }, [db, date, version]),
  );

  if (!date || !detail) return <Screen>{null}</Screen>;
  const label = parseIsoDate(date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const j = detail.journal;

  return (
    <Screen
      action={
        <MainButton
          label={j ? 'Edit journal' : 'Add journal'}
          icon="edit-3"
          onPress={() => router.push({ pathname: '/journal', params: { date } })}
        />
      }
    >
      <Kicker>{label.toUpperCase()}</Kicker>
      <H1>{detail.sessions[0] ? week[detail.sessions[0].day_key].title : detail.cricket ? 'Cricket' : 'Check-in'}</H1>

      {detail.sessions.map((s) => {
        const byEx = new Map<string, SetRow[]>();
        for (const set of s.sets) byEx.set(set.exercise_id, [...(byEx.get(set.exercise_id) ?? []), set]);
        return (
          <Card key={s.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Label style={{ color: colors.accent }}>Workout</Label>
              <Muted>{s.effort ? `Effort ${s.effort}/10` : s.finished_at ? '' : 'Not finished'}</Muted>
            </Row>
            {byEx.size === 0 ? <Muted>No sets logged.</Muted> : null}
            {[...byEx.entries()].map(([id, sets]) => (
              <View key={id} style={{ gap: 2 }}>
                <Label>{exercises[id]?.name ?? id}</Label>
                <Muted>{setsLine(sets)}</Muted>
              </View>
            ))}
          </Card>
        );
      })}

      {detail.cricket ? (
        <Card>
          <Label style={{ color: colors.accent }}>Weekend cricket</Label>
          <Body>
            {detail.cricket.matches} matches · {detail.cricket.overs_bowled} overs bowled
            {detail.cricket.knee_pain != null ? ` · knee ${detail.cricket.knee_pain}/10` : ''}
          </Body>
        </Card>
      ) : null}

      {j ? (
        <Card>
          <Label style={{ color: colors.accent }}>Journal</Label>
          <Row style={{ flexWrap: 'wrap', gap: 16 }}>
            {j.energy ? <Stat label="Energy" value={ENERGY[j.energy]} /> : null}
            {j.sleep_hours != null ? <Stat label="Sleep" value={`${j.sleep_hours} h`} /> : null}
            {j.soreness ? <Stat label="Soreness" value={`${j.soreness}/5`} /> : null}
            {j.knee_pain != null ? <Stat label="Knee" value={`${j.knee_pain}/10`} danger={j.knee_pain >= 5} /> : null}
          </Row>
          {j.note ? <Body>{j.note}</Body> : null}
        </Card>
      ) : (
        <Muted>No journal for this day.</Muted>
      )}
    </Screen>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  const colors = usePalette();
  return (
    <View>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
      <H2 style={{ fontSize: 18, color: danger ? colors.danger : colors.text }}>{value}</H2>
    </View>
  );
}
