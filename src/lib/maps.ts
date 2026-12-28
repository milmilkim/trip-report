// 구글맵 공식 주소 형식(Maps URLs). API 키 없이 검색 결과를 연다
export function mapsUrl(place: string): string {
  const query = place.trim()
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : ''
}
