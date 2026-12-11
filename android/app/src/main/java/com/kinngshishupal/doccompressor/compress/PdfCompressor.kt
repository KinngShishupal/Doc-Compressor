package com.kinngshishupal.doccompressor.compress

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.OutputStream
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Shrinks a PDF by re-rendering every page to a JPEG at a reduced resolution and writing a new
 * PDF around those JPEGs. Very effective for scans and photo-heavy PDFs; text becomes part of the
 * page image (no longer selectable).
 */
object PdfCompressor {
  /** Hard cap on rendered page size, to keep memory bounded for huge pages (posters, drawings). */
  private const val MAX_PAGE_PIXELS_SIDE = 2600f

  fun compress(src: File, out: File, level: Level, progress: ProgressListener) {
    val pfd =
      try {
        ParcelFileDescriptor.open(src, ParcelFileDescriptor.MODE_READ_ONLY)
      } catch (e: Exception) {
        throw IOException("Could not open the PDF", e)
      }
    val renderer =
      try {
        PdfRenderer(pfd)
      } catch (e: SecurityException) {
        pfd.close()
        throw IOException("Password-protected PDFs can't be compressed", e)
      } catch (e: Exception) {
        pfd.close()
        throw IOException("This PDF is damaged or not supported", e)
      }

    renderer.use {
      val pageCount = renderer.pageCount
      if (pageCount == 0) throw IOException("The PDF has no pages")
      JpegPdfWriter(out).use { writer ->
        for (i in 0 until pageCount) {
          renderer.openPage(i).use { page ->
            // PdfRenderer reports page size in PostScript points (1/72 inch).
            val widthPt = page.width.toFloat()
            val heightPt = page.height.toFloat()
            var scale = level.pdfDpi / 72f
            val longest = max(widthPt, heightPt) * scale
            if (longest > MAX_PAGE_PIXELS_SIDE) scale *= MAX_PAGE_PIXELS_SIDE / longest

            val bitmap =
              Bitmap.createBitmap(
                max(1, (widthPt * scale).roundToInt()),
                max(1, (heightPt * scale).roundToInt()),
                Bitmap.Config.ARGB_8888,
              )
            try {
              bitmap.eraseColor(Color.WHITE)
              page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
              val jpeg = ByteArrayOutputStream()
              bitmap.compress(Bitmap.CompressFormat.JPEG, level.pdfQuality, jpeg)
              writer.addPage(widthPt, heightPt, bitmap.width, bitmap.height, jpeg.toByteArray())
            } finally {
              bitmap.recycle()
            }
          }
          progress.onProgress((i + 1).toDouble() / pageCount)
        }
      }
    }
  }
}

/** Minimal PDF 1.4 writer: one full-page JPEG (DCTDecode) image per page. */
private class JpegPdfWriter(file: File) : Closeable {
  private val out = CountingOutputStream(BufferedOutputStream(FileOutputStream(file), 64 * 1024))
  private val offsets = HashMap<Int, Long>()
  private val pageIds = mutableListOf<Int>()
  // 1 = catalog, 2 = page tree; everything else is allocated from 3.
  private var nextId = 3
  private var finished = false

  init {
    ascii("%PDF-1.4\n")
    out.write(byteArrayOf(0x25, 0xE2.toByte(), 0xE3.toByte(), 0xCF.toByte(), 0xD3.toByte(), 0x0A))
  }

  fun addPage(widthPt: Float, heightPt: Float, pixelWidth: Int, pixelHeight: Int, jpeg: ByteArray) {
    val imageId = nextId++
    val contentId = nextId++
    val pageId = nextId++
    val w = num(widthPt)
    val h = num(heightPt)

    begin(imageId)
    ascii(
      "<< /Type /XObject /Subtype /Image /Width $pixelWidth /Height $pixelHeight " +
        "/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n"
    )
    out.write(jpeg)
    ascii("\nendstream\nendobj\n")

    val content = "q $w 0 0 $h 0 0 cm /Im0 Do Q".toByteArray(Charsets.US_ASCII)
    begin(contentId)
    ascii("<< /Length ${content.size} >>\nstream\n")
    out.write(content)
    ascii("\nendstream\nendobj\n")

    begin(pageId)
    ascii(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 $w $h] " +
        "/Resources << /XObject << /Im0 $imageId 0 R >> >> /Contents $contentId 0 R >>\nendobj\n"
    )
    pageIds.add(pageId)
  }

  private fun finish() {
    begin(2)
    ascii("<< /Type /Pages /Kids [${pageIds.joinToString(" ") { "$it 0 R" }}] /Count ${pageIds.size} >>\nendobj\n")
    begin(1)
    ascii("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")

    val xref = out.count
    val size = nextId
    ascii("xref\n0 $size\n0000000000 65535 f \n")
    for (id in 1 until size) {
      ascii(String.format(Locale.US, "%010d 00000 n \n", offsets[id] ?: 0L))
    }
    ascii("trailer\n<< /Size $size /Root 1 0 R >>\nstartxref\n$xref\n%%EOF\n")
  }

  override fun close() {
    try {
      if (!finished) {
        finished = true
        finish()
      }
    } finally {
      out.close()
    }
  }

  private fun begin(id: Int) {
    offsets[id] = out.count
    ascii("$id 0 obj\n")
  }

  private fun ascii(s: String) = out.write(s.toByteArray(Charsets.US_ASCII))

  // Always '.' as decimal separator, whatever the device locale.
  private fun num(v: Float) = String.format(Locale.US, "%.2f", v)
}

private class CountingOutputStream(private val inner: OutputStream) : OutputStream() {
  var count = 0L
    private set

  override fun write(b: Int) {
    inner.write(b)
    count++
  }

  override fun write(b: ByteArray, off: Int, len: Int) {
    inner.write(b, off, len)
    count += len
  }

  override fun flush() = inner.flush()

  override fun close() = inner.close()
}
