import { TestIds } from 'react-native-google-mobile-ads';

/**
 * AdMob ad unit IDs from the AdMob console (Apps → Doc Compressor → Ad units).
 * The AdMob app ID lives in app.json (`react-native-google-mobile-ads.android_app_id`).
 *
 * Debug builds always use Google's test ads, so tapping them during development can't get
 * the AdMob account flagged. Release builds show no ads until these are filled in.
 */
const PRODUCTION_UNITS = {
  banner: 'ca-app-pub-8284285672679424/5750212511', // "Home banner"
  interstitial: 'ca-app-pub-8284285672679424/5297293086', // "After batch interstitial"
};

export const AD_UNITS = __DEV__
  ? { banner: TestIds.ADAPTIVE_BANNER, interstitial: TestIds.INTERSTITIAL }
  : PRODUCTION_UNITS;

/** Minimum time between two interstitials. */
export const INTERSTITIAL_MIN_GAP_MS = 3 * 60 * 1000;

/** No interstitial during the first minute after the app opens. */
export const INTERSTITIAL_GRACE_MS = 60 * 1000;
