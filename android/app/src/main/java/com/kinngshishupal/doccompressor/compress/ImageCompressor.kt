package com.kinngshishupal.doccompressor.compress

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.media.ExifInterface
import android.os.Build
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import kotlin.math.max
import kotlin.math.roundToInt

object ImageCompressor {

  data class Output(val mime: String, val extension: String, val description: String)

  /**
   * Downscales and re-encodes a standalone image. Opaque images become JPEG; images with
   * transparency stay PNG / WebP so the transparency survives.
   */
  fun compress(src: File, out: File, sourceName: String, level: Level): Output {
    val bytes = src.readBytes()
    val ext = extensionOf(sourceName)
    val bitmap = decode(bytes, level.maxImageSide)
      ?: throw IOException("This image format can't be decoded")
    try {
      val format: Bitmap.CompressFormat
      val output: Output
      when {
        bitmap.hasAlpha() && ext == "webp" -> {
          format = webpLossy()
          output = Output("image/webp", "webp", "Resized & re-encoded WebP")
        }
        bitmap.hasAlpha() && hasTransparentPixels(bitmap) -> {
          format = Bitmap.CompressFormat.PNG
          output = Output("image/png", "png", "Resized PNG (kept transparency)")
        }
        else -> {
          format = Bitmap.CompressFormat.JPEG
          val from = if (ext == "jpg" || ext == "jpeg") "JPEG" else ext.uppercase()
          output = Output("image/jpeg", "jpg", if (from == "JPEG") "Resized & re-encoded JPEG" else "$from → JPEG")
        }
      }
      val toWrite = if (format == Bitmap.CompressFormat.JPEG && bitmap.hasAlpha()) flattenOnWhite(bitmap) else bitmap
      FileOutputStream(out).use { stream ->
        if (!toWrite.compress(format, level.imageQuality, stream)) throw IOException("Could not encode the image")
      }
      if (toWrite !== bitmap) toWrite.recycle()
      return output
    } finally {
      bitmap.recycle()
    }
  }

  /**
   * Re-encodes an image embedded in an Office / ODF / EPUB package, keeping its original format
   * (the package refers to it by file name). Returns null if it couldn't be made smaller.
   */
  fun recompressEmbedded(bytes: ByteArray, ext: String, level: Level): ByteArray? {
    val format =
      when (ext) {
        "jpg", "jpeg" -> Bitmap.CompressFormat.JPEG
        "png" -> Bitmap.CompressFormat.PNG
        "webp" -> webpLossy()
        else -> return null
      }
    val bitmap =
      try {
        decode(bytes, level.maxImageSide)
      } catch (e: Throwable) {
        null
      } ?: return null
    return try {
      val buffer = ByteArrayOutputStream(bytes.size / 2)
      if (!bitmap.compress(format, level.imageQuality, buffer)) return null
      buffer.toByteArray().takeIf { it.size < bytes.size }
    } catch (e: Throwable) {
      null
    } finally {
      bitmap.recycle()
    }
  }

  /** Decodes [bytes] with its longest side capped at [maxSide] and EXIF orientation applied. */
  private fun decode(bytes: ByteArray, maxSide: Int): Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

    var sample = 1
    val longest = max(bounds.outWidth, bounds.outHeight)
    while (longest / (sample * 2) >= maxSide) sample *= 2

    val opts = BitmapFactory.Options().apply { inSampleSize = sample }
    var bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts) ?: return null

    val side = max(bitmap.width, bitmap.height)
    if (side > maxSide) {
      val scale = maxSide.toFloat() / side
      val scaled =
        Bitmap.createScaledBitmap(
          bitmap,
          max(1, (bitmap.width * scale).roundToInt()),
          max(1, (bitmap.height * scale).roundToInt()),
          true,
        )
      if (scaled !== bitmap) bitmap.recycle()
      bitmap = scaled
    }
    return applyExifRotation(bytes, bitmap)
  }

  private fun applyExifRotation(bytes: ByteArray, bitmap: Bitmap): Bitmap {
    val orientation =
      try {
        ExifInterface(ByteArrayInputStream(bytes))
          .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
      } catch (e: Exception) {
        ExifInterface.ORIENTATION_NORMAL
      }
    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(270f); matrix.postScale(-1f, 1f) }
      else -> return bitmap
    }
    val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    if (rotated !== bitmap) bitmap.recycle()
    return rotated
  }

  /** Samples the image to see whether the alpha channel is actually used. */
  private fun hasTransparentPixels(bitmap: Bitmap): Boolean {
    val stepX = max(1, bitmap.width / 64)
    val stepY = max(1, bitmap.height / 64)
    var y = 0
    while (y < bitmap.height) {
      var x = 0
      while (x < bitmap.width) {
        if (Color.alpha(bitmap.getPixel(x, y)) < 250) return true
        x += stepX
      }
      y += stepY
    }
    return false
  }

  private fun flattenOnWhite(bitmap: Bitmap): Bitmap {
    val flat = Bitmap.createBitmap(bitmap.width, bitmap.height, Bitmap.Config.ARGB_8888)
    Canvas(flat).apply {
      drawColor(Color.WHITE)
      drawBitmap(bitmap, 0f, 0f, Paint(Paint.FILTER_BITMAP_FLAG))
    }
    return flat
  }

  @Suppress("DEPRECATION")
  private fun webpLossy(): Bitmap.CompressFormat =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
}
