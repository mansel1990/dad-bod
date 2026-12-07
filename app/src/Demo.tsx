import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { demoFrames, demoSearchUrl, type Exercise } from '../../shared/exercises';
import { usePalette } from './theme';
import { Icon, Label, Muted } from './ui';

const FRAME_MS = 900;

/**
 * Start and end position photos, flipped back and forth like a short loop.
 * Photos: free-exercise-db (public domain). Falls back to a form-video search.
 */
export function Demo({ exercise, height = 220 }: { exercise: Exercise; height?: number }) {
  const colors = usePalette();
  const frames = demoFrames(exercise);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFrame(0);
    setFailed(false);
    if (!frames) return undefined;
    const timer = setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), FRAME_MS);
    return () => clearInterval(timer);
  }, [exercise.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const box = { height, borderRadius: 20, overflow: 'hidden' as const, backgroundColor: colors.raised };

  if (!frames || failed) {
    return (
      <View style={[box, { alignItems: 'center', justifyContent: 'center' }]}>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(demoSearchUrl(exercise))} style={{ alignItems: 'center', gap: 8, padding: 16 }}>
          <Icon name="play-circle" size={36} color={colors.accent} />
          <Label>Watch a form video</Label>
          <Muted>Opens YouTube</Muted>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={box} accessible accessibilityLabel={`${exercise.name}: start and end position`}>
      {/* Both frames stay mounted so the flip never waits on a download. */}
      {frames.map((uri, i) => (
        <Image
          key={uri}
          source={{ uri }}
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: frame === i ? 1 : 0, backgroundColor: '#FFFFFF' }}
        />
      ))}
      <View style={{ position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', gap: 4 }}>
        {[0, 1].map((i) => (
          <View key={i} style={{ width: 18, height: 4, borderRadius: 2, backgroundColor: frame === i ? colors.accent : 'rgba(0,0,0,0.25)' }} />
        ))}
      </View>
    </View>
  );
}
