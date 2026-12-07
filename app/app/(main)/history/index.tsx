import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { week } from '../../../../shared/program';
import { dayKeyFor, isoDate, parseIsoDate } from '../../../../shared/schedule';
import { historyDays, type HistoryDay } from '../../../src/db/repo';
import { useDataVersion } from '../../../src/events';
import { useSession } from '../../../src/session';
import { usePalette } from '../../../src/theme';
import { H1, Icon, Kicker, Label, MainButton, Muted, Pill, Row, Screen } from '../../../src/ui';

function weekLabel(date: string): string {
  const d = parseIsoDate(date);
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const thisMonday = new Date();
  thisMonday.setDate(thisMonday.getDate() - ((thisMonday.getDay() + 6) % 7));
  const diff = Math.round((parseIsoDate(isoDate(thisMonday)).getTime() - parseIsoDate(isoDate(monday)).getTime()) / (7 * 86_400_000));
  if (diff === 0) return 'THIS WEEK';
  if (diff === 1) return 'LAST WEEK';
  return `WEEK OF ${monday.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).toUpperCase()}`;
}

function title(day: HistoryDay): string {
  if (day.session) return week[day.session.day_key].title;
  if (day.cricket) return 'Cricket';
  return week[dayKeyFor(parseIsoDate(day.date))].type === 'rest' ? 'Rest day' : 'Check-in';
}

export default function History() {
  const { db } = useSession();
  const router = useRouter();
  const colors = usePalette();
  const version = useDataVersion();
  const [days, setDays] = useState<HistoryDay[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      historyDays(db).then(setDays).catch(() => setDays([]));
    }, [db, version]),
  );

  const groups: { label: string; days: HistoryDay[] }[] = [];
  for (const d of days ?? []) {
    const label = weekLabel(d.date);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.days.push(d);
    else groups.push({ label, days: [d] });
  }

  return (
    <Screen action={<MainButton label="Done" icon="check" onPress={() => router.back()} />}>
      <H1>History</H1>
      {days && days.length === 0 ? <Muted>Nothing logged yet. Your first workout will show up here.</Muted> : null}
      {groups.map((g) => (
        <View key={g.label} style={{ gap: 8 }}>
          <Kicker>{g.label}</Kicker>
          {g.days.map((d) => {
            const knee = d.journal?.knee_pain ?? d.cricket?.knee_pain ?? null;
            return (
              <Pressable
                key={d.date}
                accessibilityRole="button"
                onPress={() => router.push(`/history/${d.date}`)}
                style={({ pressed }) => ({ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 8, opacity: pressed ? 0.85 : 1 })}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Muted>{parseIsoDate(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</Muted>
                    <Label>{title(d)}</Label>
                  </View>
                  <Icon name="chevron-right" />
                </Row>
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                  {d.session ? <Pill label={`${d.session.sets} sets`} /> : null}
                  {d.session?.effort ? <Pill label={`Effort ${d.session.effort}`} /> : null}
                  {d.cricket ? <Pill label={`${d.cricket.matches} matches · ${d.cricket.overs_bowled} overs`} /> : null}
                  {knee != null ? <Pill label={`Knee ${knee}`} tone={knee >= 5 ? 'danger' : 'raised'} /> : null}
                  {!d.journal && d.session ? <Pill label="No journal" /> : null}
                </Row>
                {d.journal?.note ? <Muted numberOfLines={2}>“{d.journal.note}”</Muted> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
