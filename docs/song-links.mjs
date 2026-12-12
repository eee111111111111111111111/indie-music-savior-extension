export function songLinks(song) {
  return {
    youtube: /^[\w-]{11}$/.test(song.youtube_id ?? '')
      ? `https://www.youtube.com/watch?v=${song.youtube_id}` : null,
    spotify: /^[A-Za-z0-9]{22}$/.test(song.spotify_track_id ?? '')
      ? `https://open.spotify.com/track/${song.spotify_track_id}` : null,
    streetVoice: /^https:\/\/streetvoice\.com\/[\w.-]+\/songs\/\d+\/$/.test(song.streetvoice_url ?? '')
      ? song.streetvoice_url : null
  };
}
