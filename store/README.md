# Google Play listing kit

| File | Play Console field |
| --- | --- |
| `screenshots/01…05-*.png` (1080 × 1920) | Phone screenshots (upload in this order) |
| `feature-graphic.png` (1024 × 500) | Feature graphic |
| `../assets/icon-512.png` (512 × 512) | App icon |
| `privacy-policy.html` | Host it publicly and paste the URL into **App content → Privacy policy** |

`privacy-policy.md` has the same text, if you'd rather paste it into a Google Doc or GitHub page.

Before publishing the policy, replace **[DEVELOPER NAME]** and **[CONTACT EMAIL]** in both policy files.

## Hosting the privacy policy

Play needs a public URL that isn't a PDF. Any of these work:

- **GitHub Pages:** put `privacy-policy.html` in a public repo, then enable Pages in the repo's settings.
- **Google Sites** or a public **Google Doc:** paste the text from `privacy-policy.md`.

## Data safety form (App content → Data safety)

The app itself collects nothing, but the Google Mobile Ads SDK does. Google's guide to answering for AdMob: https://developers.google.com/admob/android/privacy/play-data-disclosure

- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes**
- Do you provide a way for users to request that their data is deleted? **No** (the app stores nothing about the user; Google handles ad data)

Data types, each **Collected** and **Shared**, processed ephemerally: **No**, required: **Yes** (users can't turn ads off):

| Data type | Purposes |
| --- | --- |
| Location → Approximate location | Advertising or marketing, Analytics, Fraud prevention |
| App activity → Other app interactions | Advertising or marketing, Analytics |
| App info and performance → Crash logs, Diagnostics | Analytics, Fraud prevention |
| Device or other IDs | Advertising or marketing, Analytics, Fraud prevention |

Also in App content:

- **Ads:** "Yes, my app contains ads".
- **Advertising ID:** "Yes", used for Advertising or marketing and Analytics.
- **Target audience:** 13+ only. Choosing younger ages puts the app under the Families ad rules.

## AdMob before release

1. Create the app in AdMob and add a **Banner** and an **Interstitial** ad unit.
2. Put the app ID in `app.json` → `react-native-google-mobile-ads.android_app_id`. It is a test ID now.
3. Put the two unit IDs in `src/ads/config.ts`. Release builds show no ads until they are set; debug builds always use Google's test ads.
4. In AdMob → Privacy & messaging, create a **GDPR** message (EEA/UK consent form), and optionally a **US states** message.
5. Publish an `app-ads.txt` on the developer website listed in your Play listing, with the line AdMob gives you.

## Regenerating the images

1. Put new full-screen phone captures in `raw/` (keep the file names).
2. Run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File store\make-store-images.ps1
   ```

Captions are set at the top of `make-store-images.ps1`.
