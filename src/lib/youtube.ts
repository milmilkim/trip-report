const ID = /^[A-Za-z0-9_-]{11}$/

// youtube.com/watch, youtu.be, shorts 주소에서 영상 id를 뽑는다. 유튜브가 아니거나 id가 없으면 null
export function youtubeId(input: string): string | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m)\./, '')
  const segments = url.pathname.split('/').filter(Boolean)
  const id =
    host === 'youtu.be'
      ? segments[0]
      : host === 'youtube.com' && segments[0] === 'watch'
        ? url.searchParams.get('v')
        : host === 'youtube.com' && segments[0] === 'shorts'
          ? segments[1]
          : null
  return id && ID.test(id) ? id : null
}
