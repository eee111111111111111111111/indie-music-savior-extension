import { selectSong } from './recommender.mjs';
import { normalizePlaylists } from './playlist.mjs';
import { parseIntent, fitsIntent } from './intent.mjs';
import { isRecommendedCatalogSong } from './catalog-links.mjs';

export function normalizeState(value, songs) {
  const valid = new Set(songs.map(song => song.id));
  const ids = input => [...new Set(Array.isArray(input) ? input.filter(id => valid.has(id)) : [])];
  return {
    favorites: ids(value?.favorites),
    seen: ids(value?.seen),
    heard: ids(value?.heard),
    playlists: normalizePlaylists(value?.playlists, valid),
    currentId: valid.has(value?.currentId) ? value.currentId : null,
    mood: typeof value?.mood === 'string' ? value.mood.slice(0, 220) : ''
  };
}

export function discover(songs, state, text, mode = 'mood', random = Math.random) {
  const unseen = songs.filter(song => isRecommendedCatalogSong(song)
    && !state.seen.includes(song.id) && !state.heard?.includes(song.id));
  if (!unseen.length) return { exhausted: true };
  const intent = parseIntent(mode === 'random' ? '' : text);
  const eligible = unseen.filter(song => fitsIntent(song, intent));
  if (!eligible.length) return { noMatch: true, intent };
  const result = selectSong(eligible, intent.preferences, state.currentId, mode, random);
  return { ...result, preferences: intent.preferences, intent, exhausted: false };
}

export function toggleFavorite(state, id) {
  return { ...state, favorites: state.favorites.includes(id)
    ? state.favorites.filter(item => item !== id) : [...state.favorites, id] };
}

export const tagLabels = {
  melancholic:'憂傷', lonely:'孤單', dreamy:'夢幻', nostalgic:'懷舊', relaxed:'放鬆',
  energetic:'有活力', romantic:'浪漫', warm:'溫暖', hopeful:'希望', introspective:'沉思',
  carefree:'自在', angry:'憤怒', rainy:'雨天', cloudy:'陰天', night:'深夜', morning:'早晨',
  sunset:'黃昏', coffee:'咖啡', study:'讀書', walking:'散步', drive:'兜風', weekend:'週末',
  city:'城市', low:'低能量', medium:'中能量', high:'高能量'
};

export function describeMatch(song, result) {
  if (result.fallback) return '沒有符合的偏好標籤，已從仍符合排除條件的歌曲中選出。';
  if (result.matchScore === null) return '隨機探索：從這輪尚未出現的歌曲中選出。';
  const p = result.preferences;
  const matches = [
    ...p.moods.filter(tag => song.mood.includes(tag)),
    ...p.genres.filter(tag => song.genre.includes(tag)),
    ...p.scenes.filter(tag => song.scene.includes(tag)),
    ...p.instruments.filter(tag => song.instruments.includes(tag)),
    ...(p.energy !== 'any' && p.energy === song.energy ? [p.energy] : [])
  ];
  return matches.length ? `符合標籤：${matches.map(tag => tagLabels[tag] || tag).join('、')}。`
    : '根據曲庫中相近的能量標籤推薦。';
}
