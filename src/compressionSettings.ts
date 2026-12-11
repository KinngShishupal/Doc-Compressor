export type Level = 'low' | 'medium' | 'high';

/** Everything the native compressor can be tuned with. */
export type CompressionSettings = {
  /** JPEG/WebP quality for images and pictures inside Office files, 5–100. */
  imageQuality: number;
  /** Longest side an image may keep, in pixels. */
  maxImageSide: number;
  /** Resolution PDF pages are re-rendered at. */
  pdfDpi: number;
  /** JPEG quality of re-rendered PDF pages, 5–100. */
  pdfQuality: number;
};

export const PRESETS: Record<Level, CompressionSettings> = {
  low: { imageQuality: 85, maxImageSide: 3000, pdfDpi: 150, pdfQuality: 80 },
  medium: { imageQuality: 70, maxImageSide: 2048, pdfDpi: 120, pdfQuality: 65 },
  high: { imageQuality: 50, maxImageSide: 1440, pdfDpi: 96, pdfQuality: 50 },
};

/** Stable identity for a set of settings, used to tell whether a result is outdated. */
export function settingsKey(s: CompressionSettings): string {
  return [s.imageQuality, s.maxImageSide, s.pdfDpi, s.pdfQuality].join('|');
}
