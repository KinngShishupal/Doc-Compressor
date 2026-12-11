package com.kinngshishupal.doccompressor.compress

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import androidx.core.content.FileProvider
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.Executors

class DocCompressorModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    const val NAME = "DocCompressor"
    const val EVENT_PROGRESS = "DocCompressorProgress"
    private const val PICK_REQUEST = 7311
    private const val DOWNLOAD_FOLDER = "DocCompressor"
  }

  private val engine = CompressionEngine(reactContext)
  // One job at a time: PDF rendering is memory-hungry.
  private val worker = Executors.newSingleThreadExecutor()
  private val io = Executors.newSingleThreadExecutor()
  private var pickPromise: Promise? = null

  private val activityListener =
    object : ActivityEventListener {
      override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != PICK_REQUEST) return
        val promise = pickPromise ?: return
        pickPromise = null
        if (resultCode != Activity.RESULT_OK || data == null) {
          promise.resolve(Arguments.createArray())
          return
        }
        val uris = mutableListOf<Uri>()
        val clip = data.clipData
        if (clip != null) {
          for (i in 0 until clip.itemCount) clip.getItemAt(i).uri?.let(uris::add)
        } else {
          data.data?.let(uris::add)
        }
        io.execute { promise.resolve(describe(uris)) }
      }

      override fun onNewIntent(intent: Intent) = Unit
    }

  init {
    reactContext.addActivityEventListener(activityListener)
  }

  override fun getName() = NAME

  // ------------------------------------------------------------------ picking

  @ReactMethod
  fun pickFiles(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "App is not in the foreground")
      return
    }
    if (pickPromise != null) {
      promise.reject("E_BUSY", "A file picker is already open")
      return
    }
    val intent =
      Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
        type = "*/*"
        addCategory(Intent.CATEGORY_OPENABLE)
        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
      }
    pickPromise = promise
    try {
      activity.startActivityForResult(intent, PICK_REQUEST)
    } catch (e: ActivityNotFoundException) {
      pickPromise = null
      promise.reject("E_NO_PICKER", "No file picker available on this device", e)
    }
  }

  private fun describe(uris: List<Uri>): WritableArray =
    Arguments.createArray().apply {
      val resolver = reactContext.contentResolver
      for (uri in uris) {
        var name: String? = null
        var size = -1L
        try {
          resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
            if (c.moveToFirst()) {
              val nameIdx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
              val sizeIdx = c.getColumnIndex(OpenableColumns.SIZE)
              if (nameIdx >= 0) name = c.getString(nameIdx)
              if (sizeIdx >= 0 && !c.isNull(sizeIdx)) size = c.getLong(sizeIdx)
            }
          }
        } catch (e: Exception) {
          // Reported with size -1; compression will surface the real error.
        }
        val fileName = name ?: uri.lastPathSegment ?: "file"
        val mime = resolver.getType(uri)
        pushMap(
          Arguments.createMap().apply {
            putString("uri", uri.toString())
            putString("name", fileName)
            putDouble("size", size.toDouble())
            putString("mime", mime)
            putString("kind", Kind.detect(fileName, mime).js)
          }
        )
      }
    }

  // -------------------------------------------------------------- compression

  @ReactMethod
  fun compress(jobId: String, uri: String, name: String, mime: String?, settings: ReadableMap, promise: Promise) {
    worker.execute {
      var lastSent = -1
      try {
        val result =
          engine.compress(jobId, Uri.parse(uri), name, mime, Level.from(settings)) { fraction ->
            val pct = (fraction * 100).toInt().coerceIn(0, 100)
            if (pct != lastSent) {
              lastSent = pct
              emitProgress(jobId, fraction)
            }
          }
        promise.resolve(
          Arguments.createMap().apply {
            putString("path", result.file.absolutePath)
            putString("name", result.name)
            putString("mime", result.mime)
            putString("method", result.method)
            putDouble("originalSize", result.originalSize.toDouble())
            putDouble("compressedSize", result.compressedSize.toDouble())
            putBoolean("keptOriginal", result.keptOriginal)
          }
        )
      } catch (e: Throwable) {
        promise.reject("E_COMPRESS", e.message ?: "Compression failed", e)
      }
    }
  }

  private fun emitProgress(jobId: String, fraction: Double) {
    if (!reactContext.hasActiveReactInstance()) return
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(
        EVENT_PROGRESS,
        Arguments.createMap().apply {
          putString("jobId", jobId)
          putDouble("progress", fraction)
        },
      )
  }

  @ReactMethod fun addListener(eventName: String) = Unit

  @ReactMethod fun removeListeners(count: Double) = Unit

  // ------------------------------------------------------------ result actions

  /** Copies a result into Downloads/DocCompressor. Resolves with a user-facing location. */
  @ReactMethod
  fun saveToDownloads(path: String, name: String, mime: String, promise: Promise) {
    io.execute {
      try {
        val file = ownedFile(path)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val resolver = reactContext.contentResolver
          val values =
            ContentValues().apply {
              put(MediaStore.MediaColumns.DISPLAY_NAME, name)
              put(MediaStore.MediaColumns.MIME_TYPE, mime)
              put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/$DOWNLOAD_FOLDER")
              put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
          val uri =
            resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
              ?: throw IOException("Could not create the file in Downloads")
          try {
            val out = resolver.openOutputStream(uri) ?: throw IOException("Could not write to Downloads")
            out.use { o -> FileInputStream(file).use { it.copyTo(o) } }
            resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
          } catch (e: Exception) {
            resolver.delete(uri, null, null)
            throw e
          }
        } else {
          @Suppress("DEPRECATION")
          val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), DOWNLOAD_FOLDER)
          if (!dir.exists() && !dir.mkdirs()) throw IOException("Could not create Downloads/$DOWNLOAD_FOLDER")
          val dest = uniqueFile(dir, name)
          FileInputStream(file).use { input -> FileOutputStream(dest).use { input.copyTo(it) } }
          MediaScannerConnection.scanFile(reactContext, arrayOf(dest.absolutePath), arrayOf(mime), null)
        }
        promise.resolve("Downloads/$DOWNLOAD_FOLDER")
      } catch (e: Throwable) {
        promise.reject("E_SAVE", e.message ?: "Could not save the file", e)
      }
    }
  }

  @ReactMethod
  fun share(path: String, mime: String, promise: Promise) {
    launchWith(path, promise) { uri ->
      val send =
        Intent(Intent.ACTION_SEND).apply {
          type = mime
          putExtra(Intent.EXTRA_STREAM, uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
      Intent.createChooser(send, "Share compressed file")
    }
  }

  @ReactMethod
  fun open(path: String, mime: String, promise: Promise) {
    launchWith(path, promise) { uri ->
      Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(uri, mime)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
    }
  }

  private fun launchWith(path: String, promise: Promise, build: (Uri) -> Intent) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "App is not in the foreground")
      return
    }
    try {
      val file = ownedFile(path)
      val uri = FileProvider.getUriForFile(reactContext, "${reactContext.packageName}.fileprovider", file)
      activity.startActivity(build(uri))
      promise.resolve(null)
    } catch (e: ActivityNotFoundException) {
      promise.reject("E_NO_APP", "No app on this device can open this file type", e)
    } catch (e: Throwable) {
      promise.reject("E_LAUNCH", e.message ?: "Could not open the file", e)
    }
  }

  // ------------------------------------------------------------ small prefs

  private val prefs by lazy { reactContext.getSharedPreferences("doc_compressor", Context.MODE_PRIVATE) }

  /** Simple persisted booleans for UI state (e.g. whether the tutorial was seen). */
  @ReactMethod
  fun getFlag(key: String, promise: Promise) {
    promise.resolve(prefs.getBoolean(key, false))
  }

  @ReactMethod
  fun setFlag(key: String, value: Boolean, promise: Promise) {
    prefs.edit().putBoolean(key, value).apply()
    promise.resolve(null)
  }

  @ReactMethod
  fun clearCache(promise: Promise) {
    worker.execute {
      engine.clear()
      promise.resolve(null)
    }
  }

  /** Only files we produced (inside cache/compressed) may be shared, opened or saved. */
  private fun ownedFile(path: String): File {
    val file = File(path).canonicalFile
    val root = engine.outputRoot.canonicalFile
    if (!file.path.startsWith(root.path + File.separator) || !file.isFile) {
      throw IOException("The compressed file is no longer available — compress it again")
    }
    return file
  }

  private fun uniqueFile(dir: File, name: String): File {
    var candidate = File(dir, name)
    if (!candidate.exists()) return candidate
    val base = name.substringBeforeLast('.', name)
    val ext = name.substringAfterLast('.', "").let { if (it.isEmpty()) "" else ".$it" }
    var i = 1
    while (candidate.exists()) candidate = File(dir, "$base (${i++})$ext")
    return candidate
  }

  override fun invalidate() {
    reactContext.removeActivityEventListener(activityListener)
    worker.shutdown()
    io.shutdown()
    super.invalidate()
  }
}
