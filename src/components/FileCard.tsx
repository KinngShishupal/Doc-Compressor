import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import type { Job } from '../hooks/useCompressionQueue';
import { kindStyle, makeStyles, useTheme } from '../theme';
import { formatBytes, savedPercent } from '../utils/format';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

type Props = {
  job: Job;
  currentSettingsKey: string;
  onSave: (job: Job) => void;
  onShare: (job: Job) => void;
  onOpen: (job: Job) => void;
  onRetry: (job: Job) => void;
  onRemove: (job: Job) => void;
};

export function FileCard({
  job,
  currentSettingsKey,
  onSave,
  onShare,
  onOpen,
  onRetry,
  onRemove,
}: Props) {
  const styles = useStyles();
  const { file, status, result } = job;
  const kind = kindStyle[file.kind];
  const originalSize = result?.originalSize ?? file.size;
  const busy = status === 'queued' || status === 'working';
  const done = status === 'done' && result;
  const shrunk = done && !result.keptOriginal;

  // Slide/fade in when the card appears.
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      useNativeDriver: true,
      speed: 14,
      bounciness: 6,
    }).start();
  }, [enter]);

  // Smooth progress bar.
  const progress = useRef(new Animated.Value(job.progress)).current;
  useEffect(() => {
    Animated.timing(progress, {
      toValue: Math.max(0.03, job.progress),
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [job.progress, progress]);

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: enter,
          transform: [
            {
              translateY: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        },
      ]}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundImage: kind.gradient }]}>
          <Text style={styles.iconText}>{kind.label}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {shrunk ? result.name : file.name}
          </Text>
          <View style={styles.sizes}>
            <Text style={[styles.size, shrunk && styles.sizeOld]}>
              {formatBytes(originalSize)}
            </Text>
            {shrunk && (
              <Text style={styles.sizeNew}>
                {'  →  '}
                {formatBytes(result.compressedSize)}
              </Text>
            )}
          </View>
        </View>

        {shrunk ? (
          <View style={styles.savedBadge}>
            <Text style={styles.savedText}>
              −{savedPercent(result.originalSize, result.compressedSize)}%
            </Text>
          </View>
        ) : (
          !busy && (
            <Pressable
              onPress={() => onRemove(job)}
              hitSlop={10}
              style={styles.close}
              accessibilityLabel={`Remove ${file.name}`}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          )
        )}
      </View>

      {busy && (
        <View style={styles.progressBlock}>
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                {
                  width: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.status}>
            {status === 'queued'
              ? 'In queue…'
              : `Compressing  ${Math.round(job.progress * 100)}%`}
          </Text>
        </View>
      )}

      {status === 'error' && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{job.error}</Text>
          <ActionButton icon="refresh" label="Retry" onPress={() => onRetry(job)} />
        </View>
      )}

      {done && (
        <>
          <Text style={styles.method}>{result.method}</Text>
          <View style={styles.actions}>
            <ActionButton
              icon="download"
              label="Save"
              primary
              grow
              onPress={() => onSave(job)}
            />
            <ActionButton
              icon="share"
              label="Share"
              grow
              onPress={() => onShare(job)}
            />
            <ActionButton
              icon="open"
              label="Open"
              grow
              onPress={() => onOpen(job)}
            />
            {job.settingsKey !== currentSettingsKey && (
              <ActionButton
                icon="refresh"
                accessibilityLabel="Compress again with the current level"
                onPress={() => onRetry(job)}
              />
            )}
          </View>
        </>
      )}
    </Animated.View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  primary,
  grow,
  accessibilityLabel,
}: {
  icon: IconName;
  label?: string;
  onPress: () => void;
  primary?: boolean;
  /** Share the row's width equally with the other growing buttons. */
  grow?: boolean;
  accessibilityLabel?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tint = primary ? '#fff' : colors.text;
  return (
    <PressableScale
      onPress={onPress}
      containerStyle={grow && styles.grow}
      style={[
        styles.button,
        !label && styles.iconOnly,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}>
      <Icon name={icon} size={18} color={tint} strokeWidth={2.2} />
      {label && (
        <Text style={[styles.buttonText, { color: tint }]}>{label}</Text>
      )}
    </PressableScale>
  );
}

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  card: {
    boxShadow: shadows.card,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sizes: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  size: { fontSize: 13, color: colors.muted },
  sizeOld: { textDecorationLine: 'line-through', color: colors.faint },
  sizeNew: { fontSize: 13, fontWeight: '700', color: colors.success },
  savedBadge: {
    backgroundColor: colors.successSoft,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  savedText: { color: colors.success, fontWeight: '800', fontSize: 15 },
  close: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  closeText: { color: colors.muted, fontSize: 12 },
  progressBlock: { gap: 6 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4, backgroundImage: gradients.progress },
  status: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.dangerSoft,
    borderRadius: 16,
    padding: 10,
  },
  errorText: { flex: 1, color: colors.danger, fontSize: 13 },
  method: { fontSize: 12, color: colors.muted },
  actions: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
  button: {
    height: 46,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  iconOnly: { width: 46, paddingHorizontal: 0 },
  buttonPrimary: {
    backgroundImage: gradients.brand,
    boxShadow: shadows.soft,
  },
  buttonSecondary: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonText: { fontSize: 14, fontWeight: '700', letterSpacing: 0.2 },
}));
