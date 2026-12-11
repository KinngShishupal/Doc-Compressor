import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Text,
  View,
} from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon } from './Icon';

/**
 * Empty-list illustration: two ghost documents drift on either side while the centre
 * document is squeezed between pulsing chevrons, over soft expanding rings.
 * Respects the system "reduce motion" setting.
 */
export function NothingSelected() {
  const styles = useStyles();
  const { colors } = useTheme();

  const float = useRef(new Animated.Value(0)).current;
  const ringA = useRef(new Animated.Value(0)).current;
  const ringB = useRef(new Animated.Value(0)).current;
  const squeeze = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const smooth = Easing.inOut(Easing.sin);
    const ring = (v: Animated.Value) =>
      Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration: 2800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      );
    const animations = [
      Animated.loop(
        Animated.timing(float, {
          toValue: 1,
          duration: 3600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ),
      ring(ringA),
      Animated.sequence([Animated.delay(1400), ring(ringB)]),
      Animated.loop(
        Animated.sequence([
          Animated.timing(squeeze, {
            toValue: 1,
            duration: 650,
            easing: smooth,
            useNativeDriver: true,
          }),
          Animated.delay(300),
          Animated.timing(squeeze, {
            toValue: 0,
            duration: 650,
            easing: smooth,
            useNativeDriver: true,
          }),
          Animated.delay(900),
        ]),
      ),
    ];

    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (!cancelled && !reduce) {
          animations.forEach(a => a.start());
        }
      });
    return () => {
      cancelled = true;
      animations.forEach(a => a.stop());
    };
  }, [float, ringA, ringB, squeeze]);

  // A full sine-ish bob over one loop; `phase` flips direction for the other ghost.
  const bob = (amount: number, phase: 1 | -1) =>
    float.interpolate({
      inputRange: [0, 0.25, 0.5, 0.75, 1],
      outputRange: [0, -amount * phase, 0, amount * phase, 0],
    });

  const ringStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
    transform: [
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] }) },
    ],
  });

  const chevronShift = (dir: 1 | -1) => ({
    opacity: squeeze.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
    transform: [
      {
        translateY: squeeze.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 9 * dir],
        }),
      },
    ],
  });

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel="No files selected yet">
      <View style={styles.stage} pointerEvents="none">
        <Animated.View style={[styles.ring, ringStyle(ringA)]} />
        <Animated.View style={[styles.ring, ringStyle(ringB)]} />

        <Animated.View
          style={[
            styles.ghost,
            styles.ghostLeft,
            { transform: [{ translateY: bob(7, 1) }, { rotate: '-14deg' }] },
          ]}>
          <SkeletonLines />
        </Animated.View>
        <Animated.View
          style={[
            styles.ghost,
            styles.ghostRight,
            { transform: [{ translateY: bob(7, -1) }, { rotate: '14deg' }] },
          ]}>
          <SkeletonLines />
        </Animated.View>

        <Animated.View
          style={[styles.center, { transform: [{ translateY: bob(4, 1) }] }]}>
          <Animated.View style={chevronShift(1)}>
            <Icon name="chevronDown" size={26} color={colors.primary} strokeWidth={2.6} />
          </Animated.View>
          <Animated.View
            style={[
              styles.doc,
              {
                transform: [
                  {
                    scaleY: squeeze.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.8],
                    }),
                  },
                  {
                    scaleX: squeeze.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.04],
                    }),
                  },
                ],
              },
            ]}>
            <View style={styles.fold} />
            <View style={[styles.docLine, styles.w70]} />
            <View style={[styles.docLine, styles.w90]} />
            <View style={[styles.docLine, styles.w55]} />
          </Animated.View>
          <Animated.View style={chevronShift(-1)}>
            <Icon name="chevronUp" size={26} color={colors.primary} strokeWidth={2.6} />
          </Animated.View>
        </Animated.View>
      </View>

      <Text style={styles.title}>Nothing selected yet</Text>
      <Text style={styles.text}>
        Pick a few files and they’ll show up here, ready to shrink.
      </Text>
    </View>
  );
}

function SkeletonLines() {
  const styles = useStyles();
  return (
    <>
      <View style={[styles.ghostLine, styles.w70]} />
      <View style={[styles.ghostLine, styles.w90]} />
      <View style={[styles.ghostLine, styles.w55]} />
    </>
  );
}

const STAGE = 200;
// Rings grow to 1.25× this, so they stay inside the stage.
const RING = 155;

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  wrap: { alignItems: 'center', marginTop: 18, paddingBottom: 8 },
  center: { alignItems: 'center' },
  stage: {
    width: '100%',
    height: STAGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  ghost: {
    position: 'absolute',
    width: 62,
    height: 80,
    borderRadius: 12,
    padding: 10,
    gap: 7,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    boxShadow: shadows.card,
  },
  ghostLeft: { left: '50%', marginLeft: -118 },
  ghostRight: { left: '50%', marginLeft: 56 },
  ghostLine: { height: 5, borderRadius: 3, backgroundColor: colors.border },
  doc: {
    width: 74,
    height: 94,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    justifyContent: 'center',
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
    overflow: 'hidden',
  },
  fold: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 18,
    height: 18,
    borderBottomLeftRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  docLine: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  w55: { width: '55%' },
  w70: { width: '70%' },
  w90: { width: '90%' },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 10,
  },
  text: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 30,
    lineHeight: 19,
  },
}));
