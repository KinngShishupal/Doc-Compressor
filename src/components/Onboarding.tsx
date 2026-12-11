import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Level } from '../compressionSettings';
import type { Job } from '../hooks/useCompressionQueue';
import { kindStyle, makeStyles } from '../theme';
import { FileCard } from './FileCard';
import { LevelPicker } from './LevelPicker';
import { Logo } from './Logo';
import { PressableScale } from './PressableScale';

type Page = {
  key: string;
  title: string;
  text: string;
  Art: React.ComponentType;
};

const PAGES: Page[] = [
  {
    key: 'welcome',
    title: 'Welcome to Doc Compressor',
    text: 'Make PDFs, photos and Office files smaller in seconds. Compression happens right on your phone, so your files are never uploaded.',
    Art: WelcomeArt,
  },
  {
    key: 'pick',
    title: 'Pick your files',
    text: 'Tap “Choose files” and select one or many. PDFs, images, Word, Excel, PowerPoint and more are supported.',
    Art: PickArt,
  },
  {
    key: 'level',
    title: 'Choose how hard to squeeze',
    text: 'Light keeps the best quality, Strong makes the smallest files. Balanced is a great place to start.',
    Art: LevelArt,
  },
  {
    key: 'result',
    title: 'Save or share the result',
    text: 'See how much space you saved, then save to Downloads, share or open it. If a file can’t get smaller, the original is kept.',
    Art: ResultArt,
  },
];

type Props = { onDone: () => void };

/** First-run walkthrough: swipeable pages with a live preview of each step. */
export function Onboarding({ onDone }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Page>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);
  const last = index === PAGES.length - 1;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  const finish = useCallback(() => {
    Animated.timing(fade, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start(() => onDone());
  }, [fade, onDone]);

  const goTo = useCallback(
    (i: number) => {
      list.current?.scrollToIndex({ index: i, animated: true });
      setIndex(i);
    },
    [],
  );

  // Hardware back steps backwards, and closes the tutorial from the first page.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index > 0) {
        goTo(index - 1);
      } else {
        finish();
      }
      return true;
    });
    return () => sub.remove();
  }, [index, goTo, finish]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <Animated.View
      style={[styles.overlay, { opacity: fade }]}
      accessibilityViewIsModal>
      <View style={styles.glow} pointerEvents="none" />

      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.step}>
          {index + 1} / {PAGES.length}
        </Text>
        {!last && (
          <Pressable onPress={finish} hitSlop={12} accessibilityRole="button">
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        )}
      </View>

      <Animated.FlatList
        ref={list}
        data={PAGES}
        keyExtractor={p => p.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={onMomentumEnd}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        renderItem={({ item, index: i }) => (
          <View style={[styles.page, { width }]}>
            <Animated.View
              style={[
                styles.art,
                {
                  opacity: scrollX.interpolate({
                    inputRange: [(i - 0.6) * width, i * width, (i + 0.6) * width],
                    outputRange: [0, 1, 0],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      scale: scrollX.interpolate({
                        inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                        outputRange: [0.85, 1, 0.85],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}>
              <item.Art />
            </Animated.View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.dots}>
          {PAGES.map((p, i) => (
            <Animated.View
              key={p.key}
              style={[
                styles.dot,
                {
                  opacity: scrollX.interpolate({
                    inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                    outputRange: [0.3, 1, 0.3],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      scaleX: scrollX.interpolate({
                        inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                        outputRange: [1, 3, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
        <PressableScale
          onPress={() => (last ? finish() : goTo(index + 1))}
          style={styles.cta}
          accessibilityRole="button">
          <Text style={styles.ctaText}>{last ? 'Get started' : 'Next'}</Text>
        </PressableScale>
      </View>
    </Animated.View>
  );
}

// ------------------------------------------------------------------ artwork

/** Loops `value` 0→1 forever (unless the user prefers reduced motion). */
const SMOOTH = Easing.inOut(Easing.sin);

function useLoop(duration: number, easing = SMOOTH) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true }),
    );
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (!cancelled && !reduce) {
          anim.start();
        }
      });
    return () => {
      cancelled = true;
      anim.stop();
    };
  }, [value, duration, easing]);
  return value;
}

function WelcomeArt() {
  const styles = useStyles();
  const t = useLoop(2400);
  return (
    <View style={styles.center}>
      <Animated.View
        style={[
          styles.halo,
          {
            opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 0.8, 0.35] }),
            transform: [
              { scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.9, 1.08, 0.9] }) },
            ],
          },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -8, 0] }) },
          ],
        }}>
        <Logo size={112} />
      </Animated.View>
      <View style={styles.badge}>
        <View style={styles.badgeDot} />
        <Text style={styles.badgeText}>On-device compression</Text>
      </View>
    </View>
  );
}

const FLYING = [
  { kind: 'pdf', x: -110, y: -70 },
  { kind: 'image', x: 115, y: -40 },
  { kind: 'office', x: -60, y: 95 },
] as const;

function PickArt() {
  const styles = useStyles();
  const t = useLoop(2600, Easing.linear);
  return (
    <View style={styles.center}>
      <Animated.View
        style={[
          styles.halo,
          {
            opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
            transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.2] }) }],
          },
        ]}
      />
      {FLYING.map((f, i) => {
        // Each tile starts a third of a loop after the previous one.
        const start = i / FLYING.length;
        const phase = Animated.modulo(Animated.add(t, 1 - start), 1);
        return (
          <Animated.View
            key={f.kind}
            style={[
              styles.tile,
              { backgroundImage: kindStyle[f.kind].gradient },
              {
                opacity: phase.interpolate({
                  inputRange: [0, 0.15, 0.7, 0.85],
                  outputRange: [0, 1, 1, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  { translateX: phase.interpolate({ inputRange: [0, 0.85], outputRange: [f.x, 0], extrapolate: 'clamp' }) },
                  { translateY: phase.interpolate({ inputRange: [0, 0.85], outputRange: [f.y, 0], extrapolate: 'clamp' }) },
                  { scale: phase.interpolate({ inputRange: [0, 0.85], outputRange: [1, 0.4], extrapolate: 'clamp' }) },
                ],
              },
            ]}>
            <Text style={styles.tileText}>{kindStyle[f.kind].label}</Text>
          </Animated.View>
        );
      })}
      <View style={styles.plus}>
        <Text style={styles.plusText}>+</Text>
      </View>
      <View style={styles.fakeButton}>
        <Text style={styles.fakeButtonText}>+  Choose files</Text>
      </View>
    </View>
  );
}

const LEVELS: Level[] = ['low', 'medium', 'high'];

function LevelArt() {
  const styles = useStyles();
  const [i, setI] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setI(v => (v + 1) % LEVELS.length), 1500);
    return () => clearInterval(id);
  }, []);
  const sizes = ['3.1 MB', '2.0 MB', '1.2 MB'];
  return (
    <View style={styles.center}>
      <View style={styles.preview} pointerEvents="none">
        <LevelPicker value={LEVELS[i]} onChange={() => {}} />
      </View>
      <Text style={styles.estimate}>
        8.0 MB  →  <Text style={styles.estimateStrong}>{sizes[i]}</Text>
      </Text>
    </View>
  );
}

const DEMO_JOB: Job = {
  id: 'demo',
  status: 'done',
  progress: 1,
  settingsKey: 'demo',
  file: { uri: '', name: 'Report.pdf', size: 8_400_000, mime: 'application/pdf', kind: 'pdf' },
  result: {
    path: '',
    name: 'Report_compressed.pdf',
    mime: 'application/pdf',
    method: 'Pages re-rendered at 120 DPI',
    originalSize: 8_400_000,
    compressedSize: 2_100_000,
    keptOriginal: false,
  },
};

const noop = () => {};

function ResultArt() {
  const styles = useStyles();
  return (
    <View style={styles.center}>
      <View style={styles.preview} pointerEvents="none">
        <FileCard
          job={DEMO_JOB}
          currentSettingsKey="demo"
          onSave={noop}
          onShare={noop}
          onOpen={noop}
          onRetry={noop}
          onRemove={noop}
        />
      </View>
    </View>
  );
}

// ------------------------------------------------------------------- styles

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 480,
    backgroundImage: gradients.glow,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  step: { color: colors.faint, fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  skip: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  page: { flex: 1, paddingHorizontal: 28, justifyContent: 'center' },
  art: { height: 300, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 26,
    letterSpacing: -0.4,
  },
  text: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
  },
  bottom: { paddingHorizontal: 22, gap: 22 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  cta: {
    alignItems: 'center',
    borderRadius: 22,
    paddingVertical: 17,
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
  },
  ctaText: { color: '#fff', fontSize: 17, fontWeight: '800' },

  halo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.primaryRing,
  },
  badge: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.successSoft,
    transform: [{ translateY: 90 }],
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  badgeText: { color: colors.success, fontSize: 12, fontWeight: '800' },

  tile: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.card,
  },
  tileText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  plus: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
  },
  plusText: { color: '#fff', fontSize: 44, fontWeight: '300', marginTop: -4 },
  fakeButton: {
    position: 'absolute',
    bottom: -4,
    transform: [{ translateY: 120 }],
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fakeButtonText: { color: colors.primary, fontSize: 14, fontWeight: '800' },

  preview: { width: '100%' },
  estimate: { color: colors.muted, fontSize: 15, fontWeight: '600', marginTop: 22 },
  estimateStrong: { color: colors.success, fontWeight: '800' },
}));
