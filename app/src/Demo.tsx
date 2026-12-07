import { useVideoPlayer, VideoView } from 'expo-video';
import * as Linking from 'expo-linking';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { demoSearchUrl, type Exercise } from '../../shared/exercises';
import { useDemo } from './useDemo';
import { usePalette } from './theme';
import { Icon, Label, Muted } from './ui';

/** Looping, muted demo. Falls back to a form-video search when there is none. */
export function Demo({ exercise, height = 220 }: { exercise: Exercise; height?: number }) {
  const colors = usePalette();
  const demo = useDemo(exercise.id);

  if (demo.status === 'ready') return <Player uri={demo.uri} height={height} />;
  return (
    <View style={{ height, borderRadius: 20, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      {demo.status === 'loading' ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(demoSearchUrl(exercise))}
          style={{ alignItems: 'center', gap: 8, padding: 16 }}
        >
          <Icon name="play-circle" size={36} color={colors.accent} />
          <Label>Watch a form video</Label>
          <Muted>Opens YouTube</Muted>
        </Pressable>
      )}
    </View>
  );
}

function Player({ uri, height }: { uri: string; height: number }) {
  const colors = usePalette();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <View style={{ height, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.raised }}>
      <VideoView player={player} style={{ flex: 1 }} contentFit="contain" nativeControls={false} />
    </View>
  );
}
