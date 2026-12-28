import {describe, expect, it} from 'vitest'
import {youtubeId} from './youtube'

describe('youtubeId', () => {
  it('watch 주소', () => expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ'))
  it('다른 파라미터가 섞인 watch 주소', () =>
    expect(youtubeId('https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=10s')).toBe('dQw4w9WgXcQ'))
  it('모바일 주소', () => expect(youtubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ'))
  it('youtu.be 주소', () => expect(youtubeId('https://youtu.be/dQw4w9WgXcQ?si=abc')).toBe('dQw4w9WgXcQ'))
  it('shorts 주소', () => expect(youtubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ'))
  it('앞뒤 공백은 뺀다', () => expect(youtubeId('  https://youtu.be/dQw4w9WgXcQ ')).toBe('dQw4w9WgXcQ'))
  it('유튜브가 아니면 null', () => {
    expect(youtubeId('https://vimeo.com/123456')).toBeNull()
    expect(youtubeId('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubeId('그냥 글자')).toBeNull()
    expect(youtubeId('')).toBeNull()
  })
  it('영상 id가 없으면 null', () => expect(youtubeId('https://www.youtube.com/feed/trending')).toBeNull())
})
