// 유튜브 영상 주소(watch, youtu.be, shorts)에서 영상 id를 뽑는다. 유튜브가 아니거나 id가 없으면 null.
// 이 id로만 썸네일과 재생 주소를 만들기 때문에 형식(11자)을 여기서 확인한다
export function youtubeId(input: string): string | null {
  const text = input.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^(www|m)\./, '')
  let id: string | null | undefined
  if (host === 'youtu.be') id = url.pathname.slice(1)
  else if (host !== 'youtube.com') return null
  else if (url.pathname === '/watch') id = url.searchParams.get('v')
  else id = url.pathname.match(/^\/shorts\/([^/]+)/)?.[1]

  return id && /^[\w-]{11}$/.test(id) ? id : null
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`
