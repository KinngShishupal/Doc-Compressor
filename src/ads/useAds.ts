import { useCallback, useEffect, useRef, useState } from 'react';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  InterstitialAd,
  type AdsConsentInfo,
} from 'react-native-google-mobile-ads';
import { AD_UNITS, INTERSTITIAL_GRACE_MS, INTERSTITIAL_MIN_GAP_MS } from './config';

export type AdsState = {
  /** Consent is settled and the SDK is initialized: ads may be requested. */
  ready: boolean;
  /** The user is in a region (e.g. EU/UK) where an "ad privacy" entry point is required. */
  privacyOptionsRequired: boolean;
  showPrivacyOptions: () => void;
};

/**
 * Collects ad consent (Google UMP: shows the consent form only where the law requires it),
 * then initializes the Mobile Ads SDK. Pass `enabled = false` to postpone it, e.g. while the
 * first-run tutorial is on screen.
 */
export function useAdsSetup(enabled: boolean): AdsState {
  const [ready, setReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const started = useRef(false);

  const apply = useCallback(async (info: AdsConsentInfo) => {
    setPrivacyOptionsRequired(
      info.privacyOptionsRequirementStatus ===
        AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    );
    if (info.canRequestAds) {
      await mobileAds().initialize();
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled || started.current || !AD_UNITS.banner) {
      return;
    }
    started.current = true;
    AdsConsent.gatherConsent()
      .catch(() => AdsConsent.getConsentInfo()) // form failed: use what we already know
      .then(apply)
      .catch(() => {}); // no ads this session
  }, [enabled, apply]);

  const showPrivacyOptions = useCallback(() => {
    AdsConsent.showPrivacyOptionsForm()
      .then(apply)
      .catch(() => {});
  }, [apply]);

  return { ready, privacyOptionsRequired, showPrivacyOptions };
}

/**
 * Keeps one interstitial preloaded. `maybeShow()` shows it only if one is loaded, the app has
 * been open for a minute, and the last one was at least INTERSTITIAL_MIN_GAP_MS ago.
 */
export function useInterstitial(ready: boolean) {
  const ad = useRef<InterstitialAd | null>(null);
  const loaded = useRef(false);
  const lastShown = useRef(Date.now() - INTERSTITIAL_MIN_GAP_MS + INTERSTITIAL_GRACE_MS);

  useEffect(() => {
    if (!ready || !AD_UNITS.interstitial) {
      return;
    }
    const interstitial = InterstitialAd.createForAdRequest(AD_UNITS.interstitial);
    ad.current = interstitial;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const subs = [
      interstitial.addAdEventListener(AdEventType.LOADED, () => {
        loaded.current = true;
      }),
      interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        loaded.current = false;
        lastShown.current = Date.now();
        interstitial.load();
      }),
      interstitial.addAdEventListener(AdEventType.ERROR, () => {
        loaded.current = false;
        retry = setTimeout(() => interstitial.load(), 60_000);
      }),
    ];
    interstitial.load();

    return () => {
      subs.forEach(unsubscribe => unsubscribe());
      if (retry) {
        clearTimeout(retry);
      }
      ad.current = null;
      loaded.current = false;
    };
  }, [ready]);

  return useCallback(() => {
    if (
      ad.current &&
      loaded.current &&
      Date.now() - lastShown.current >= INTERSTITIAL_MIN_GAP_MS
    ) {
      loaded.current = false;
      ad.current.show().catch(() => {});
    }
  }, []);
}
