import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { brand } from '../../shared/theme';
import { useSession } from '../src/session';
import { Body, H1, MainButton, Muted, Screen } from '../src/ui';

export default function SignIn() {
  const { jwt, signIn } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (jwt) return <Redirect href="/" />;

  return (
    <Screen
      scroll={false}
      action={
        <MainButton
          label="Continue with Google"
          icon="log-in"
          busy={busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await signIn();
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : 'Sign-in failed');
            } finally {
              setBusy(false);
            }
          }}
        />
      }
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: 20 }}>
        <Image source={require('../assets/logo-mark.png')} style={{ width: 96, height: 96 }} />
        <H1 style={{ fontSize: 40, lineHeight: 46 }}>{'Dad Bod\nDeclared'}</H1>
        <Body>{brand.tagline} Four evenings a week, built around your weekend cricket.</Body>
        {error ? <Muted style={{ color: '#FF6B5B' }}>{error}</Muted> : null}
      </View>
    </Screen>
  );
}
