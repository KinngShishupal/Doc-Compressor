package com.kinngshishupal.doccompressor.compress

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.io.IOException

/** Copies the picked file into the cache, runs the right compressor, and picks the smaller result. */
class CompressionEngine(private val context: Context) {

  val outputRoot: File
    get() = File(context.cacheDir, "compressed").apply { mkdirs() }

  private val inputRoot: File
    get() = File(context.cacheDir, "incoming").apply { mkdirs() }

  fun compress(
    jobId: String,
    uri: Uri,
    name: String,
    mime: String?,
    level: Level,
    progress: ProgressListener,
  ): CompressionResult {
    val safeJob = jobId.replace(Regex("[^A-Za-z0-9_-]"), "_")
    val input = File(inputRoot, safeJob)
    val outDir = File(outputRoot, safeJob).apply {
      deleteRecursively()
      mkdirs()
    }
    try {
      copyToCache(uri, input)
      val originalSize = input.length()
      if (originalSize == 0L) throw IOException("The file is empty")

      val base = sanitize(baseNameOf(name))
      val ext = extensionOf(name)
      val kind = Kind.detect(name, mime)

      val result: CompressionResult =
        when (kind) {
          Kind.IMAGE -> {
            val tmp = File(outDir, "tmp")
            val out = ImageCompressor.compress(input, tmp, name, level)
            finish(tmp, File(outDir, "${base}_compressed.${out.extension}"), out.mime, out.description, input, name, mime, originalSize)
          }
          Kind.PDF -> {
            val tmp = File(outDir, "tmp")
            PdfCompressor.compress(input, tmp, level, progress)
            finish(tmp, File(outDir, "${base}_compressed.pdf"), "application/pdf", "Pages re-rendered at ${level.pdfDpi} DPI", input, name, mime, originalSize)
          }
          Kind.OFFICE -> {
            val tmp = File(outDir, "tmp")
            val shrunk = ArchiveCompressor.compressPackage(input, tmp, level, progress)
            val what = if (shrunk > 0) "$shrunk embedded image${if (shrunk == 1) "" else "s"} shrunk + repacked" else "Repacked with maximum compression"
            finish(tmp, File(outDir, "${base}_compressed.$ext"), mime ?: "application/octet-stream", what, input, name, mime, originalSize)
          }
          Kind.OTHER -> {
            val tmp = File(outDir, "tmp")
            ArchiveCompressor.zipSingleFile(input, sanitize(name), tmp, progress)
            finish(tmp, File(outDir, "${sanitize(name)}.zip"), "application/zip", "Packed into a ZIP archive", input, name, mime, originalSize)
          }
        }
      progress.onProgress(1.0)
      return result
    } catch (e: OutOfMemoryError) {
      outDir.deleteRecursively()
      throw IOException("The file is too large to process on this device")
    } catch (e: Exception) {
      outDir.deleteRecursively()
      throw e
    } finally {
      input.delete()
    }
  }

  /**
   * Uses the compressed file if it actually saved space; otherwise hands back the original so the
   * user never ends up with a bigger file.
   */
  private fun finish(
    compressed: File,
    target: File,
    compressedMime: String,
    method: String,
    original: File,
    originalName: String,
    originalMime: String?,
    originalSize: Long,
  ): CompressionResult {
    val size = compressed.length()
    if (size in 1 until originalSize) {
      if (!compressed.renameTo(target)) throw IOException("Could not write the result")
      return CompressionResult(target, target.name, compressedMime, method, originalSize, size, keptOriginal = false)
    }
    compressed.delete()
    val kept = File(target.parentFile, sanitize(originalName))
    original.copyTo(kept, overwrite = true)
    return CompressionResult(
      kept,
      kept.name,
      originalMime ?: "application/octet-stream",
      "Already well compressed — original kept",
      originalSize,
      originalSize,
      keptOriginal = true,
    )
  }

  private fun copyToCache(uri: Uri, dest: File) {
    val input =
      context.contentResolver.openInputStream(uri) ?: throw IOException("Could not read the selected file")
    input.use { src -> FileOutputStream(dest).use { src.copyTo(it, 64 * 1024) } }
  }

  fun clear() {
    outputRoot.deleteRecursively()
    inputRoot.deleteRecursively()
  }

  private fun sanitize(name: String) = name.replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001f]"), "_").take(120).ifBlank { "file" }
}
