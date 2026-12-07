import { Image as ExpoImage } from 'expo-image';
import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { demoFrames, type Exercise } from '../../shared/exercises';
import { exerciseSteps } from '../../shared/exerciseSteps';
import { DEMO_CREDIT, demoGifs } from './demoAssets';
import { fonts, usePalette } from './theme';
import { Body, Icon, Label, Muted, Row } from './ui';

const FRAME_MS = 900;

/**
 * Best demo available, all inside the app (no YouTube):
 * 1. bundled animated GIF (works offline), 2. start/end photo loop, 3. nothing (cues and steps carry it).
 */
export function Demo({ exercise, height = 230 }: { exercise: Exercise; height?: number }) {
  const colors = usePalette();
  const gif = demoGifs[exercise.id];
  const frames = gif ? null : demoFrames(exercise);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setFrame(0);
    setFailed(false);
    setPaused(false);
    if (!frames) return undefined;
    const timer = setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), FRAME_MS);
    return () => clearInterval(timer);
  }, [exercise.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const box = { height, borderRadius: 20, overflow: 'hidden' as const, backgroundColor: '#FFFFFF' };

  if (gif) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${exercise.name} demo. Tap to ${paused ? 'play' : 'pause'}.`}
        onPress={() => setPaused((p) => !p)}
        style={box}
      >
        <ExpoImage source={gif} style={{ flex: 1 }} contentFit="contain" autoplay={!paused} />
        {paused ? (
          <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, padding: 6 }}>
            <Icon name="pause" size={14} color="#FFFFFF" />
          </View>
        ) : null}
        <Text style={{ position: 'absolute', right: 10, bottom: 8, fontSize: 10, color: '#7A6A55', fontFamily: fonts.body }}>
          {DEMO_CREDIT}
        </Text>
      </Pressable>
    );
  }

  if (frames && !failed) {
    return (
      <View style={box} accessible accessibilityLabel={`${exercise.name}: start and end position`}>
        {frames.map((uri, i) => (
          <Image
            key={uri}
            source={{ uri }}
            resizeMode="contain"
            onError={() => setFailed(true)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: frame === i ? 1 : 0 }}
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

  // No demo for this one: the cues and steps below do the job, no detour out of the app.
  return null;
}

/** Numbered how-to steps, collapsed by default during a workout. */
export function HowTo({ exercise, startOpen = false }: { exercise: Exercise; startOpen?: boolean }) {
  const colors = usePalette();
  const steps = exerciseSteps[exercise.id];
  const [open, setOpen] = useState(startOpen);
  useEffect(() => setOpen(startOpen), [exercise.id, startOpen]);
  if (!steps?.length) return null;
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>How to do it</Label>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} />
        </Row>
      </Pressable>
      {open
        ? steps.map((step, i) => (
            <Row key={i} style={{ alignItems: 'flex-start' }}>
              <Text style={{ width: 22, color: colors.accent, fontFamily: fonts.label, fontSize: 15 }}>{i + 1}</Text>
              <Body style={{ flex: 1 }}>{step}</Body>
            </Row>
          ))
        : <Muted numberOfLines={1}>{steps[0]}</Muted>}
    </View>
  );
}
