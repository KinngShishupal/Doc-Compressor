# Doc Compressor

A bare React Native (0.87, no Expo) Android app that compresses documents on the device. Nothing is uploaded anywhere.

| File type | What happens |
| --- | --- |
| Images (JPG, PNG, WebP, HEIC, BMP) | Downscaled to the level's max size, EXIF rotation applied, re-encoded. Opaque PNG/HEIC/BMP become JPEG. Transparent images stay PNG/WebP. |
| PDF | Each page is re-rendered with `PdfRenderer` at 96, 120 or 150 DPI and written into a new PDF as a JPEG. This works best on scans and photo-heavy PDFs. Text is no longer selectable afterwards. Password-protected PDFs are rejected. |
| DOCX/XLSX/PPTX, ODT/ODS/ODP, EPUB | The zip package is rewritten with maximum deflate, and embedded JPG/PNG/WebP pictures are shrunk in place. The document still opens normally. |
| Anything else (TXT, CSV, GIF, APK, …) | Packed into a maximum-compression `.zip`. |

There are three levels: **Light**, **Balanced** and **Strong**. They're defined in `src/compressionSettings.ts` and sent to the native side with each job.

If the result isn't smaller than the input, the original is kept and the app says so.

Results can be **saved** to `Downloads/DocCompressor`, **shared**, or **opened** in another app.

## Structure

- `App.tsx`: the single screen (level picker, file list, "Choose files" button)
- `src/native/docCompressor.ts`: typed JS bridge to the native module
- `src/hooks/useCompressionQueue.ts`: picked files, and a sequential compression queue with progress
- `src/components/`: `LevelPicker`, `FileCard`
- `android/app/src/main/java/com/kinngshishupal/doccompressor/compress/`
  - `DocCompressorModule.kt`: React methods `pickFiles`, `compress`, `saveToDownloads`, `share`, `open`, `clearCache`, and the `DocCompressorProgress` event
  - `CompressionEngine.kt`: copies the input to the cache, dispatches by type, and keeps whichever file is smaller
  - `ImageCompressor.kt`, `PdfCompressor.kt` (includes a minimal JPEG→PDF writer), `ArchiveCompressor.kt`

## Run

```sh
npm install
npm start
npm run android
```

iOS is not implemented. The JS layer reports "Android only" when the native module is missing.
