import React from 'react';
import { Text, View } from 'react-native';
import { makeStyles } from '../theme';
import { formatBytes, savedPercent } from '../utils/format';

type Props = {
  before: number;
  after: number;
  files: number;
};

/** Gradient hero card with the running total of space saved. */
export function StatsCard({ before, after, files }: Props) {
  const styles = useStyles();
  const pct = savedPercent(before, after);
  const remaining = before > 0 ? Math.max(0.02, after / before) : 1;

  return (
    <View style={styles.card}>
      <View style={styles.orb} />
      <View style={styles.row}>
        <View>
          <Text style={styles.label}>SPACE SAVED</Text>
          <Text style={styles.big}>{formatBytes(before - after)}</Text>
        </View>
        <View style={styles.pctBadge}>
          <Text style={styles.pct}>−{pct}%</Text>
        </View>
      </View>

      <View style={styles.compare}>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${remaining * 100}%` }]} />
        </View>
        <View style={styles.row}>
          <Text style={styles.small}>
            {formatBytes(before)} → {formatBytes(after)}
          </Text>
          <Text style={styles.small}>
            {files} file{files === 1 ? '' : 's'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ gradients, shadows }) => ({
  card: {
    marginTop: 20,
    borderRadius: 26,
    padding: 20,
    overflow: 'hidden',
    backgroundImage: gradients.hero,
    boxShadow: shadows.glow,
  },
  orb: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -70,
    top: -90,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  big: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  pctBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pct: { color: '#fff', fontSize: 22, fontWeight: '800' },
  compare: { marginTop: 18, gap: 8 },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: 4, backgroundColor: '#fff' },
  small: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
}));
