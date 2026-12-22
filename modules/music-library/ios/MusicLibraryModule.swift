import ExpoModulesCore
import MediaPlayer

@Record
struct AudioTrackRecord {
  var id: String
  var uri: String
  var title: String
  var artist: String
  var album: String
  var albumId: String
  var artistId: String
  var durationMs: Double
  var trackNumber: Int
  var year: Int
  var folderPath: String
  var folderName: String
  var filename: String
  var artworkUri: String?
  var dateAdded: Double
}

@ExpoModule("MusicLibrary")
public final class MusicLibraryModule: Module {
  @JS
  func getAudioTracks() async -> [AudioTrackRecord] {
    let status = await MPMediaLibrary.requestAuthorization()
    guard status == .authorized else {
      return []
    }

    let items = MPMediaQuery.songs().items ?? []
    return items.compactMap { item in
      guard let url = item.assetURL else {
        return nil
      }

      let durationMs = item.playbackDuration * 1000
      guard durationMs >= 15000 else {
        return nil
      }

      let filename = url.lastPathComponent
      let folderPath = url.deletingLastPathComponent().path
      let folderName = url.deletingLastPathComponent().lastPathComponent

      return AudioTrackRecord(
        id: String(item.persistentID),
        uri: url.absoluteString,
        title: item.title ?? filename,
        artist: item.artist ?? "Unknown artist",
        album: item.albumTitle ?? "Unknown album",
        albumId: String(item.albumPersistentID),
        artistId: String(item.artistPersistentID),
        durationMs: durationMs,
        trackNumber: item.albumTrackNumber,
        year: 0,
        folderPath: folderPath,
        folderName: folderName.isEmpty ? "Library" : folderName,
        filename: filename,
        artworkUri: nil,
        dateAdded: (item.dateAdded.timeIntervalSince1970) * 1000
      )
    }
  }
}
