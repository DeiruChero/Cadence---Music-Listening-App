package expo.modules.musiclibrary

import android.content.ClipData
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioManager
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import expo.modules.v2.legacyAppContext
import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.Record
import io.github.expo.modules.v2.react.androidContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

@Record
data class AudioTrackRecord(
  val id: String,
  val uri: String,
  val title: String,
  val artist: String,
  val album: String,
  val albumId: String,
  val artistId: String,
  val durationMs: Double,
  val trackNumber: Int,
  val year: Int,
  val folderPath: String,
  val folderName: String,
  val filename: String,
  val artworkUri: String?,
  val genre: String,
  val composer: String,
  val dateModified: Double,
  val dateAdded: Double
)

@Record
data class PlaybackEnvironmentRecord(
  val volume: Int,
  val maxVolume: Int,
  val muted: Boolean,
  val inCall: Boolean
)

@ExpoModule("MusicLibrary")
class MusicLibraryModule : Module() {
  private val effects = AudioEffectsController()
  @JS
  suspend fun getAudioTracks(): List<AudioTrackRecord> = withContext(Dispatchers.IO) {
    val resolver = androidContext.contentResolver
    val collection: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    } else {
      MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    }

    val projection = mutableListOf(
      MediaStore.Audio.Media._ID,
      MediaStore.Audio.Media.TITLE,
      MediaStore.Audio.Media.ARTIST,
      MediaStore.Audio.Media.ALBUM,
      MediaStore.Audio.Media.ALBUM_ID,
      MediaStore.Audio.Media.ARTIST_ID,
      MediaStore.Audio.Media.DURATION,
      MediaStore.Audio.Media.TRACK,
      MediaStore.Audio.Media.YEAR,
      MediaStore.Audio.Media.DISPLAY_NAME,
      MediaStore.Audio.Media.DATE_ADDED,
      MediaStore.Audio.Media.DATE_MODIFIED,
      MediaStore.Audio.Media.COMPOSER,
      MediaStore.Audio.Media.DATA
    )

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      projection.add(MediaStore.Audio.Media.RELATIVE_PATH)
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      projection.add(MediaStore.Audio.Media.GENRE)
    }

    val selection = buildString {
      append("${MediaStore.Audio.Media.DURATION} >= ?")
      append(" AND ${MediaStore.Audio.Media.IS_RINGTONE} = 0")
      append(" AND ${MediaStore.Audio.Media.IS_ALARM} = 0")
      append(" AND ${MediaStore.Audio.Media.IS_NOTIFICATION} = 0")
    }

    val tracks = mutableListOf<AudioTrackRecord>()
    resolver.query(
      collection,
      projection.toTypedArray(),
      selection,
      arrayOf("15000"),
      "${MediaStore.Audio.Media.TITLE} COLLATE NOCASE ASC"
    )?.use { cursor ->
      val idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
      val titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
      val artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
      val albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
      val albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID)
      val artistIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST_ID)
      val durationCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
      val trackCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TRACK)
      val yearCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.YEAR)
      val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME)
      val addedCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED)
      val modifiedCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_MODIFIED)
      val composerCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.COMPOSER)
      val dataCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATA)
      val relativeCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        cursor.getColumnIndex(MediaStore.Audio.Media.RELATIVE_PATH)
      } else {
        -1
      }
      val genreCol = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        cursor.getColumnIndex(MediaStore.Audio.Media.GENRE)
      } else {
        -1
      }

      while (cursor.moveToNext()) {
        val id = cursor.getLong(idCol)
        val filename = cursor.stringOr(nameCol, "Unknown")
        val folderPath = resolveFolderPath(cursor, relativeCol, dataCol)
        val albumId = cursor.longOr(albumIdCol, 0L)
        val artworkUri = if (albumId > 0L) {
          ContentUris.withAppendedId(
            Uri.parse("content://media/external/audio/albumart"),
            albumId
          ).toString()
        } else {
          null
        }

        tracks.add(
          AudioTrackRecord(
            id = id.toString(),
            uri = ContentUris.withAppendedId(collection, id).toString(),
            title = cursor.stringOr(titleCol, filename.substringBeforeLast('.')),
            artist = cursor.stringOr(artistCol, "Unknown artist").normalizeUnknown("Unknown artist"),
            album = cursor.stringOr(albumCol, "Unknown album").normalizeUnknown("Unknown album"),
            albumId = albumId.toString(),
            artistId = cursor.longOr(artistIdCol, 0L).toString(),
            durationMs = cursor.longOr(durationCol, 0L).toDouble(),
            trackNumber = normalizeTrackNumber(cursor.intOr(trackCol, 0)),
            year = cursor.intOr(yearCol, 0),
            folderPath = folderPath,
            folderName = folderPath.trimEnd('/').substringAfterLast('/').ifBlank { "Storage" },
            filename = filename,
            artworkUri = artworkUri,
            genre = if (genreCol >= 0) {
              cursor.stringOr(genreCol, "Unknown genre").normalizeUnknown("Unknown genre")
            } else {
              "Unknown genre"
            },
            composer = cursor.stringOr(composerCol, "Unknown composer").normalizeUnknown("Unknown composer"),
            dateModified = cursor.longOr(modifiedCol, 0L).toDouble() * 1000.0,
            dateAdded = cursor.longOr(addedCol, 0L).toDouble() * 1000.0
          )
        )
      }
    }

    tracks
  }

  @JS
  suspend fun getTrackArtwork(trackId: String): String? = withContext(Dispatchers.IO) {
    val id = trackId.toLongOrNull() ?: return@withContext null
    val custom = customArtworkFile(androidContext, trackId)
    if (custom.exists() && custom.length() > 0L) {
      return@withContext Uri.fromFile(custom).toString()
    }
    if (artworkHiddenFile(androidContext, trackId).exists()) {
      return@withContext null
    }
    val cache = File(androidContext.cacheDir, "track-art-$id.jpg")
    if (cache.exists() && cache.length() > 0L) {
      return@withContext Uri.fromFile(cache).toString()
    }

    val collection: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    } else {
      MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    }
    val trackUri = ContentUris.withAppendedId(collection, id)
    val embedded = readEmbeddedArtwork(trackUri)
    if (embedded != null && embedded.isNotEmpty()) {
      cache.writeBytes(embedded)
      return@withContext Uri.fromFile(cache).toString()
    }

    // Fall back to the album art file recorded by MediaStore. The albumart content
    // provider is skipped because it often returns another album's cover.
    val albumFile = albumArtFile(trackUri)
    if (albumFile != null) {
      albumFile.copyTo(cache, overwrite = true)
      return@withContext Uri.fromFile(cache).toString()
    }

    null
  }

  // Home screen widgets reject updates that carry large bitmaps.
  @JS
  suspend fun writeWidgetArtwork(sourceUri: String, destinationUri: String, size: Int): Boolean = withContext(Dispatchers.IO) {
    try {
      val bytes = openSourceStream(androidContext, sourceUri)?.use { it.readBytes() } ?: return@withContext false
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
      val shortest = minOf(bounds.outWidth, bounds.outHeight)
      if (shortest <= 0) return@withContext false
      var sample = 1
      while (shortest / (sample * 2) >= size) sample *= 2
      val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
        ?: return@withContext false
      val side = minOf(decoded.width, decoded.height)
      val square = Bitmap.createBitmap(decoded, (decoded.width - side) / 2, (decoded.height - side) / 2, side, side)
      val target = minOf(side, size)
      val scaled = if (target < side) Bitmap.createScaledBitmap(square, target, target, true) else square
      val path = Uri.parse(destinationUri).path ?: return@withContext false
      val destination = File(path)
      destination.parentFile?.mkdirs()
      destination.outputStream().use { scaled.compress(Bitmap.CompressFormat.JPEG, 90, it) }
      true
    } catch (_: Exception) {
      false
    }
  }

  @JS
  suspend fun getArtworkColor(sourceUri: String): String? = withContext(Dispatchers.IO) {
    try {
      val bytes = openSourceStream(androidContext, sourceUri)?.use { it.readBytes() } ?: return@withContext null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
      val shortest = minOf(bounds.outWidth, bounds.outHeight)
      if (shortest <= 0) return@withContext null
      var sample = 1
      while (shortest / (sample * 2) >= 48) sample *= 2
      val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
        ?: return@withContext null
      val small = Bitmap.createScaledBitmap(decoded, 32, 32, true)
      val pixels = IntArray(32 * 32)
      small.getPixels(pixels, 0, 32, 0, 0, 32, 32)
      // Group pixels by hue and weight colourful ones so the widget picks up the artwork's character.
      val weights = FloatArray(13)
      val sums = Array(13) { FloatArray(3) }
      val hsv = FloatArray(3)
      for (pixel in pixels) {
        android.graphics.Color.colorToHSV(pixel, hsv)
        val bucket = if (hsv[1] < 0.18f || hsv[2] < 0.12f) 12 else ((hsv[0] / 30f).toInt() % 12)
        val weight = if (bucket == 12) 0.25f else 0.5f + hsv[1] * hsv[2] * 2f
        weights[bucket] += weight
        sums[bucket][0] += android.graphics.Color.red(pixel) * weight
        sums[bucket][1] += android.graphics.Color.green(pixel) * weight
        sums[bucket][2] += android.graphics.Color.blue(pixel) * weight
      }
      val best = weights.indices.maxByOrNull { weights[it] } ?: return@withContext null
      val total = weights[best]
      if (total <= 0f) return@withContext null
      val r = (sums[best][0] / total).toInt().coerceIn(0, 255)
      val g = (sums[best][1] / total).toInt().coerceIn(0, 255)
      val b = (sums[best][2] / total).toInt().coerceIn(0, 255)
      String.format(java.util.Locale.US, "#%02X%02X%02X", r, g, b)
    } catch (_: Exception) {
      null
    }
  }

  @JS
  fun setAppShortcuts(search: String, shuffle: String, resume: String) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1) return
    try {
      val context = androidContext
      val manager = context.getSystemService(android.content.pm.ShortcutManager::class.java) ?: return
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)?.component ?: return
      val icon = context.applicationInfo.icon
      val shortcuts = listOf("search" to search, "shuffle" to shuffle, "resume" to resume).mapIndexed { index, (id, label) ->
        android.content.pm.ShortcutInfo.Builder(context, "cadence_$id")
          .setShortLabel(label)
          .setLongLabel(label)
          .setIcon(android.graphics.drawable.Icon.createWithResource(context, icon))
          .setRank(index)
          .setIntent(Intent(Intent.ACTION_VIEW, Uri.parse("cadence://$id")).setComponent(launch))
          .build()
      }
      manager.dynamicShortcuts = shortcuts
    } catch (_: Exception) {
      // Shortcuts are optional when the launcher limits updates.
    }
  }

  @JS
  fun getPlaybackEnvironment(): PlaybackEnvironmentRecord {
    HeadsetBridge.start(androidContext)
    val audio = androidContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val volume = audio.getStreamVolume(AudioManager.STREAM_MUSIC)
    val maxVolume = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
    val muted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      audio.isStreamMute(AudioManager.STREAM_MUSIC) || volume == 0
    } else {
      volume == 0
    }
    return PlaybackEnvironmentRecord(volume, maxVolume, muted, HeadsetBridge.isInCall(audio))
  }

  @JS
  suspend fun getTrackLyrics(trackId: String): String? = withContext(Dispatchers.IO) {
    val id = trackId.toLongOrNull() ?: return@withContext null
    val collection: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    } else {
      MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    }
    readTrackLyrics(androidContext, ContentUris.withAppendedId(collection, id))
  }

  @JS
  suspend fun setCustomArtwork(trackId: String, sourceUri: String): String? = withContext(Dispatchers.IO) {
    try {
      val destination = customArtworkFile(androidContext, trackId)
      openSourceStream(androidContext, sourceUri)?.use { input ->
        destination.outputStream().use { output -> input.copyTo(output) }
      } ?: return@withContext null
      artworkHiddenFile(androidContext, trackId).delete()
      Uri.fromFile(destination).toString()
    } catch (_: Exception) {
      null
    }
  }

  @JS
  fun clearCustomArtwork(trackId: String) {
    customArtworkFile(androidContext, trackId).delete()
  }

  @JS
  suspend fun saveImageToGallery(sourceUri: String): Boolean = withContext(Dispatchers.IO) {
    writeImageToGallery(androidContext, sourceUri)
  }

  @JS
  fun getAudioOutputs(): String = listAudioOutputs(androidContext)

  @JS
  fun startHeadsetMonitor() {
    HeadsetBridge.start(androidContext)
    HeadsetBridge.onActionQueued = { emitHeadsetAction() }
  }

  private fun emitHeadsetAction() {
    try {
      val reactContext = legacyAppContext.reactContext ?: return
      val emitterClass = Class.forName("com.facebook.react.modules.core.DeviceEventManagerModule" + '$' + "RCTDeviceEventEmitter")
      val emitter = reactContext.javaClass.getMethod("getJSModule", Class::class.java).invoke(reactContext, emitterClass)
      emitterClass.getMethod("emit", String::class.java, Any::class.java).invoke(emitter, "CadenceHeadsetAction", null)
    } catch (_: Exception) {
      // Polling still drains the headset queue if the JS event cannot be delivered.
    }
  }

  @JS
  fun consumeHeadsetAction(): String {
    HeadsetBridge.start(androidContext)
    return HeadsetBridge.consume()
  }

  @JS
  fun updateLockScreenState(stateJson: String) {
    LockScreenBridge.onLaunch = { emitLockScreenLaunch() }
    LockScreenBridge.onUnlock = { emitDeviceUnlocked() }
    LockScreenBridge.updateState(androidContext, stateJson)
  }

  @JS
  fun consumeLockScreenLaunch(): Boolean {
    return LockScreenBridge.consumeLaunch()
  }

  @JS
  fun ensureLockScreenAccess(): Boolean {
    val allowed = LockScreenBridge.canLaunchOverLockScreen(androidContext)
    if (!allowed) {
      LockScreenBridge.ensureLaunchAccess(androidContext)
    }
    return allowed
  }

  @JS
  fun isKeyguardLocked(): Boolean {
    return LockScreenBridge.isKeyguardLocked(androidContext)
  }

  @JS
  fun setLockScreenWindow(keepScreenOn: Boolean, overLockScreen: Boolean) {
    val activity = currentActivity() ?: return
    LockScreenBridge.applyWindowFlags(activity, keepScreenOn, overLockScreen)
  }

  @JS
  fun leaveLockScreen() {
    LockScreenBridge.cancelLaunchNotification(androidContext)
    val activity = currentActivity() ?: return
    LockScreenBridge.applyWindowFlags(activity, false, false)
  }

  @JS
  fun dismissLockScreen() {
    leaveLockScreen()
    val activity = currentActivity() ?: return
    activity.runOnUiThread {
      activity.moveTaskToBack(true)
    }
  }

  private fun emitLockScreenLaunch() {
    emitJsEvent("CadenceLockScreenLaunch")
  }

  private fun emitDeviceUnlocked() {
    emitJsEvent("CadenceDeviceUnlocked")
  }

  private fun emitJsEvent(name: String) {
    try {
      val reactContext = legacyAppContext.reactContext ?: return
      val emitterClass = Class.forName("com.facebook.react.modules.core.DeviceEventManagerModule" + '$' + "RCTDeviceEventEmitter")
      val emitter = reactContext.javaClass.getMethod("getJSModule", Class::class.java).invoke(reactContext, emitterClass)
      emitterClass.getMethod("emit", String::class.java, Any::class.java).invoke(emitter, name, null)
    } catch (_: Exception) {
      // Polling still opens or closes the lock-screen route if the JS event cannot be delivered.
    }
  }

  @JS
  fun attachEqualizer(sessionId: Int): String {
    return try {
      effects.attach(sessionId)
      effects.describe()
    } catch (_: Exception) {
      """{"ready":false}"""
    }
  }

  @JS
  fun applyEqualizer(configJson: String) {
    try {
      effects.apply(configJson)
    } catch (_: Exception) {
      // A device may reject an effect while another app owns the session.
    }
  }

  @JS
  suspend fun getTrackDetails(trackId: String): String = withContext(Dispatchers.IO) {
    readTrackDetails(androidContext, trackId)
  }

  @JS
  suspend fun writeTrackTags(trackId: String, payload: String): String = withContext(Dispatchers.IO) {
    writeTrackTags(androidContext, trackId, payload)
  }

  @JS
  fun hideTrackArtwork(trackId: String) {
    hideTrackArtwork(androidContext, trackId)
  }

  @JS
  fun writeCacheFile(name: String, contents: String): String {
    return writeCacheFile(androidContext, name, contents)
  }

  @JS
  fun shareFile(fileUri: String, mime: String) {
    shareLocalFile(androidContext, fileUri, mime)
  }

  @JS
  fun shareTracks(uris: List<String>) {
    val parsed = ArrayList(uris.map { Uri.parse(it) })
    if (parsed.isEmpty()) return

    val send = if (parsed.size == 1) {
      Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, parsed[0])
    } else {
      Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, parsed)
    }
    send.type = "audio/*"
    // The receiving app may only read files that are listed in the clip data.
    send.clipData = ClipData.newRawUri("", parsed[0]).apply {
      parsed.drop(1).forEach { addItem(ClipData.Item(it)) }
    }
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)

    val chooser = Intent.createChooser(send, null)
    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    androidContext.startActivity(chooser)
  }

  private fun currentActivity(): android.app.Activity? {
    return legacyAppContext.currentActivity
  }

  private fun readEmbeddedArtwork(trackUri: Uri): ByteArray? {
    val retriever = MediaMetadataRetriever()
    return try {
      retriever.setDataSource(androidContext, trackUri)
      retriever.embeddedPicture
    } catch (_: Exception) {
      null
    } finally {
      retriever.release()
    }
  }

  private fun albumArtFile(trackUri: Uri): File? {
    val albumId = androidContext.contentResolver.query(
      trackUri,
      arrayOf(MediaStore.Audio.Media.ALBUM_ID),
      null,
      null,
      null
    )?.use { cursor ->
      if (cursor.moveToFirst()) cursor.getLong(0) else 0L
    } ?: 0L
    if (albumId <= 0L) {
      return null
    }

    val albumUri = ContentUris.withAppendedId(MediaStore.Audio.Albums.EXTERNAL_CONTENT_URI, albumId)
    val path = androidContext.contentResolver.query(
      albumUri,
      arrayOf(MediaStore.Audio.Albums.ALBUM_ART),
      null,
      null,
      null
    )?.use { cursor ->
      if (cursor.moveToFirst()) cursor.getString(0) else null
    }
    if (path.isNullOrBlank()) {
      return null
    }
    val file = File(path)
    return if (file.exists() && file.length() > 0L) file else null
  }

  private fun resolveFolderPath(cursor: Cursor, relativeCol: Int, dataCol: Int): String {
    if (relativeCol >= 0) {
      val relative = cursor.getString(relativeCol)
      if (!relative.isNullOrBlank()) {
        return relative.trimEnd('/')
      }
    }

    val data = cursor.getString(dataCol)
    if (!data.isNullOrBlank()) {
      return File(data).parent?.replace('\\', '/') ?: "Storage"
    }

    return "Storage"
  }

  private fun normalizeTrackNumber(value: Int): Int {
    return if (value >= 1000) value % 1000 else value
  }
}

private fun Cursor.stringOr(index: Int, fallback: String): String {
  if (index < 0 || isNull(index)) return fallback
  return getString(index)?.takeIf { it.isNotBlank() } ?: fallback
}

private fun Cursor.longOr(index: Int, fallback: Long): Long {
  if (index < 0 || isNull(index)) return fallback
  return getLong(index)
}

private fun Cursor.intOr(index: Int, fallback: Int): Int {
  if (index < 0 || isNull(index)) return fallback
  return getInt(index)
}

private fun String.normalizeUnknown(fallback: String): String {
  return if (equals("<unknown>", ignoreCase = true)) fallback else this
}
