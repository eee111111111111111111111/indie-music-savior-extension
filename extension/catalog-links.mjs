import { songLinks } from './song-links.mjs';
import spotifyEdition from './spotify-edition.mjs';

export function mergeCatalog(legacySongs) {
  return [...legacySongs, ...spotifyEdition.newSongs];
}

export function spotifyEvidence(song) {
  return Object.hasOwn(spotifyEdition.verified, song.id) ? spotifyEdition.verified[song.id] : null;
}

export function isRecommendedCatalogSong(song) {
  return spotifyEvidence(song) !== null;
}

export function spotifyDestination(song) {
  const evidence = spotifyEvidence(song);
  const directUrl = evidence?.[0].startsWith('https://open.spotify.com/track/') ? evidence[0] : songLinks(song).spotify;
  if (directUrl) return { direct: true, url: directUrl };
  const [, title = song.title, artist = song.artist] = evidence ?? [];
  return { direct: false, url: 'https://open.spotify.com/search/' + encodeURIComponent(`${artist} ${title}`) };
}
