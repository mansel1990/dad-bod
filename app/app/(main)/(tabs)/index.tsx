import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { totalMinutes } from '../../../../shared/program';
import { trainingWeek } from '../../../../shared/schedule';
import { loadProfile } from '../../../src/db/repo';
import { useDataVersion } from '../../../src/events';
import { useSession } from '../../../src/session';
import { usePalette } from '../../../src/theme';
import { loadToday, type Step, type TodayState } from '../../../src/today';
import { Body, Card, H1, H2, Icon, Kicker, Label, MainButton, Muted, Pill, Row, Screen } from '../../../src/ui';

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Today() {
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();
  const version = useDataVersion();
  const [state, setState] = useState<TodayState | null>(null);
  const [weekNo, setWeekNo] = useState(1);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [today, profile] = await Promise.all([loadToday(db), loadProfile(db)]);
        if (!active) return;
        setState(today);
        if (profile) setWeekNo(trainingWeek(profile.program_start, new Date()));
      })().catch(() => {});
      return () => {
        active = false;
      };
    }, [db, version]),
  );

  if (!state) return <Screen>{null}</Screen>;
  const { next, also, day } = state;

  const go = (step: Step) => {
    if (step.kind === 'workout') router.push(`/workout/${step.day.key}`);
    else if (step.kind === 'journal' || step.kind === 'rest') router.push('/journal');
    else if (step.kind === 'weekend') router.push('/weekend');
    else router.push({ pathname: '/plan', params: { day: step.tomorrow.key } });
  };

  const kicker = `WEEK ${weekNo} · ${WEEKDAY[state.date.getDay()].toUpperCase()}`;

  return (
    <Screen action={<MainButton {...actionFor(next)} onPress={() => go(next)} />}>
      <Kicker>{kicker}</Kicker>
      <Hero step={next} />

      {next.kind === 'workout' ? (
        <Card>
          {next.day.blocks.map((block) => (
            <Row key={block.title} style={{ justifyContent: 'space-between' }}>
              <Label>{block.title}</Label>
              <Muted>{block.minutes} min</Muted>
            </Row>
          ))}
        </Card>
      ) : null}

      {state.kneeWarning ? (
        <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <Icon name="alert-triangle" color={colors.danger} />
          <Body style={{ flex: 1 }}>{state.kneeWarning}</Body>
        </Card>
      ) : null}

      {also ? (
        <Card onPress={() => go(also)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name={iconFor(also)} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Label>{actionFor(also).label}</Label>
            <Muted>Also open today</Muted>
          </View>
          <Icon name="chevron-right" />
        </Card>
      ) : null}

      {next.kind === 'done' && day.type === 'cricket' ? <Muted>Bowl fast. Stretch after.</Muted> : null}
    </Screen>
  );
}

function Hero({ step }: { step: Step }) {
  switch (step.kind) {
    case 'workout':
      return (
        <View style={{ gap: 10 }}>
          <H1>{step.day.title}</H1>
          <Muted>{step.day.why}</Muted>
          <Row>
            <Pill icon="clock" label={`~${totalMinutes(step.day)} min`} />
            {step.resume ? <Pill icon="rotate-cw" label="In progress" tone="success" /> : null}
          </Row>
        </View>
      );
    case 'journal':
      return (
        <View style={{ gap: 10 }}>
          <H1>Session done. Journal time.</H1>
          <Muted>30 seconds: energy, sleep, soreness, knee. Future you will thank you.</Muted>
        </View>
      );
    case 'weekend':
      return (
        <View style={{ gap: 10 }}>
          <H1>How was the cricket?</H1>
          <Muted>Matches, overs bowled and how the knee felt. This sets how hard this week should be.</Muted>
        </View>
      );
    case 'rest':
      return (
        <View style={{ gap: 10 }}>
          <H1>Rest day.</H1>
          <Muted>Muscles grow today, not in the gym. A 20–30 minute walk is a bonus.</Muted>
        </View>
      );
    case 'done':
      return (
        <View style={{ gap: 10 }}>
          <H1>Innings declared.</H1>
          <Muted>Everything for today is done.</Muted>
          <Card>
            <Muted>Tomorrow</Muted>
            <H2>{step.tomorrow.title}</H2>
            {step.tomorrow.type === 'gym' ? <Muted>~{totalMinutes(step.tomorrow)} min</Muted> : null}
          </Card>
        </View>
      );
  }
}

function actionFor(step: Step): { label: string; icon: 'play' | 'edit-3' | 'award' | 'calendar' | 'sun' } {
  switch (step.kind) {
    case 'workout':
      return { label: step.resume ? 'Resume workout' : 'Start workout', icon: 'play' };
    case 'journal':
      return { label: 'Fill journal', icon: 'edit-3' };
    case 'weekend':
      return { label: 'Log the weekend', icon: 'award' };
    case 'rest':
      return { label: 'Quick check-in', icon: 'sun' };
    case 'done':
      return { label: 'Preview tomorrow', icon: 'calendar' };
  }
}

function iconFor(step: Step) {
  return actionFor(step).icon;
}
