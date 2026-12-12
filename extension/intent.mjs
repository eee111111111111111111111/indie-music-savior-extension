import { localPreferences } from './recommender.mjs';

const exclusions = [
  { label: '高能量', field: 'energy', values: ['high'], words: ['吵鬧', '很吵', '吵', '激烈', '高能量', '快節奏', '熱血', 'loud', 'high energy', 'fast'] },
  { label: '低能量', field: 'energy', values: ['low'], words: ['安靜', '緩慢', '低能量', 'quiet', 'slow'] },
  { label: '搖滾', field: 'genre', values: ['indie rock', 'alternative rock'], words: ['搖滾', 'rock'] },
  { label: '獨立搖滾', field: 'genre', values: ['indie rock'], words: ['獨立搖滾', 'indie rock'] },
  { label: '另類搖滾', field: 'genre', values: ['alternative rock'], words: ['另類搖滾', 'alternative rock'] },
  { label: '獨立流行', field: 'genre', values: ['indie pop'], words: ['獨立流行', 'indie pop'] },
  { label: '夢幻流行', field: 'genre', values: ['dream pop'], words: ['夢幻流行', 'dream pop'] },
  { label: '後龐克', field: 'genre', values: ['post-punk'], words: ['後龐克', 'post-punk'] },
  { label: 'Lo-fi', field: 'genre', values: ['lo-fi'], words: ['低傳真', 'lo-fi', 'lofi'] },
  { label: '瞪鞋', field: 'genre', values: ['shoegaze'], words: ['瞪鞋', 'shoegaze'] },
  { label: '憂傷', field: 'mood', values: ['melancholic'], words: ['悲傷', '傷感', '憂傷', '難過', '陰鬱', 'sad'] },
  { label: '夢幻', field: 'mood', values: ['dreamy'], words: ['夢幻', '迷幻', 'dreamy'] },
  { label: '鼓', field: 'instruments', values: ['drums'], words: ['鼓聲', '鼓', 'drums'] },
  { label: '吉他', field: 'instruments', values: ['guitar', 'fuzzy guitar'], words: ['吉他', 'guitar'] },
  { label: '失真吉他', field: 'instruments', values: ['fuzzy guitar'], words: ['失真吉他', '破音吉他', '失真', '破音', 'fuzzy guitar'] }
];
const byWord = new Map(exclusions.flatMap(rule => rule.words.map(word => [word, rule])));
const escaped = word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = [...byWord.keys()].sort((a, b) => b.length - a.length).map(word =>
  /^[a-z]/.test(word) ? `${escaped(word)}\\b` : escaped(word)).join('|');
const prefix = '(?:不要|不想聽|不想要|避免|排除|不喜歡|不愛聽|不聽|別|\\bno\\s+|\\bavoid\\s+|\\bnot\\s+)';
const modifiers = '(?:\\s|再|那麼|這麼|過於|太|有|聽起來|聽|很|too\\s+)*';
const target = `${modifiers}(?:${words})`;
const excludedPhrase = new RegExp(`${prefix}(${target}(?:(?:\\s*(?:或|和|與|、|\\bor\\b|\\band\\b))${target})*)`, 'giu');
const excludedWord = new RegExp(words, 'giu');

export function parseIntent(text) {
  const rules = new Set();
  const positiveText = text.replace(excludedPhrase, (_phrase, targets) => {
    for (const word of targets.match(excludedWord) ?? []) rules.add(byWord.get(word.toLowerCase()));
    return ' ';
  });
  const preferences = localPreferences(positiveText);
  if (!preferences.scenes.length && /通勤|搭捷運|搭公車|搭火車|坐車|commut(e|ing)/i.test(positiveText)) {
    preferences.scenes = ['city', 'walking'];
  }
  if (preferences.energy === 'any' && /運動|跑步|健身|重訓|workout|jogging/i.test(positiveText)
      && ![...rules].some(rule => rule.field === 'energy' && rule.values.includes('high'))) {
    preferences.energy = 'high';
  }
  if (preferences.energy === 'any' && [...rules].some(rule => rule.field === 'energy' && rule.values.includes('high'))) {
    preferences.energy = 'low';
  }
  return { preferences, exclusions: [...rules] };
}

export function fitsIntent(song, intent) {
  return !intent.exclusions.some(rule => {
    if (rule.field === 'instruments' && song.tags_provisional && !song.instruments.length) return true;
    const tags = rule.field === 'energy' ? [song.energy] : song[rule.field];
    return rule.values.some(tag => tags.includes(tag));
  });
}

export function describeExclusions(intent) {
  return intent.exclusions.length ? `排除：${intent.exclusions.map(rule => rule.label).join('、')}` : '';
}
