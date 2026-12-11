import { TestIds } from 'react-native-google-mobile-ads';

/**
 * AdMob ad unit IDs from the AdMob console (Apps → Doc Compressor → Ad units).
 * Also replace `android_app_id` in app.json with the real app ID before publishing.
 *
 * Debug builds always use Google's test ads, so tapping them during development can't get
 * the AdMob account flagged. Release builds show no ads until these are filled in.
 */
const PRODUCTION_UNITS = {
  banner: '', // e.g. 'ca-app-pub-1234567890123456/1111111111'
  interstitial: '', // e.g. 'ca-app-pub-1234567890123456/2222222222'
};

export const AD_UNITS = __DEV__
  ? { banner: TestIds.ADAPTIVE_BANNER, interstitial: TestIds.INTERSTITIAL }
  : PRODUCTION_UNITS;

/** Minimum time between two interstitials. */
export const INTERSTITIAL_MIN_GAP_MS = 3 * 60 * 1000;

/** No interstitial during the first minute after the app opens. */
export const INTERSTITIAL_GRACE_MS = 60 * 1000;
