import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { makeStyles } from '../theme';
import { AD_UNITS } from './config';

type Props = {
  ready: boolean;
  privacyOptionsRequired: boolean;
  onPrivacyOptions: () => void;
};

/**
 * Anchored adaptive banner in its own labelled strip, so it can't be mistaken for app
 * content. Nothing is shown (no empty strip) until an ad has actually loaded.
 */
export function AdBanner({ ready, privacyOptionsRequired, onPrivacyOptions }: Props) {
  const styles = useStyles();
  const [loaded, setLoaded] = useState(false);

  if (!ready || !AD_UNITS.banner) {
    return null;
  }

  return (
    <View style={loaded ? styles.strip : styles.hidden}>
      {loaded && (
        <View style={styles.labelRow}>
          <Text style={styles.label}>Advertisement</Text>
          {privacyOptionsRequired && (
            <Pressable onPress={onPrivacyOptions} hitSlop={10} accessibilityRole="button">
              <Text style={styles.link}>Ad privacy</Text>
            </Pressable>
          )}
        </View>
      )}
      <View style={styles.ad}>
        <BannerAd
          unitId={AD_UNITS.banner}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setLoaded(false)}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  strip: {
    marginTop: 14,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    marginHorizontal: -18,
  },
  // Kept mounted (so the ad can load) but takes no space until it has.
  hidden: { height: 0, overflow: 'hidden' },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 4,
  },
  label: {
    color: colors.faint,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  link: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  ad: { alignItems: 'center' },
}));
