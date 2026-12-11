import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { makeStyles } from '../theme';

// Same artwork as the launcher icon (scripts/generate-icons.js), on its 108-unit canvas.
const PAGE =
  'M42,32 H60 L70,42 V72 A4,4 0 0 1 66,76 H42 A4,4 0 0 1 38,72 V36 A4,4 0 0 1 42,32 Z';
const FOLD = 'M60,32 V42 H70 Z';
const GLYPH = ['M48,45 L54,51 L60,45', 'M45,57 L63,57', 'M48,69 L54,63 L60,69'];

/** App mark: a document page being squeezed. */
export function Logo({ size = 44 }: { size?: number }) {
  const styles = useStyles();
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size * 0.3 },
      ]}>
      <Svg width={size} height={size} viewBox="18 18 72 72">
        <Path d={PAGE} fill="#FFFFFF" />
        <Path d={FOLD} fill="#FFC9D1" />
        {GLYPH.map(d => (
          <Path
            key={d}
            d={d}
            stroke="#E11D48"
            strokeWidth={3.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}

const useStyles = makeStyles(({ gradients, shadows }) => ({
  tile: {
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
  },
}));
