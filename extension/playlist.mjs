import { scoreSong } from './recommender.mjs';
import { parseIntent, fitsIntent } from './intent.mjs';
import { isRecommendedCatalogSong } from './catalog-links.mjs';

export const flows = { steady: '維持氛圍', rise: '慢慢升溫', settle: '慢慢放鬆' };
export const lengths = [6, 8, 10, 12];
const energyLevels = { low: 0, medium: 1, high: 2 };

export function normalizePlaylists(value, valid) {
  const lists = [];
  const known = new Set();
  for (const item of Array.isArray(value) ? value : []) {
    if (!item || typeof item.id !== 'string' || known.has(item.id) || typeof item.name !== 'string') continue;
    const trackIds = [...new Set(Array.isArray(item.trackIds) ? item.trackIds.filter(id => valid.has(id)) : [])].slice(0, 12);
    if (!trackIds.length || !item.name.trim()) continue;
    known.add(item.id);
    lists.push({
      id: item.id,
      name: item.name.trim().slice(0, 60),
      mood: typeof item.mood === 'string' ? item.mood.slice(0, 220) : '',
      flow: Object.hasOwn(flows, item.flow) ? item.flow : 'steady',
      anchorId: valid.has(item.anchorId) ? item.anchorId : null,
      trackIds
    });
  }
  return lists;
}

function preferenceFrom(song) {
  return { moods: song.mood, genres: song.genre, energy: song.energy, scenes: song.scene, instruments: song.instruments };
}

function targetEnergy(flow, position, count) {
  const progress = count > 1 ? position / (count - 1) : 0;
  if (flow === 'rise') return progress * 2;
  if (flow === 'settle') return (1 - progress) * 2;
  return null;
}

function ranker(songs, options, prefs, random) {
  const anchor = songs.find(song => song.id === options.anchorId);
  const seed = anchor && preferenceFrom(anchor);
  const hasMoodTags = prefs.energy !== 'any' || ['moods', 'scenes', 'genres', 'instruments'].some(key => prefs[key].length);
  const scores = new Map(songs.map(song => {
    const moodScore = scoreSong(song, prefs);
    const seedScore = seed ? scoreSong(song, seed) : 0;
    const match = anchor && hasMoodTags ? moodScore * 0.65 + seedScore * 0.35 : moodScore + seedScore;
    return [song.id, match + random() * 5];
  }));
  return (song, energy) => scores.get(song.id) - (energy === null ? 0 : Math.abs(energyLevels[song.energy] - energy) * 40);
}

function artistCounts(tracks) {
  const counts = new Map();
  for (const track of tracks) counts.set(track.artist, (counts.get(track.artist) ?? 0) + 1);
  return counts;
}

function choose(candidates, counts, neighboringArtists, score) {
  const spaced = candidates.filter(song => !neighboringArtists.includes(song.artist));
  const pool = spaced.length ? spaced : candidates;
  const diverse = pool.filter(song => (counts.get(song.artist) ?? 0) < 2);
  return (diverse.length ? diverse : pool).sort((a, b) => score(b) - score(a))[0];
}

export function curatePlaylist(songs, options, heard, random = Math.random) {
  const intent = parseIntent(options.mood);
  const eligible = songs.filter(song => isRecommendedCatalogSong(song) && fitsIntent(song, intent));
  const anchor = eligible.find(song => song.id === options.anchorId);
  const selected = anchor ? [anchor] : [];
  const excluded = new Set(heard);
  if (anchor) excluded.add(anchor.id);
  let remaining = eligible.filter(song => !excluded.has(song.id));
  const rank = ranker(songs, { ...options, anchorId: anchor?.id }, intent.preferences, random);
  const count = Math.min(options.count, remaining.length + selected.length);
  while (selected.length < count) {
    const target = targetEnergy(options.flow, selected.length, count);
    const next = choose(remaining, artistCounts(selected), [selected.at(-1)?.artist], song => rank(song, target));
    selected.push(next);
    remaining = remaining.filter(song => song.id !== next.id);
  }
  return selected.map(song => song.id);
}

export function replacementTrack(songs, draft, position, heard, random = Math.random) {
  const intent = parseIntent(draft.mood);
  const excluded = new Set([...draft.trackIds, ...heard]);
  const kept = draft.trackIds.map(id => songs.find(song => song.id === id));
  const neighbors = [kept[position - 1]?.artist, kept[position + 1]?.artist];
  const rank = ranker(songs, draft, intent.preferences, random);
  const target = targetEnergy(draft.flow, position, kept.length);
  const others = kept.filter((song, index) => song && index !== position);
  const candidates = songs.filter(song => isRecommendedCatalogSong(song) && !excluded.has(song.id) && fitsIntent(song, intent));
  return choose(candidates, artistCounts(others), neighbors, song => rank(song, target));
}
