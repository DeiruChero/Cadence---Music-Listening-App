package expo.modules.musiclibrary

import android.content.ContentValues
import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.audiofx.BassBoost
import android.media.audiofx.Equalizer
import android.media.audiofx.LoudnessEnhancer
import android.media.audiofx.Virtualizer
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream

class AudioEffectsController {
  private var sessionId = 0
  private var equalizer: Equalizer? = null
  private var bass: BassBoost? = null
  private var virtualizer: Virtualizer? = null
  private var loudness: LoudnessEnhancer? = null

  fun attach(nextSessionId: Int) {
    if (nextSessionId <= 0 || (nextSessionId == sessionId && equalizer != null)) {
      return
    }
    release()
    sessionId = nextSessionId
    equalizer = Equalizer(0, nextSessionId)
    bass = BassBoost(0, nextSessionId)
    virtualizer = Virtualizer(0, nextSessionId)
    loudness = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) LoudnessEnhancer(nextSessionId) else null
  }

  fun describe(): String {
    val eq = equalizer ?: return JSONObject().put("ready", false).toString()
    val bands = JSONArray()
    for (band in 0 until eq.numberOfBands) {
      bands.put(
        JSONObject()
          .put("index", band)
          .put("centerHz", eq.getCenterFreq(band.toShort()) / 1000)
          .put("level", eq.getBandLevel(band.toShort()).toInt())
      )
    }
    val range = eq.bandLevelRange
    return JSONObject()
      .put("ready", true)
      .put("minLevel", range[0].toInt())
      .put("maxLevel", range[1].toInt())
      .put("bands", bands)
      .toString()
  }

  fun apply(json: String) {
    val config = JSONObject(json)
    val enabled = config.optBoolean("enabled", false)
    equalizer?.enabled = enabled
    bass?.enabled = enabled
    virtualizer?.enabled = enabled
    loudness?.enabled = enabled
    if (!enabled) {
      return
    }

    val bands = config.optJSONArray("bands")
    val eq = equalizer
    if (eq != null && bands != null) {
      val count = minOf(eq.numberOfBands.toInt(), bands.length())
      for (index in 0 until count) {
        eq.setBandLevel(index.toShort(), bands.getInt(index).toShort())
      }
    }
    bass?.setStrength(config.optInt("bassBoost", 0).coerceIn(0, 1000).toShort())
    virtualizer?.setStrength(config.optInt("surround", 0).coerceIn(0, 1000).toShort())
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
      loudness?.setTargetGain(config.optInt("preamp", 0).coerceIn(-1500, 1500))
    }
  }

  fun release() {
    equalizer?.release()
    bass?.release()
    virtualizer?.release()
    loudness?.release()
    equalizer = null
    bass = null
    virtualizer = null
    loudness = null
    sessionId = 0
  }
}

fun customArtworkFile(context: Context, trackId: String): File {
  return File(context.filesDir, "custom-art-$trackId.jpg")
}

fun openSourceStream(context: Context, sourceUri: String): InputStream? {
  val uri = Uri.parse(sourceUri)
  if (uri.scheme == null || uri.scheme == "file") {
    val path = uri.path ?: sourceUri.removePrefix("file://")
    val file = File(path)
    return if (file.exists()) file.inputStream() else null
  }
  return context.contentResolver.openInputStream(uri)
}

fun readTrackLyrics(context: Context, trackUri: Uri): String? {
  return try {
    context.contentResolver.openInputStream(trackUri)?.use { input ->
      val bytes = input.readBytes().let { data ->
        if (data.size > 512_000) data.copyOf(512_000) else data
      }
      val saved = File(context.filesDir, "lyrics-${trackUri.lastPathSegment}.txt")
      if (saved.exists() && saved.readText().isNotBlank()) {
        saved.readText()
      } else {
        parseId3Lyrics(bytes) ?: parseLooseLyrics(bytes)
      }
    }
  } catch (_: Exception) {
    null
  }
}

fun writeImageToGallery(context: Context, sourceUri: String): Boolean {
  return try {
    val resolver = context.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.Images.Media.DISPLAY_NAME, "Cadence-${System.currentTimeMillis()}.jpg")
      put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Cadence")
        put(MediaStore.Images.Media.IS_PENDING, 1)
      }
    }
    val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    } else {
      MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    }
    val destination = resolver.insert(collection, values) ?: return false
    resolver.openOutputStream(destination)?.use { output ->
      openSourceStream(context, sourceUri)?.use { input -> input.copyTo(output) } ?: return false
    } ?: return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      values.clear()
      values.put(MediaStore.Images.Media.IS_PENDING, 0)
      resolver.update(destination, values, null, null)
    }
    true
  } catch (_: Exception) {
    false
  }
}

fun listAudioOutputs(context: Context): String {
  val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  val devices = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
  val connected = mutableSetOf<String>()
  var bluetoothName: String? = null
  for (device in devices) {
    val kind = outputKind(device.type) ?: continue
    connected.add(kind)
    if (kind == "bluetooth") {
      bluetoothName = device.productName?.toString()
    }
  }
  val active = when {
    connected.contains("bluetooth") -> "bluetooth"
    connected.contains("usb") -> "usb"
    connected.contains("headset") -> "headset"
    else -> "speaker"
  }
  val items = JSONArray()
  for (kind in listOf("speaker", "headset", "usb", "bluetooth")) {
    items.put(
      JSONObject()
        .put("id", kind)
        .put("name", outputLabel(kind, if (kind == "bluetooth") bluetoothName else null))
        .put("connected", connected.contains(kind) || kind == "speaker")
    )
  }
  return JSONObject().put("outputs", items).put("active", active).toString()
}

private fun outputKind(type: Int): String? = when (type) {
  AudioDeviceInfo.TYPE_BUILTIN_SPEAKER,
  AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "speaker"
  AudioDeviceInfo.TYPE_WIRED_HEADSET,
  AudioDeviceInfo.TYPE_WIRED_HEADPHONES -> "headset"
  AudioDeviceInfo.TYPE_USB_HEADSET,
  AudioDeviceInfo.TYPE_USB_DEVICE,
  AudioDeviceInfo.TYPE_USB_ACCESSORY -> "usb"
  AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
  AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
  AudioDeviceInfo.TYPE_BLE_HEADSET,
  AudioDeviceInfo.TYPE_BLE_SPEAKER -> "bluetooth"
  else -> null
}

private fun outputLabel(kind: String, product: String?): String = when (kind) {
  "speaker" -> "Built-in speaker"
  "headset" -> "Headset"
  "usb" -> "USB headset"
  "bluetooth" -> product?.takeIf { it.isNotBlank() } ?: "Connected device"
  else -> "Audio output"
}

private fun parseId3Lyrics(bytes: ByteArray): String? {
  if (bytes.size < 10 || bytes[0] != 'I'.code.toByte() || bytes[1] != 'D'.code.toByte() || bytes[2] != '3'.code.toByte()) {
    return null
  }
  val version = bytes[3].toInt()
  val tagSize = synchsafe(bytes, 6)
  var offset = 10
  val end = minOf(bytes.size, 10 + tagSize)
  while (offset + 10 <= end) {
    val id = String(bytes, offset, 4, Charsets.ISO_8859_1)
    if (id[0] == '\u0000') break
    val size = if (version == 4) synchsafe(bytes, offset + 4) else readInt(bytes, offset + 4)
    if (size <= 0 || offset + 10 + size > end) break
    if (id == "USLT" || id == "ULT") {
      val frame = bytes.copyOfRange(offset + 10, offset + 10 + size)
      val text = decodeUslt(frame)
      if (!text.isNullOrBlank()) return text
    }
    offset += 10 + size
  }
  return null
}

private fun decodeUslt(frame: ByteArray): String? {
  if (frame.size < 5) return null
  val encoding = frame[0].toInt()
  var index = 4
  while (index < frame.size && frame[index] != 0.toByte()) index += 1
  index += 1
  if (index >= frame.size) return null
  val payload = frame.copyOfRange(index, frame.size)
  val charset = when (encoding) {
    1 -> Charsets.UTF_16
    2 -> Charsets.UTF_16BE
    3 -> Charsets.UTF_8
    else -> Charsets.ISO_8859_1
  }
  return payload.toString(charset).trim('\u0000', '\n', '\r', ' ')
}

private fun parseLooseLyrics(bytes: ByteArray): String? {
  val text = bytes.toString(Charsets.ISO_8859_1)
  val marker = "LYRICS="
  val start = text.indexOf(marker)
  if (start < 0) return null
  val end = text.indexOf('\u0000', start + marker.length).let { if (it < 0) minOf(text.length, start + 4000) else it }
  return text.substring(start + marker.length, end).trim().ifBlank { null }
}

private fun synchsafe(bytes: ByteArray, offset: Int): Int {
  return ((bytes[offset].toInt() and 0x7f) shl 21) or
    ((bytes[offset + 1].toInt() and 0x7f) shl 14) or
    ((bytes[offset + 2].toInt() and 0x7f) shl 7) or
    (bytes[offset + 3].toInt() and 0x7f)
}

private fun readInt(bytes: ByteArray, offset: Int): Int {
  return ((bytes[offset].toInt() and 0xff) shl 24) or
    ((bytes[offset + 1].toInt() and 0xff) shl 16) or
    ((bytes[offset + 2].toInt() and 0xff) shl 8) or
    (bytes[offset + 3].toInt() and 0xff)
}
