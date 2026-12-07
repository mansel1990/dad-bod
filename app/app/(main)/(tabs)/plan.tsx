import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { exercise } from '../../../../shared/exercises';
import { DAY_KEYS, totalMinutes, week, type DayKey } from '../../../../shared/program';
import { dayKeyFor, repsLabel } from '../../../../shared/schedule';
import { fonts, usePalette } from '../../../src/theme';
import { Card, H1, Icon, Kicker, Label, MainButton, Muted, Pill, Row, Screen } from '../../../src/ui';

const SHORT: Record<DayKey, string> = { mon: 'M', tue: 'T', wed: 'W', thu: 'T', fri: 'F', sat: 'S', sun: 'S' };

export default function Plan() {
  const params = useLocalSearchParams<{ day?: DayKey }>();
  const router = useRouter();
  const colors = usePalette();
  const todayKey = dayKeyFor(new Date());
  const [selected, setSelected] = useState<DayKey>(params.day ?? todayKey);
  useEffect(() => {
    if (params.day) setSelected(params.day);
  }, [params.day]);
  const day = week[selected];

  return (
    <Screen
      action={
        day.type === 'gym' ? (
          <MainButton label={selected === todayKey ? 'Start this session' : `Do ${day.title.toLowerCase()} today`} icon="play" onPress={() => router.push(`/workout/${selected}`)} />
        ) : undefined
      }
    >
      <Kicker>THIS WEEK</Kicker>
      <Row style={{ justifyContent: 'space-between' }}>
        {DAY_KEYS.map((key) => {
          const isSel = key === selected;
          const d = week[key];
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`${key} ${d.title}`}
              onPress={() => setSelected(key)}
              style={{
                width: 42,
                height: 58,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                backgroundColor: isSel ? colors.accent : colors.surface,
                borderWidth: key === todayKey && !isSel ? 1.5 : 0,
                borderColor: colors.accent,
              }}
            >
              <Label style={{ color: isSel ? colors.onAccent : colors.text }}>{SHORT[key]}</Label>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: d.type === 'gym' ? (isSel ? colors.onAccent : colors.accent) : 'transparent' }} />
            </Pressable>
          );
        })}
      </Row>

      <View style={{ gap: 8 }}>
        <H1 style={{ fontSize: 28, lineHeight: 34 }}>{day.title}</H1>
        <Muted>{day.why}</Muted>
        {day.type === 'gym' ? <Pill icon="clock" label={`~${totalMinutes(day)} min`} /> : null}
      </View>

      {day.blocks.map((block) => (
        <Card key={block.title} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <Label style={{ color: colors.accent }}>{block.title}</Label>
            <Muted>{block.minutes} min</Muted>
          </Row>
          {block.items.map((item, i) => {
            const ex = exercise(item.ex);
            return (
              <Pressable
                key={`${item.ex}-${i}`}
                accessibilityRole="button"
                onPress={() => router.push(`/exercise/${ex.id}`)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10, opacity: pressed ? 0.6 : 1 })}
              >
                <View style={{ flex: 1 }}>
                  <Label numberOfLines={1} style={{ fontFamily: fonts.body }}>{ex.name}</Label>
                </View>
                <Muted>{repsLabel(item)}</Muted>
                <Icon name="play-circle" size={16} />
              </Pressable>
            );
          })}
        </Card>
      ))}
    </Screen>
  );
}
