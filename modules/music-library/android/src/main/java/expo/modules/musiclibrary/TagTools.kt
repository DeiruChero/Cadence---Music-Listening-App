package expo.modules.musiclibrary

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.charset.Charset

fun artworkHiddenFile(context: Context, trackId: String): File {
  return File(context.filesDir, "custom-art-$trackId.hidden")
}

fun trackContentUri(trackId: String): Uri? {
  val id = trackId.toLongOrNull() ?: return null
  val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
    MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
  } else {
    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
  }
  return ContentUris.withAppendedId(collection, id)
}

fun readTrackDetails(context: Context, trackId: String): String {
  val uri = trackContentUri(trackId) ?: return "{}"
  val json = JSONObject()
  val resolver = context.contentResolver
  resolver.query(uri, null, null, null, null)?.use { cursor ->
    if (cursor.moveToFirst()) {
      fun text(column: String): String {
        val index = cursor.getColumnIndex(column)
        return if (index >= 0) cursor.getString(index).orEmpty() else ""
      }
      fun number(column: String): Long {
        val index = cursor.getColumnIndex(column)
        return if (index >= 0) cursor.getLong(index) else 0L
      }
      json.put("location", text(MediaStore.Audio.Media.DATA).ifBlank { uri.toString() })
      json.put("size", number(MediaStore.Audio.Media.SIZE))
      json.put("mimeType", text(MediaStore.Audio.Media.MIME_TYPE))
    }
  }

  val tags = readId3Tags(context, uri)
  val savedLyrics = File(context.filesDir, "lyrics-$trackId.txt").takeIf { it.exists() }?.readText().orEmpty()
  val savedSynced = File(context.filesDir, "lyrics-sync-$trackId.lrc").takeIf { it.exists() }?.readText().orEmpty()
  json.put("comment", tags.comment)
  json.put("discNumber", tags.discNumber)
  json.put("lyrics", savedLyrics.ifBlank { tags.lyrics })
  json.put("syncedLyrics", savedSynced.ifBlank { tags.syncedLyrics })
  if (tags.title.isNotBlank()) json.put("title", tags.title)
  if (tags.artist.isNotBlank()) json.put("artist", tags.artist)
  if (tags.album.isNotBlank()) json.put("album", tags.album)
  if (tags.composer.isNotBlank()) json.put("composer", tags.composer)
  if (tags.genre.isNotBlank()) json.put("genre", tags.genre)
  if (tags.trackNumber > 0) json.put("trackNumber", tags.trackNumber)
  if (tags.year > 0) json.put("year", tags.year)

  val retriever = MediaMetadataRetriever()
  try {
    retriever.setDataSource(context, uri)
    json.put("bitrate", retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_BITRATE)?.toLongOrNull() ?: 0L)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      json.put("sampleRate", retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_SAMPLERATE)?.toIntOrNull() ?: 0)
      json.put("bitsPerSample", retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_BITS_PER_SAMPLE)?.toIntOrNull() ?: 0)
    }
    val mime = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_MIMETYPE).orEmpty()
    if (mime.isNotBlank()) json.put("mimeType", mime)
  } catch (_: Exception) {
    // Technical fields stay empty when the file cannot be opened.
  } finally {
    retriever.release()
  }

  val extractor = MediaExtractor()
  try {
    extractor.setDataSource(context, uri, null)
    for (index in 0 until extractor.trackCount) {
      val format = extractor.getTrackFormat(index)
      val mime = format.getString(MediaFormat.KEY_MIME).orEmpty()
      if (!mime.startsWith("audio/")) continue
      if (!json.has("sampleRate") || json.optInt("sampleRate") == 0) {
        json.put("sampleRate", format.intOrZero(MediaFormat.KEY_SAMPLE_RATE))
      }
      json.put("channels", format.intOrZero(MediaFormat.KEY_CHANNEL_COUNT))
      if (json.optLong("bitrate") == 0L) {
        json.put("bitrate", format.intOrZero(MediaFormat.KEY_BIT_RATE).toLong())
      }
      json.put("encoding", mime.removePrefix("audio/"))
      break
    }
  } catch (_: Exception) {
    // Channel and encoding details are optional.
  } finally {
    extractor.release()
  }

  val mime = json.optString("mimeType")
  json.put("format", formatLabel(mime, json.optString("location")))
  if (!json.has("encoding") || json.optString("encoding").isBlank()) {
    json.put("encoding", mime.removePrefix("audio/").ifBlank { "Unknown" })
  }
  return json.toString()
}

fun writeTrackTags(context: Context, trackId: String, payload: String): String {
  val uri = trackContentUri(trackId) ?: return "Song not found"
  return try {
    val tags = JSONObject(payload)
    val source = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
      ?: return "Could not read the song file"
    val artwork = if (tags.optBoolean("replaceArtwork", false)) {
      val artUri = tags.optString("artworkUri")
      if (artUri.isBlank()) ByteArray(0) else openSourceStream(context, artUri)?.use { it.readBytes() }
    } else {
      null
    }
    File(context.filesDir, "lyrics-$trackId.txt").writeText(tags.optString("lyrics"))
    File(context.filesDir, "lyrics-sync-$trackId.lrc").writeText(tags.optString("syncedLyrics"))
    if (isMp3(source)) {
      val updated = rewriteId3(source, tags, artwork)
      val temp = File(context.cacheDir, "tag-edit-$trackId")
      temp.writeBytes(updated)
      context.contentResolver.openOutputStream(uri, "wt")?.use { output ->
        temp.inputStream().use { input -> input.copyTo(output) }
      } ?: return "Could not save the song file"
      temp.delete()
    }

    val values = ContentValues().apply {
      put(MediaStore.Audio.Media.TITLE, tags.optString("title"))
      put(MediaStore.Audio.Media.ARTIST, tags.optString("artist"))
      put(MediaStore.Audio.Media.ALBUM, tags.optString("album"))
      put(MediaStore.Audio.Media.COMPOSER, tags.optString("composer"))
      put(MediaStore.Audio.Media.YEAR, tags.optInt("year"))
      put(MediaStore.Audio.Media.TRACK, tags.optInt("trackNumber"))
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        put(MediaStore.Audio.Media.GENRE, tags.optString("genre"))
      }
    }
    try {
      context.contentResolver.update(uri, values, null, null)
    } catch (_: Exception) {
      // The file tags are saved even when MediaStore rejects the column update.
    }
    File(context.cacheDir, "track-art-$trackId.jpg").delete()
    "ok"
  } catch (error: Exception) {
    error.message ?: "Could not save tags"
  }
}

fun hideTrackArtwork(context: Context, trackId: String) {
  customArtworkFile(context, trackId).delete()
  File(context.cacheDir, "track-art-$trackId.jpg").delete()
  artworkHiddenFile(context, trackId).writeText("1")
}

fun shareLocalFile(context: Context, fileUri: String, mime: String) {
  val file = File(Uri.parse(fileUri).path ?: return)
  val uri = androidx.core.content.FileProvider.getUriForFile(
    context,
    context.packageName + ".musiclibrary.fileprovider",
    file,
  )
  val send = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
    type = mime
    putExtra(android.content.Intent.EXTRA_STREAM, uri)
    addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
    clipData = android.content.ClipData.newRawUri("", uri)
  }
  val chooser = android.content.Intent.createChooser(send, null)
  chooser.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
  context.startActivity(chooser)
}

fun writeCacheFile(context: Context, name: String, contents: String): String {
  val file = File(context.cacheDir, name)
  file.writeText(contents)
  return Uri.fromFile(file).toString()
}

private data class Id3Tags(
  val title: String = "",
  val artist: String = "",
  val album: String = "",
  val composer: String = "",
  val genre: String = "",
  val comment: String = "",
  val lyrics: String = "",
  val syncedLyrics: String = "",
  val trackNumber: Int = 0,
  val discNumber: Int = 0,
  val year: Int = 0,
)

private fun readId3Tags(context: Context, uri: Uri): Id3Tags {
  val header = try {
    context.contentResolver.openInputStream(uri)?.use { input ->
      val bytes = ByteArray(minOf(input.available().coerceAtLeast(10), 1_500_000))
      val read = input.read(bytes)
      if (read <= 0) ByteArray(0) else bytes.copyOf(read)
    } ?: return Id3Tags()
  } catch (_: Exception) {
    return Id3Tags()
  }
  if (header.size < 10 || header[0] != 'I'.code.toByte() || header[1] != 'D'.code.toByte() || header[2] != '3'.code.toByte()) {
    return Id3Tags()
  }
  val version = header[3].toInt()
  val tagSize = synchsafe(header, 6)
  var offset = 10
  val end = minOf(header.size, 10 + tagSize)
  var tags = Id3Tags()
  while (offset + 10 <= end) {
    val id = String(header, offset, 4, Charsets.ISO_8859_1)
    if (id[0] == '\u0000') break
    val size = if (version == 4) synchsafe(header, offset + 4) else readInt(header, offset + 4)
    if (size <= 0 || offset + 10 + size > end) break
    val frame = header.copyOfRange(offset + 10, offset + 10 + size)
    tags = when (id) {
      "TIT2" -> tags.copy(title = decodeTextFrame(frame))
      "TPE1" -> tags.copy(artist = decodeTextFrame(frame))
      "TALB" -> tags.copy(album = decodeTextFrame(frame))
      "TCOM" -> tags.copy(composer = decodeTextFrame(frame))
      "TCON" -> tags.copy(genre = decodeTextFrame(frame))
      "COMM" -> tags.copy(comment = decodeComment(frame))
      "USLT" -> tags.copy(lyrics = decodeUsltFrame(frame))
      "SYLT" -> tags.copy(syncedLyrics = decodeSylt(frame))
      "TRCK" -> tags.copy(trackNumber = decodeTextFrame(frame).substringBefore('/').toIntOrNull() ?: 0)
      "TPOS" -> tags.copy(discNumber = decodeTextFrame(frame).substringBefore('/').toIntOrNull() ?: 0)
      "TYER", "TDRC" -> tags.copy(year = decodeTextFrame(frame).take(4).toIntOrNull() ?: 0)
      else -> tags
    }
    offset += 10 + size
  }
  return tags
}

private fun rewriteId3(source: ByteArray, tags: JSONObject, artwork: ByteArray?): ByteArray {
  val audioStart = audioStart(source)
  val audio = source.copyOfRange(audioStart, source.size)
  val frames = ByteArrayOutputStream()
  fun text(id: String, value: String) {
    if (value.isNotBlank()) frames.write(textFrame(id, value))
  }
  text("TIT2", tags.optString("title"))
  text("TPE1", tags.optString("artist"))
  text("TALB", tags.optString("album"))
  text("TCOM", tags.optString("composer"))
  text("TCON", tags.optString("genre"))
  val trackNumber = tags.optInt("trackNumber")
  val discNumber = tags.optInt("discNumber")
  val year = tags.optInt("year")
  if (trackNumber > 0) text("TRCK", trackNumber.toString())
  if (discNumber > 0) text("TPOS", discNumber.toString())
  if (year > 0) text("TYER", year.toString())
  val comment = tags.optString("comment")
  if (comment.isNotBlank()) frames.write(commentFrame(comment))
  val lyrics = tags.optString("lyrics")
  if (lyrics.isNotBlank()) frames.write(usltFrame(lyrics))
  val synced = tags.optString("syncedLyrics")
  if (synced.isNotBlank()) frames.write(syltFrame(synced))
  if (artwork != null && artwork.isNotEmpty()) {
    frames.write(apicFrame(artwork))
  } else if (artwork == null) {
    existingFrame(source, "APIC")?.let { frames.write(it) }
  }
  val body = frames.toByteArray()
  val header = ByteArray(10)
  header[0] = 'I'.code.toByte()
  header[1] = 'D'.code.toByte()
  header[2] = '3'.code.toByte()
  header[3] = 3
  header[4] = 0
  header[5] = 0
  writeSynchsafe(header, 6, body.size)
  return header + body + audio
}

private fun isMp3(source: ByteArray): Boolean {
  if (source.size < 3) return false
  if (source[0] == 'I'.code.toByte() && source[1] == 'D'.code.toByte() && source[2] == '3'.code.toByte()) return true
  return source[0] == 0xff.toByte() && (source[1].toInt() and 0xe0) == 0xe0
}

private fun existingFrame(source: ByteArray, wanted: String): ByteArray? {
  if (source.size < 10 || source[0] != 'I'.code.toByte()) return null
  val version = source[3].toInt()
  val tagSize = synchsafe(source, 6)
  var offset = 10
  val end = minOf(source.size, 10 + tagSize)
  while (offset + 10 <= end) {
    val id = String(source, offset, 4, Charsets.ISO_8859_1)
    if (id[0] == '\u0000') break
    val size = if (version == 4) synchsafe(source, offset + 4) else readInt(source, offset + 4)
    if (size <= 0 || offset + 10 + size > end) break
    if (id == wanted) return source.copyOfRange(offset, offset + 10 + size)
    offset += 10 + size
  }
  return null
}

private fun audioStart(source: ByteArray): Int {
  if (source.size < 10 || source[0] != 'I'.code.toByte() || source[1] != 'D'.code.toByte() || source[2] != '3'.code.toByte()) {
    return 0
  }
  val size = synchsafe(source, 6)
  val footer = if ((source[5].toInt() and 0x10) != 0) 10 else 0
  return minOf(source.size, 10 + size + footer)
}

private fun textFrame(id: String, value: String): ByteArray {
  val payload = byteArrayOf(1) + utf16(value)
  return frame(id, payload)
}

private fun commentFrame(value: String): ByteArray {
  val payload = byteArrayOf(1) + "eng".toByteArray(Charsets.ISO_8859_1) + utf16("") + utf16(value)
  return frame("COMM", payload)
}

private fun usltFrame(value: String): ByteArray {
  val payload = byteArrayOf(1) + "eng".toByteArray(Charsets.ISO_8859_1) + utf16("") + utf16(value)
  return frame("USLT", payload)
}

private fun syltFrame(value: String): ByteArray {
  val body = ByteArrayOutputStream()
  body.write(1)
  body.write("eng".toByteArray(Charsets.ISO_8859_1))
  body.write(2) // timestamps in milliseconds
  body.write(1) // lyrics
  body.write(utf16(""))
  for (line in value.lines()) {
    val match = Regex("""\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?]\s*(.*)""").find(line.trim()) ?: continue
    val minutes = match.groupValues[1].toInt()
    val seconds = match.groupValues[2].toInt()
    val fraction = match.groupValues[3].padEnd(3, '0').take(3).toIntOrNull() ?: 0
    val stamp = ((minutes * 60 + seconds) * 1000 + fraction)
    body.write(utf16(match.groupValues[4]))
    body.write(byteArrayOf(((stamp ushr 24) and 0xff).toByte(), ((stamp ushr 16) and 0xff).toByte(), ((stamp ushr 8) and 0xff).toByte(), (stamp and 0xff).toByte()))
  }
  return frame("SYLT", body.toByteArray())
}

private fun apicFrame(image: ByteArray): ByteArray {
  val mime = if (image.size > 3 && image[0] == 0x89.toByte()) "image/png" else "image/jpeg"
  val payload = ByteArrayOutputStream()
  payload.write(0)
  payload.write(mime.toByteArray(Charsets.ISO_8859_1))
  payload.write(0)
  payload.write(3)
  payload.write(0)
  payload.write(image)
  return frame("APIC", payload.toByteArray())
}

private fun frame(id: String, payload: ByteArray): ByteArray {
  val out = ByteArray(10 + payload.size)
  val idBytes = id.toByteArray(Charsets.ISO_8859_1)
  System.arraycopy(idBytes, 0, out, 0, 4)
  out[4] = ((payload.size ushr 24) and 0xff).toByte()
  out[5] = ((payload.size ushr 16) and 0xff).toByte()
  out[6] = ((payload.size ushr 8) and 0xff).toByte()
  out[7] = (payload.size and 0xff).toByte()
  System.arraycopy(payload, 0, out, 10, payload.size)
  return out
}

private fun utf16(value: String): ByteArray {
  return byteArrayOf(0xff.toByte(), 0xfe.toByte()) + value.toByteArray(Charsets.UTF_16LE) + byteArrayOf(0, 0)
}

private fun decodeTextFrame(frame: ByteArray): String {
  if (frame.isEmpty()) return ""
  return decodeEncoded(frame[0].toInt(), frame.copyOfRange(1, frame.size))
}

private fun decodeComment(frame: ByteArray): String {
  if (frame.size < 5) return ""
  val encoding = frame[0].toInt()
  var index = 4
  index = skipText(frame, index, encoding)
  return decodeEncoded(encoding, frame.copyOfRange(index, frame.size))
}

private fun decodeUsltFrame(frame: ByteArray): String {
  if (frame.size < 5) return ""
  val encoding = frame[0].toInt()
  var index = 4
  index = skipText(frame, index, encoding)
  return decodeEncoded(encoding, frame.copyOfRange(index, frame.size))
}

private fun decodeSylt(frame: ByteArray): String {
  if (frame.size < 7) return ""
  val encoding = frame[0].toInt()
  var index = 6
  index = skipText(frame, index, encoding)
  val lines = mutableListOf<String>()
  while (index < frame.size) {
    val start = index
    index = skipText(frame, index, encoding)
    if (index + 4 > frame.size) break
    val text = decodeEncoded(encoding, frame.copyOfRange(start, index - terminatorSize(encoding))).trim()
    val stamp = readInt(frame, index)
    index += 4
    val total = stamp / 1000
    val minutes = total / 60
    val seconds = total % 60
    val millis = stamp % 1000
    lines.add("[%02d:%02d.%03d] %s".format(minutes, seconds, millis, text))
  }
  return lines.joinToString("\n")
}

private fun skipText(frame: ByteArray, start: Int, encoding: Int): Int {
  var index = start
  val wide = encoding == 1 || encoding == 2
  while (index < frame.size) {
    if (wide) {
      if (index + 1 < frame.size && frame[index] == 0.toByte() && frame[index + 1] == 0.toByte()) return index + 2
      index += 2
    } else {
      if (frame[index] == 0.toByte()) return index + 1
      index += 1
    }
  }
  return frame.size
}

private fun terminatorSize(encoding: Int): Int = if (encoding == 1 || encoding == 2) 2 else 1

private fun decodeEncoded(encoding: Int, payload: ByteArray): String {
  val charset = when (encoding) {
    1 -> Charset.forName("UTF-16")
    2 -> Charsets.UTF_16BE
    3 -> Charsets.UTF_8
    else -> Charsets.ISO_8859_1
  }
  return payload.toString(charset).trim('\u0000', '\n', '\r', ' ')
}

private fun formatLabel(mime: String, location: String): String {
  val extension = location.substringAfterLast('.', "").uppercase()
  return when {
    mime.contains("mpeg") || extension == "MP3" -> "MP3"
    mime.contains("flac") || extension == "FLAC" -> "FLAC"
    mime.contains("mp4") || mime.contains("aac") || extension == "M4A" -> "AAC"
    mime.contains("ogg") || extension == "OGG" -> "OGG"
    mime.contains("wav") || extension == "WAV" -> "WAV"
    extension.isNotBlank() -> extension
    else -> mime.ifBlank { "Unknown" }
  }
}

private fun MediaFormat.intOrZero(key: String): Int {
  return if (containsKey(key)) getInteger(key) else 0
}

private fun synchsafe(bytes: ByteArray, offset: Int): Int {
  return ((bytes[offset].toInt() and 0x7f) shl 21) or
    ((bytes[offset + 1].toInt() and 0x7f) shl 14) or
    ((bytes[offset + 2].toInt() and 0x7f) shl 7) or
    (bytes[offset + 3].toInt() and 0x7f)
}

private fun writeSynchsafe(bytes: ByteArray, offset: Int, value: Int) {
  bytes[offset] = ((value ushr 21) and 0x7f).toByte()
  bytes[offset + 1] = ((value ushr 14) and 0x7f).toByte()
  bytes[offset + 2] = ((value ushr 7) and 0x7f).toByte()
  bytes[offset + 3] = (value and 0x7f).toByte()
}

private fun readInt(bytes: ByteArray, offset: Int): Int {
  return ((bytes[offset].toInt() and 0xff) shl 24) or
    ((bytes[offset + 1].toInt() and 0xff) shl 16) or
    ((bytes[offset + 2].toInt() and 0xff) shl 8) or
    (bytes[offset + 3].toInt() and 0xff)
}
