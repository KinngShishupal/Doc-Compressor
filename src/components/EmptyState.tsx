import React from 'react';
import { Text, View } from 'react-native';
import { kindStyle, makeStyles } from '../theme';
import { PressableScale } from './PressableScale';

const FEATURES = [
  { kind: 'image', title: 'Images', text: 'Resized & re-encoded' },
  { kind: 'pdf', title: 'PDFs', text: 'Pages re-rendered lighter' },
  { kind: 'office', title: 'Office & EPUB', text: 'Embedded pictures shrunk' },
  { kind: 'other', title: 'Anything else', text: 'Packed into a ZIP' },
] as const;

type Props = {
  onPick: () => void;
  supported: boolean;
};

export function EmptyState({ onPick, supported }: Props) {
  const styles = useStyles();
  return (
    <View>
      <PressableScale
        onPress={onPick}
        disabled={!supported}
        scaleTo={0.98}
        style={styles.drop}
        accessibilityRole="button"
        accessibilityLabel="Choose files to compress">
        <View style={styles.plusRing}>
          <View style={styles.plus}>
            <Text style={styles.plusText}>+</Text>
          </View>
        </View>
        <Text style={styles.dropTitle}>Tap to add files</Text>
        <Text style={styles.dropText}>
          PDF · JPG · PNG · HEIC · DOCX · XLSX · PPTX · and more
        </Text>
        {!supported && (
          <Text style={styles.unsupported}>This build supports Android only.</Text>
        )}
      </PressableScale>

      <View style={styles.grid}>
        {FEATURES.map(f => (
          <View key={f.kind} style={styles.feature}>
            <View
              style={[styles.dot, { backgroundImage: kindStyle[f.kind].gradient }]}>
              <Text style={styles.dotText}>{kindStyle[f.kind].label}</Text>
            </View>
            <Text style={styles.featureTitle}>{f.title}</Text>
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  drop: {
    marginTop: 24,
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    borderRadius: 26,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    backgroundColor: colors.primaryTint,
  },
  plusRing: {
    padding: 8,
    borderRadius: 40,
    backgroundColor: colors.primaryRing,
  },
  plus: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: gradients.brand,
  },
  plusText: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -3 },
  dropTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
  },
  dropText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  unsupported: { color: colors.danger, marginTop: 10, fontSize: 13 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 14,
    rowGap: 12,
  },
  feature: {
    boxShadow: shadows.card,
    width: '48.5%',
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  featureTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  },
  featureText: { color: colors.muted, fontSize: 12, marginTop: 2 },
}));
