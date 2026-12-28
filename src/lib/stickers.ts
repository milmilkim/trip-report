// Fluent Emoji (Flat), MIT. 출처와 라이선스는 src/assets/stickers/LICENSE
export const STICKERS = [
  'airplane',
  'bullet-train',
  'tram',
  'bus',
  'taxi',
  'luggage',
  'hotel',
  'hot-springs',
  'steaming-bowl',
  'sushi',
  'crab',
  'beer-mug',
  'hot-beverage',
  'soft-ice-cream',
  'shopping-bags',
  'camera',
  'roller-coaster',
  'ferris-wheel',
  'snowman',
  'skis',
  'shinto-shrine',
  'ticket',
  'yen-banknote',
  'zzz',
]

const urls = import.meta.glob<string>('../assets/stickers/*.svg', {eager: true, query: '?url', import: 'default'})

export function stickerUrl(key: string): string | undefined {
  return urls[`../assets/stickers/${key}.svg`]
}
