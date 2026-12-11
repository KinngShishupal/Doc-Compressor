import {
  DeviceEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';

import type { CompressionSettings } from '../compressionSettings';
export type FileKind = 'image' | 'pdf' | 'office' | 'other';

export type PickedFile = {
  uri: string;
  name: string;
  /** -1 when the provider doesn't report a size. */
  size: number;
  mime: string | null;
  kind: FileKind;
};

export type CompressionResult = {
  path: string;
  name: string;
  mime: string;
  method: string;
  originalSize: number;
  compressedSize: number;
  keptOriginal: boolean;
};

type NativeDocCompressor = {
  pickFiles(): Promise<PickedFile[]>;
  compress(
    jobId: string,
    uri: string,
    name: string,
    mime: string | null,
    settings: CompressionSettings,
  ): Promise<CompressionResult>;
  saveToDownloads(path: string, name: string, mime: string): Promise<string>;
  share(path: string, mime: string): Promise<void>;
  open(path: string, mime: string): Promise<void>;
  clearCache(): Promise<void>;
  getFlag(key: string): Promise<boolean>;
  setFlag(key: string, value: boolean): Promise<void>;
};

const native = NativeModules.DocCompressor as NativeDocCompressor | undefined;

function module(): NativeDocCompressor {
  if (!native) {
    throw new Error(
      Platform.OS === 'android'
        ? 'DocCompressor native module is missing — rebuild the app.'
        : 'DocCompressor currently supports Android only.',
    );
  }
  return native;
}

export const isSupported = Platform.OS === 'android' && !!native;

export const DocCompressor = {
  pickFiles: () => module().pickFiles(),
  compress: (
    jobId: string,
    file: Pick<PickedFile, 'uri' | 'name' | 'mime'>,
    settings: CompressionSettings,
  ) => module().compress(jobId, file.uri, file.name, file.mime, settings),
  share: (r: CompressionResult) => module().share(r.path, r.mime),
  open: (r: CompressionResult) => module().open(r.path, r.mime),
  clearCache: () => module().clearCache(),

  /** Persisted boolean; `fallback` is used when the native module isn't available. */
  getFlag: (key: string, fallback = false): Promise<boolean> =>
    native ? native.getFlag(key).catch(() => fallback) : Promise.resolve(fallback),
  setFlag: (key: string, value: boolean): Promise<void> =>
    native ? native.setFlag(key, value).catch(() => {}) : Promise.resolve(),

  async saveToDownloads(r: CompressionResult): Promise<string> {
    // Android 9 and below write to public storage directly and need the legacy permission.
    if (Platform.OS === 'android' && Number(Platform.Version) < 29) {
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      );
      if (status !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error('Storage permission is needed to save to Downloads.');
      }
    }
    return module().saveToDownloads(r.path, r.name, r.mime);
  },

  onProgress(listener: (jobId: string, progress: number) => void) {
    const sub = DeviceEventEmitter.addListener(
      'DocCompressorProgress',
      (e: { jobId: string; progress: number }) => listener(e.jobId, e.progress),
    );
    return () => sub.remove();
  },
};
