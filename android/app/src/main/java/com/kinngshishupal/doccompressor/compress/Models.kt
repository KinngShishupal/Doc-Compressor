package com.kinngshishupal.doccompressor.compress

import com.facebook.react.bridge.ReadableMap
import java.io.File
import java.util.Locale

/**
 * How hard to squeeze. The presets are defined in JS (src/compressionSettings.ts) and sent with
 * every job; here they are only clamped to safe ranges.
 */
data class Level(
  /** JPEG/WebP quality (1–100) for standalone images and images embedded in Office files. */
  val imageQuality: Int,
  /** Longest side, in pixels, that an image is allowed to keep. */
  val maxImageSide: Int,
  /** Resolution PDF pages are re-rendered at. */
  val pdfDpi: Int,
  /** JPEG quality (1–100) of re-rendered PDF pages. */
  val pdfQuality: Int,
) {
  companion object {
    private val BALANCED = Level(imageQuality = 70, maxImageSide = 2048, pdfDpi = 120, pdfQuality = 65)

    fun from(map: ReadableMap?): Level {
      if (map == null) return BALANCED
      fun int(key: String, fallback: Int, min: Int, max: Int) =
        (if (map.hasKey(key) && !map.isNull(key)) map.getDouble(key).toInt() else fallback).coerceIn(min, max)
      return Level(
        imageQuality = int("imageQuality", BALANCED.imageQuality, 5, 100),
        maxImageSide = int("maxImageSide", BALANCED.maxImageSide, 320, 8000),
        pdfDpi = int("pdfDpi", BALANCED.pdfDpi, 36, 300),
        pdfQuality = int("pdfQuality", BALANCED.pdfQuality, 5, 100),
      )
    }
  }
}

enum class Kind(val js: String) {
  IMAGE("image"),
  PDF("pdf"),
  OFFICE("office"),
  OTHER("other");

  companion object {
    private val IMAGE_EXT = setOf("jpg", "jpeg", "png", "webp", "heic", "heif", "bmp")
    /** Zip-based document formats whose embedded images we can shrink. */
    val OFFICE_EXT =
      setOf("docx", "docm", "dotx", "xlsx", "xlsm", "xltx", "pptx", "pptm", "potx", "odt", "ods", "odp", "odg", "epub")

    fun detect(name: String, mime: String?): Kind {
      val ext = extensionOf(name)
      val m = mime?.lowercase(Locale.US).orEmpty()
      return when {
        m == "application/pdf" || ext == "pdf" -> PDF
        ext in OFFICE_EXT -> OFFICE
        // GIFs may be animated; re-encoding would flatten them, so they get zipped instead.
        ext in IMAGE_EXT || (m.startsWith("image/") && m != "image/gif" && m != "image/svg+xml") -> IMAGE
        else -> OTHER
      }
    }
  }
}

data class CompressionResult(
  val file: File,
  val name: String,
  val mime: String,
  /** Short human-readable description of what was done. */
  val method: String,
  val originalSize: Long,
  val compressedSize: Long,
  /** True when compression couldn't beat the original, so the original bytes were kept. */
  val keptOriginal: Boolean,
)

fun interface ProgressListener {
  fun onProgress(fraction: Double)
}

fun extensionOf(name: String): String = name.substringAfterLast('.', "").lowercase(Locale.US)

fun baseNameOf(name: String): String = name.substringBeforeLast('.', name).ifBlank { "file" }
