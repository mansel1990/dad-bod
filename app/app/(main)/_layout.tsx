import * as Notifications from 'expo-notifications';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { getMe } from '../../src/api';
import { getPref, saveProfile, setPref } from '../../src/db/repo';
import { refreshFollowUp, scheduleReminders } from '../../src/notifications';
import { useSession } from '../../src/session';
import { bindSync, syncSoon, unbindSync } from '../../src/sync';
import { usePalette } from '../../src/theme';

function Ready({ children }: { children: ReactNode }) {
  const colors = usePalette();
  const { db, jwt, signOut } = useSession();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!jwt) return undefined;
    bindSync(db, jwt, () => {
      void signOut();
    });
    (async () => {
      // First launch on this phone: set up reminders once.
      if (!(await getPref(db, 'reminders.setup'))) {
        await scheduleReminders(db);
        await setPref(db, 'reminders.setup', '1');
      } else {
        await refreshFollowUp(db);
      }
    })().catch(() => {});
    getMe(jwt).then((p) => saveProfile(db, p)).catch(() => {});
    syncSoon();
    setReady(true);
    return () => unbindSync();
  }, [db, jwt, signOut]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      syncSoon();
      refreshFollowUp(db).catch(() => {});
    });
    return () => sub.remove();
  }, [db]);

  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (ready && typeof url === 'string' && url !== '/') router.push(url as never);
  }, [ready, response, router]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return children;
}

export default function MainLayout() {
  const { jwt } = useSession();
  const colors = usePalette();
  if (!jwt) return <Redirect href="/sign-in" />;
  return (
    <Ready>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout/[day]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="journal" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="weekend" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="exercise/[id]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="history/index" />
        <Stack.Screen name="history/[date]" />
      </Stack>
    </Ready>
  );
}
