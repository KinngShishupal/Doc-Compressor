import React from 'react';
import { Text, View } from 'react-native';
import { makeStyles } from '../theme';
import { NothingSelected } from './NothingSelected';
import { PressableScale } from './PressableScale';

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

      <NothingSelected />
    </View>
  );
}

const useStyles = makeStyles(({ colors, gradients }) => ({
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
}));
