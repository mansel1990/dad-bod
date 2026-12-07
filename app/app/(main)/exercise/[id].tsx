import { useLocalSearchParams, useRouter } from 'expo-router';
import { exercises } from '../../../../shared/exercises';
import { Demo, HowTo } from '../../../src/Demo';
import { usePalette } from '../../../src/theme';
import { Body, Card, H1, Icon, MainButton, Muted, Row, Screen } from '../../../src/ui';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = usePalette();
  const ex = exercises[id ?? ''];
  if (!ex) return <Screen action={<MainButton label="Close" onPress={() => router.back()} />}><Muted>Unknown exercise.</Muted></Screen>;

  return (
    <Screen action={<MainButton label="Got it" icon="check" onPress={() => router.back()} />}>
      <Demo exercise={ex} height={280} />
      <H1 style={{ fontSize: 28, lineHeight: 34 }}>{ex.name}</H1>
      <Card>
        {ex.cues.map((cue) => (
          <Row key={cue} style={{ alignItems: 'flex-start' }}>
            <Icon name="chevron-right" color={colors.accent} />
            <Body style={{ flex: 1 }}>{cue}</Body>
          </Row>
        ))}
        <Row style={{ alignItems: 'flex-start' }}>
          <Icon name="wind" color={colors.accent} />
          <Body style={{ flex: 1 }}>{ex.breathing}</Body>
        </Row>
        {ex.kneeNote ? (
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="alert-circle" color={colors.danger} />
            <Muted style={{ flex: 1 }}>{ex.kneeNote}</Muted>
          </Row>
        ) : null}
      </Card>
      <HowTo exercise={ex} startOpen />
      {ex.swaps?.length ? <Muted>Swap for: {ex.swaps.map((s) => exercises[s]?.name).join(', ')}</Muted> : null}
    </Screen>
  );
}
