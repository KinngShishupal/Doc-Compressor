// Jest stand-in for the native AdMob module: no ads in tests.
const noop = () => {};
const consentInfo = {
  canRequestAds: false,
  privacyOptionsRequirementStatus: 'NOT_REQUIRED',
};

export const TestIds = {
  ADAPTIVE_BANNER: 'test-banner',
  INTERSTITIAL: 'test-interstitial',
};
export const BannerAdSize = { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' };
export const AdEventType = { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' };
export const AdsConsentPrivacyOptionsRequirementStatus = {
  REQUIRED: 'REQUIRED',
  NOT_REQUIRED: 'NOT_REQUIRED',
};
export const AdsConsent = {
  gatherConsent: () => Promise.resolve(consentInfo),
  getConsentInfo: () => Promise.resolve(consentInfo),
  showPrivacyOptionsForm: () => Promise.resolve(consentInfo),
};
export const InterstitialAd = {
  createForAdRequest: () => ({
    addAdEventListener: () => noop,
    load: noop,
    show: () => Promise.resolve(),
  }),
};
export const BannerAd = () => null;
export default () => ({ initialize: () => Promise.resolve([]) });
