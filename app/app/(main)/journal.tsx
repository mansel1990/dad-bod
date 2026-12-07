import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, TextInput } from 'react-native';
import { isoDate } from '../../../shared/schedule';
import { journalOn, newId, saveJournal, sessionOn, type JournalRow } from '../../src/db/repo';
import { refreshFollowUp } from '../../src/notifications';
import { useSession } from '../../src/session';
import { syncSoon } from '../../src/sync';
import { fonts, usePalette } from '../../src/theme';
import { Card, H1, Icon, Kicker, Label, MainButton, Muted, Row, Scale, Screen, Stepper } from '../../src/ui';

export default function Journal() {
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();
  const params = useLocalSearchParams<{ date?: string }>();
  const isToday = !params.date || params.date === isoDate(new Date());
  const today = params.date ?? isoDate(new Date());
  const dateLabel = isToday
    ? 'TODAY'
    : new Date(`${today}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const [row, setRow] = useState<JournalRow | null>(null);
  const [hadSession, setHadSession] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const existing = await journalOn(db, today);
      const session = await sessionOn(db, today);
      setHadSession(Boolean(session?.finished_at));
      setRow(
        existing ?? {
          id: newId(),
          entry_date: today,
          energy: null,
          sleep_hours: 7,
          soreness: null,
          knee_pain: null,
          effort: session?.effort ?? null,
          note: null,
        },
      );
    })().catch(() => {});
  }, [db, today]);

  if (!row) return <Screen>{null}</Screen>;
  const set = (patch: Partial<JournalRow>) => setRow({ ...row, ...patch });
  const ready = row.energy != null && row.soreness != null && row.knee_pain != null;

  return (
    <Screen
      action={
        <MainButton
          label="Save journal"
          icon="check"
          busy={busy}
          disabled={!ready}
          onPress={async () => {
            setBusy(true);
            await saveJournal(db, { ...row, note: row.note?.trim() || null });
            syncSoon();
            refreshFollowUp(db).catch(() => {});
            router.back();
          }}
        />
      }
    >
      <Row style={{ justifyContent: 'space-between' }}>
        <Kicker>JOURNAL · {dateLabel}</Kicker>
        <Pressable accessibilityLabel="Close" hitSlop={12} onPress={() => router.back()}>
          <Icon name="x" size={24} />
        </Pressable>
      </Row>
      <H1>{isToday ? "How's the body?" : 'Edit journal'}</H1>
      <Muted>Four taps. The knee number matters most.</Muted>

      <Card>
        <Label>Energy</Label>
        <Scale values={[1, 2, 3, 4, 5]} value={row.energy} onChange={(v) => set({ energy: v })} labels={['Flat', 'Fired up']} />
      </Card>

      <Card>
        <Label>Sleep last night</Label>
        <Row>
          <Stepper value={row.sleep_hours ?? 7} onChange={(v) => set({ sleep_hours: v })} step={0.5} min={0} max={14} caption="hours" />
        </Row>
      </Card>

      <Card>
        <Label>Soreness</Label>
        <Scale values={[1, 2, 3, 4, 5]} value={row.soreness} onChange={(v) => set({ soreness: v })} labels={['None', 'Walking like a penguin']} />
      </Card>

      <Card>
        <Label>Knee pain</Label>
        <Scale values={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={row.knee_pain} onChange={(v) => set({ knee_pain: v })} labels={['None', 'Bad']} dangerFrom={5} />
        {row.knee_pain != null && row.knee_pain >= 5 ? (
          <Muted style={{ color: colors.danger }}>That's high. Go lighter on legs next time. If it stays this high, swells, or gives way, see a physio.</Muted>
        ) : null}
      </Card>

      <Card>
        <Label>Anything else?</Label>
        <Muted>How the session went, a niggle, what to try next time. Optional.</Muted>
        <TextInput
          value={row.note ?? ''}
          onChangeText={(t) => set({ note: t })}
          placeholder="e.g. Bench felt easy, go up next week. Left knee a bit stiff after leg press."
          placeholderTextColor={colors.textMuted}
          multiline
          style={{ minHeight: 110, backgroundColor: colors.raised, borderRadius: 12, padding: 12, color: colors.text, fontFamily: fonts.body, fontSize: 15, textAlignVertical: 'top' }}
        />
      </Card>

      {hadSession ? (
        <Card>
          <Label>Session effort</Label>
          <Scale values={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={row.effort} onChange={(v) => set({ effort: v })} labels={['Easy', 'All out']} />
        </Card>
      ) : null}

    </Screen>
  );
}
