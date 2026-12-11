import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import type { Level } from '../compressionSettings';
import { makeStyles } from '../theme';

const OPTIONS: { value: Level; title: string; hint: string }[] = [
  { value: 'low', title: 'Light', hint: 'Best quality' },
  { value: 'medium', title: 'Balanced', hint: 'Recommended' },
  { value: 'high', title: 'Strong', hint: 'Smallest' },
];

const PAD = 5;

type Props = {
  value: Level;
  onChange: (level: Level) => void;
};

/** Segmented control with a gradient pill that slides to the selection. */
export function LevelPicker({ value, onChange }: Props) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const segment = width > 0 ? (width - PAD * 2) / OPTIONS.length : 0;
  const index = OPTIONS.findIndex(o => o.value === value);
  const x = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(x, {
      toValue: index,
      useNativeDriver: true,
      speed: 18,
      bounciness: 7,
    }).start();
  }, [index, x]);

  return (
    <View
      style={styles.track}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="radiogroup">
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            {
              width: segment,
              transform: [
                {
                  translateX: x.interpolate({
                    inputRange: [0, OPTIONS.length - 1],
                    outputRange: [0, segment * (OPTIONS.length - 1)],
                  }),
                },
              ],
            },
          ]}
        />
      )}
      {OPTIONS.map(o => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={styles.option}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}>
            <Text style={[styles.title, selected && styles.titleOn]}>
              {o.title}
            </Text>
            <Text style={[styles.hint, selected && styles.hintOn]}>
              {o.hint}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  track: {
    boxShadow: shadows.card,
    flexDirection: 'row',
    padding: PAD,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pill: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderRadius: 15,
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
  },
  option: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  title: { fontSize: 15, fontWeight: '700', color: colors.muted },
  titleOn: { color: '#fff' },
  hint: { fontSize: 11, color: colors.faint, marginTop: 2 },
  hintOn: { color: 'rgba(255,255,255,0.8)' },
}));
