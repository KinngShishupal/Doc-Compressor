package com.kinngshishupal.doccompressor.compress

import java.io.BufferedOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.util.zip.CRC32
import java.util.zip.Deflater
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream

object ArchiveCompressor {

  /**
   * Office Open XML (docx/xlsx/pptx), OpenDocument and EPUB files are zip packages. We rewrite the
   * package with maximum deflate and shrink the pictures inside it, keeping every entry name so the
   * document still opens normally.
   */
  fun compressPackage(src: File, out: File, level: Level, progress: ProgressListener): Int {
    var imagesShrunk = 0
    val zip =
      try {
        ZipFile(src)
      } catch (e: Exception) {
        throw IOException("This document is damaged or password-protected", e)
      }
    zip.use {
      val entries = zip.entries().toList()
      // ODF and EPUB require "mimetype" to be the first entry, stored uncompressed.
      val ordered = entries.sortedBy { if (it.name == "mimetype") 0 else 1 }
      ZipOutputStream(BufferedOutputStream(FileOutputStream(out), 64 * 1024)).use { zos ->
        zos.setLevel(Deflater.BEST_COMPRESSION)
        ordered.forEachIndexed { index, entry ->
          if (entry.isDirectory) {
            zos.putNextEntry(ZipEntry(entry.name))
            zos.closeEntry()
          } else {
            var data = zip.getInputStream(entry).use { it.readBytes() }
            val ext = extensionOf(entry.name)
            if (isMediaPath(entry.name)) {
              ImageCompressor.recompressEmbedded(data, ext, level)?.let {
                data = it
                imagesShrunk++
              }
            }
            val newEntry = ZipEntry(entry.name)
            if (entry.name == "mimetype") {
              val crc = CRC32().apply { update(data) }
              newEntry.method = ZipEntry.STORED
              newEntry.size = data.size.toLong()
              newEntry.compressedSize = data.size.toLong()
              newEntry.crc = crc.value
            }
            zos.putNextEntry(newEntry)
            zos.write(data)
            zos.closeEntry()
          }
          progress.onProgress((index + 1).toDouble() / ordered.size)
        }
      }
    }
    return imagesShrunk
  }

  /** Anything we can't re-encode gets packed into a maximum-compression .zip. */
  fun zipSingleFile(src: File, entryName: String, out: File, progress: ProgressListener) {
    val total = src.length().coerceAtLeast(1L)
    ZipOutputStream(BufferedOutputStream(FileOutputStream(out), 64 * 1024)).use { zos ->
      zos.setLevel(Deflater.BEST_COMPRESSION)
      zos.putNextEntry(ZipEntry(entryName))
      FileInputStream(src).use { input ->
        val buffer = ByteArray(64 * 1024)
        var done = 0L
        while (true) {
          val read = input.read(buffer)
          if (read < 0) break
          zos.write(buffer, 0, read)
          done += read
          progress.onProgress(done.toDouble() / total)
        }
      }
      zos.closeEntry()
    }
  }

  /** Pictures live in word/media, ppt/media, xl/media, Pictures/ (ODF) or images/ (EPUB). */
  private fun isMediaPath(path: String) = extensionOf(path) in setOf("jpg", "jpeg", "png", "webp")
}
