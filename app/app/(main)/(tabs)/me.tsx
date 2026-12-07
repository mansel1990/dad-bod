import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Switch } from 'react-native';
import { trainingWeek } from '../../../../shared/schedule';
import { latestWeight, loadProfile, saveWeight, sessionsThisWeek, type Profile } from '../../../src/db/repo';
import { DEFAULT_REMINDERS, loadReminderPrefs, saveReminderPrefs, type ReminderPrefs } from '../../../src/notifications';
import { useSession } from '../../../src/session';
import { syncSoon } from '../../../src/sync';
import { usePalette } from '../../../src/theme';
import { Card, H1, Icon, Kicker, Label, MainButton, Muted, Row, Screen, Stepper, TextButton } from '../../../src/ui';
import { View } from 'react-native';

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const pretty = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = String(min % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${m}${h < 12 ? 'a' : 'p'}`;
};

function TimeRow({ label, value, fallback, onChange }: { label: string; value: string; fallback: string; onChange: (v: string) => void }) {
  const colors = usePalette();
  const on = value !== 'off';
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>{label}</Label>
        <Switch
          value={on}
          onValueChange={(v) => onChange(v ? fallback : 'off')}
          thumbColor={on ? colors.accent : colors.textMuted}
          trackColor={{ true: colors.raised, false: colors.raised }}
        />
      </Row>
      {on ? (
        <Row>
          <Stepper value={toMin(value)} onChange={(v) => onChange(toTime(v))} step={15} min={0} max={24 * 60 - 15} format={pretty} />
        </Row>
      ) : null}
    </Card>
  );
}

export default function Me() {
  const { db, signOut } = useSession();
  const colors = usePalette();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<ReminderPrefs | null>(null);
  const [saved, setSaved] = useState<ReminderPrefs | null>(null);
  const [weight, setWeight] = useState(75);
  const [weightNote, setWeightNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setProfile(await loadProfile(db));
        const p = await loadReminderPrefs(db);
        setPrefs(p);
        setSaved(p);
        setDone(await sessionsThisWeek(db));
        const w = await latestWeight(db);
        if (w) {
          setWeight(w.weight_kg);
          setWeightNote(`Last logged ${w.measured_on}`);
        }
      })().catch(() => {});
    }, [db]),
  );

  if (!prefs) return <Screen>{null}</Screen>;
  const dirty = JSON.stringify(prefs) !== JSON.stringify(saved);

  return (
    <Screen
      action={
        dirty ? (
          <MainButton
            label="Save reminders"
            icon="bell"
            busy={busy}
            onPress={async () => {
              setBusy(true);
              const ok = await saveReminderPrefs(db, prefs);
              setSaved(prefs);
              setBusy(false);
              if (!ok) Alert.alert('Notifications are off', 'Turn on notifications for Dad Bod in Android settings to get reminders.');
            }}
          />
        ) : undefined
      }
    >
      <Kicker>{profile ? `WEEK ${trainingWeek(profile.program_start, new Date())} OF THE PROGRAMME` : 'YOU'}</Kicker>
      <H1>{profile?.name?.split(' ')[0] ?? 'Captain'}</H1>
      <Muted>@{profile?.username}</Muted>

      <Card onPress={() => router.push('/history')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="book-open" color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Label>History</Label>
          <Muted>{done} of 4 sessions this week · workouts, journals, weekends</Muted>
        </View>
        <Icon name="chevron-right" />
      </Card>

      <Card>
        <Label>Body weight</Label>
        <Row>
          <Stepper value={weight} onChange={setWeight} step={0.5} min={30} max={200} caption="kg" />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Muted>{weightNote ?? 'Weekly is plenty.'}</Muted>
          <TextButton
            label="Log today"
            icon="check"
            tone="text"
            onPress={async () => {
              await saveWeight(db, weight);
              syncSoon();
              setWeightNote('Logged today');
            }}
          />
        </Row>
      </Card>

      <Kicker style={{ marginTop: 8 }}>REMINDERS · GYM DAYS</Kicker>
      <TimeRow label="Gym reminder" fallback={DEFAULT_REMINDERS.gym} value={prefs.gym} onChange={(v) => setPrefs({ ...prefs, gym: v })} />
      <TimeRow label="Journal reminder" fallback={DEFAULT_REMINDERS.journal} value={prefs.journal} onChange={(v) => setPrefs({ ...prefs, journal: v })} />
      <TimeRow label="Journal nag if still empty" fallback={DEFAULT_REMINDERS.followUp} value={prefs.followUp} onChange={(v) => setPrefs({ ...prefs, followUp: v })} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Weekend cricket log</Label>
          <Switch
            value={prefs.weekend === 'on'}
            onValueChange={(v) => setPrefs({ ...prefs, weekend: v ? 'on' : 'off' })}
            thumbColor={prefs.weekend === 'on' ? colors.accent : colors.textMuted}
            trackColor={{ true: colors.raised, false: colors.raised }}
          />
        </Row>
        <Muted>Sunday 9 pm and Monday 8 am</Muted>
      </Card>

      <TextButton label="Sign out" icon="log-out" tone="danger" onPress={() => void signOut()} />
    </Screen>
  );
}
