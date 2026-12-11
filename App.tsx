import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StatusBar,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { PRESETS, settingsKey, type Level } from './src/compressionSettings';
import { EmptyState } from './src/components/EmptyState';
import { FileCard } from './src/components/FileCard';
import { LevelPicker } from './src/components/LevelPicker';
import { Logo } from './src/components/Logo';
import { PressableScale } from './src/components/PressableScale';
import { StatsCard } from './src/components/StatsCard';
import { useCompressionQueue, type Job } from './src/hooks/useCompressionQueue';
import { DocCompressor, isSupported } from './src/native/docCompressor';
import { makeStyles, useTheme } from './src/theme';
import { errorMessage } from './src/utils/format';

function App() {
  return (
    <SafeAreaProvider>
      <ThemedStatusBar />
      <HomeScreen />
    </SafeAreaProvider>
  );
}

function HomeScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [level, setLevel] = useState<Level>('medium');
  const settings = PRESETS[level];
  const currentKey = settingsKey(settings);
  const { jobs, addFiles, retry, remove, clear } = useCompressionQueue(settings);

  const totals = useMemo(() => {
    let before = 0;
    let after = 0;
    let files = 0;
    let busy = 0;
    for (const j of jobs) {
      if (j.status === 'done' && j.result) {
        before += j.result.originalSize;
        after += j.result.compressedSize;
        files++;
      } else if (j.status === 'queued' || j.status === 'working') {
        busy++;
      }
    }
    return { before, after, files, busy };
  }, [jobs]);

  const pick = useCallback(async () => {
    try {
      addFiles(await DocCompressor.pickFiles());
    } catch (e) {
      Alert.alert('Could not pick files', errorMessage(e));
    }
  }, [addFiles]);

  const run = useCallback(
    async (task: () => Promise<unknown>, failTitle: string) => {
      try {
        await task();
      } catch (e) {
        Alert.alert(failTitle, errorMessage(e));
      }
    },
    [],
  );

  const onSave = useCallback(
    (job: Job) =>
      run(async () => {
        const where = await DocCompressor.saveToDownloads(job.result!);
        ToastAndroid.show(`Saved to ${where}`, ToastAndroid.SHORT);
      }, 'Could not save'),
    [run],
  );
  const onShare = useCallback(
    (job: Job) => run(() => DocCompressor.share(job.result!), 'Could not share'),
    [run],
  );
  const onOpen = useCallback(
    (job: Job) => run(() => DocCompressor.open(job.result!), 'Could not open'),
    [run],
  );
  const onRetry = useCallback((job: Job) => retry(job.id), [retry]);
  const onRemove = useCallback((job: Job) => remove(job.id), [remove]);

  return (
    <View style={styles.screen}>
      <View style={styles.glow} pointerEvents="none" />
      <FlatList
        data={jobs}
        keyExtractor={j => j.id}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120 },
        ]}
        ItemSeparatorComponent={Separator}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.brandRow}>
              <Logo />
              <View style={styles.brandText}>
                <Text style={styles.title}>Doc Compressor</Text>
                <Text style={styles.tagline}>Smaller files, same documents</Text>
              </View>
              <View style={styles.offline}>
                <View style={styles.offlineDot} />
                <Text style={styles.offlineText}>On-device</Text>
              </View>
            </View>

            {totals.files > 0 && (
              <StatsCard
                before={totals.before}
                after={totals.after}
                files={totals.files}
              />
            )}

            <Text style={styles.section}>Compression level</Text>
            <LevelPicker value={level} onChange={setLevel} />

            {jobs.length > 0 && (
              <View style={styles.listHeader}>
                <Text style={styles.section}>
                  Files{' '}
                  <Text style={styles.count}>
                    {totals.busy > 0 ? `· ${totals.busy} in progress` : `· ${jobs.length}`}
                  </Text>
                </Text>
                <Pressable onPress={clear} hitSlop={8} style={styles.clearChip}>
                  <Text style={styles.clearText}>Clear all</Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState onPick={pick} supported={isSupported} />
        }
        renderItem={({ item }) => (
          <FileCard
            job={item}
            currentSettingsKey={currentKey}
            onSave={onSave}
            onShare={onShare}
            onOpen={onOpen}
            onRetry={onRetry}
            onRemove={onRemove}
          />
        )}
      />

      <View
        pointerEvents="none"
        style={[styles.statusScrim, { height: insets.top + 14 }]}
      />

      <View
        pointerEvents="box-none"
        style={[styles.footer, { paddingBottom: insets.bottom + 18 }]}>
        <PressableScale
          onPress={pick}
          disabled={!isSupported}
          style={[styles.fab, !isSupported && styles.disabled]}
          accessibilityRole="button"
          accessibilityLabel="Add files">
          <Text style={styles.fabPlus}>+</Text>
          <Text style={styles.fabText}>
            {jobs.length > 0 ? 'Add more files' : 'Choose files'}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}

function ThemedStatusBar() {
  const { scheme } = useTheme();
  return (
    <StatusBar barStyle={scheme === "dark" ? "light-content" : "dark-content"} />
  );
}

function Separator() {
  const styles = useStyles();
  return <View style={styles.separator} />;
}

const useStyles = makeStyles(({ colors, gradients, shadows }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 420,
    backgroundImage: gradients.glow,
  },
  content: { paddingHorizontal: 18 },
  headerBlock: { paddingBottom: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  brandText: { flex: 1 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  tagline: { fontSize: 13, color: colors.muted, marginTop: 2 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.successSoft,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
    boxShadow: '0px 0px 6px rgba(52,229,160,0.9)',
  },
  offlineText: { color: colors.success, fontSize: 11, fontWeight: '700' },
  section: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginTop: 26,
    marginBottom: 12,
  },
  count: { color: colors.faint, fontWeight: '600', letterSpacing: 0.4 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  clearChip: {
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearText: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  separator: { height: 12 },
  statusScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundImage: gradients.headerFade,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 36,
    backgroundImage: gradients.footerFade,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 22,
    paddingVertical: 17,
    backgroundImage: gradients.brand,
    boxShadow: shadows.glow,
  },
  fabPlus: { color: '#fff', fontSize: 24, fontWeight: '400', marginTop: -2 },
  fabText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  disabled: { opacity: 0.4 },
}));

export default App;
