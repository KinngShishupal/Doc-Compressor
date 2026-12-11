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

These answers match the app as built:

- Does your app collect or share any of the required user data types? **No**
- Is all of the user data collected by your app encrypted in transit? Not applicable (nothing is collected)
- Do you provide a way for users to request that their data is deleted? Not applicable

The release build requests no internet permission. Only debug builds do (`android/app/src/debug/AndroidManifest.xml`), so they can reach the Metro dev server.

## Regenerating the images

1. Put new full-screen phone captures in `raw/` (keep the file names).
2. Run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File store\make-store-images.ps1
   ```

Captions are set at the top of `make-store-images.ps1`.
