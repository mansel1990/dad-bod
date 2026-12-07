import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import * as SQLite from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { authenticate, type AuthInput } from './api';
import { clearLocalData, migrate } from './db/migrations';
import { saveProfile } from './db/repo';
import { cancelAllReminders } from './notifications';
import { unbindSync } from './sync';

const JWT_KEY = 'dadbod.jwt';

type SessionValue = {
  jwt: string | null;
  db: SQLite.SQLiteDatabase;
  signIn: (input: AuthInput) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

type Boot =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; db: SQLite.SQLiteDatabase };

export function SessionProvider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<Boot>({ status: 'loading' });
  const [jwt, setJwt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('dadbod.db');
        await db.execAsync('PRAGMA journal_mode = WAL');
        await migrate(db);
        const stored = await SecureStore.getItemAsync(JWT_KEY);
        if (cancelled) return;
        setJwt(stored);
        setBoot({ status: 'ready', db });
      } catch (error) {
        if (cancelled) return;
        SplashScreen.hideAsync().catch(() => {});
        setBoot({ status: 'error', message: error instanceof Error ? error.message : 'The app could not start' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const db = boot.status === 'ready' ? boot.db : null;

  const signIn = useCallback(async (input: AuthInput): Promise<void> => {
    if (!db) throw new Error('The local database is not open yet');
    const result = await authenticate(input);
    await SecureStore.setItemAsync(JWT_KEY, result.jwt);
    await saveProfile(db, result.profile);
    setJwt(result.jwt);
  }, [db]);

  const signOut = useCallback(async () => {
    if (!db) return;
    unbindSync();
    await cancelAllReminders();
    await SecureStore.deleteItemAsync(JWT_KEY);
    await clearLocalData(db);
    setJwt(null);
  }, [db]);

  const value = useMemo<SessionValue | null>(() => (db ? { jwt, db, signIn, signOut } : null), [db, jwt, signIn, signOut]);

  if (boot.status === 'error') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#14100C' }}>
        <Text style={{ color: '#FFF8EC', textAlign: 'center' }}>{boot.message}</Text>
      </View>
    );
  }
  if (!value) return null;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
