import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Image, TextInput, View, type TextInputProps } from 'react-native';
import { brand } from '../../shared/theme';
import { useSession } from '../src/session';
import { fonts, usePalette } from '../src/theme';
import { Body, H1, Label, MainButton, Muted, Screen, TextButton } from '../src/ui';

function Field({ label, ...props }: TextInputProps & { label: string }) {
  const colors = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <Label style={{ fontSize: 13, color: colors.textMuted }}>{label}</Label>
      <TextInput
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        {...props}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 14,
          paddingHorizontal: 16,
          height: 52,
          color: colors.text,
          fontFamily: fonts.body,
          fontSize: 16,
        }}
      />
    </View>
  );
}

export default function SignIn() {
  const { jwt, signIn } = useSession();
  const colors = usePalette();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (jwt) return <Redirect href="/" />;

  const signup = mode === 'signup';
  const ready = email.includes('@') && password.length >= 8 && (!signup || name.trim().length > 0);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn({ mode, email: email.trim(), password, name: signup ? name.trim() : undefined });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed. Check your connection.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen action={<MainButton label={signup ? 'Create account' : 'Sign in'} icon="log-in" busy={busy} disabled={!ready} onPress={submit} />}>
      <View style={{ gap: 16, paddingTop: 24 }}>
        <Image source={require('../assets/logo-mark.png')} style={{ width: 80, height: 80 }} accessibilityIgnoresInvertColors />
        <H1 style={{ fontSize: 38, lineHeight: 44 }}>{'Dad Bod\nDeclared'}</H1>
        <Body>{brand.tagline} Four evenings a week, built around your weekend cricket.</Body>
      </View>
      <View style={{ gap: 14 }}>
        {signup ? <Field label="Your name" value={name} onChangeText={setName} placeholder="Sanjay" autoComplete="name" textContentType="name" /> : null}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={signup ? 'At least 8 characters' : ''}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={signup ? 'new-password' : 'current-password'}
          textContentType={signup ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={() => {
            if (ready && !busy) void submit();
          }}
        />
        {error ? <Muted style={{ color: colors.danger }}>{error}</Muted> : null}
        <TextButton
          label={signup ? 'Already have an account? Sign in' : 'New here? Create an account'}
          tone="text"
          onPress={() => {
            setMode(signup ? 'signin' : 'signup');
            setError(null);
          }}
        />
      </View>
    </Screen>
  );
}
