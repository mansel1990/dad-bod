import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { isoDate } from '../../../shared/schedule';
import { cricketFor, newId, saveCricket, type CricketRow } from '../../src/db/repo';
import { useSession } from '../../src/session';
import { syncSoon } from '../../src/sync';
import { usePalette } from '../../src/theme';
import { weekendOf } from '../../src/today';
import { Card, H1, Kicker, Label, MainButton, Muted, Row, Scale, Screen, Stepper } from '../../src/ui';

function lastSaturday(): string {
  const d = new Date();
  const back = (d.getDay() + 1) % 7; // Sat → 0, Sun → 1, Mon → 2 …
  d.setDate(d.getDate() - back);
  return isoDate(d);
}

export default function Weekend() {
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();
  const sat = weekendOf(new Date()) ?? lastSaturday();
  const [row, setRow] = useState<CricketRow | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    cricketFor(db, sat)
      .then((existing) => setRow(existing ?? { id: newId(), weekend_of: sat, matches: 2, overs_bowled: 6, knee_pain: null, note: null }))
      .catch(() => {});
  }, [db, sat]);

  if (!row) return <Screen>{null}</Screen>;
  const set = (patch: Partial<CricketRow>) => setRow({ ...row, ...patch });
  const label = new Date(`${sat}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return (
    <Screen
      action={
        <MainButton
          label="Save weekend"
          icon="check"
          busy={busy}
          disabled={row.knee_pain == null}
          onPress={async () => {
            setBusy(true);
            await saveCricket(db, row);
            syncSoon();
            router.back();
          }}
        />
      }
    >
      <Kicker>WEEKEND OF {label.toUpperCase()}</Kicker>
      <H1>How was the cricket?</H1>
      <Muted>Overs bowled are the biggest load a pace bowler's body takes all week.</Muted>

      <Card>
        <View style={{ gap: 14 }}>
          <Stepper value={row.matches} onChange={(v) => set({ matches: v })} step={1} min={0} max={10} decimals={false} caption="matches" />
          <Stepper value={row.overs_bowled} onChange={(v) => set({ overs_bowled: v })} step={1} min={0} max={60} caption="overs bowled" />
        </View>
      </Card>

      <Card>
        <Label>Knee afterwards</Label>
        <Scale values={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={row.knee_pain} onChange={(v) => set({ knee_pain: v })} labels={['None', 'Bad']} dangerFrom={5} />
        {row.knee_pain != null && row.knee_pain >= 5 ? (
          <Muted style={{ color: colors.danger }}>Noted. Today will suggest a lighter leg day.</Muted>
        ) : null}
      </Card>
    </Screen>
  );
}
