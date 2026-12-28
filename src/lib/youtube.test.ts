import {describe, expect, it} from 'vitest'
import {youtubeId} from './youtube'

describe('youtubeId', () => {
  it('watch 주소', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })
  it('youtu.be 주소', () => {
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ?si=abc123')).toBe('dQw4w9WgXcQ')
  })
  it('shorts 주소', () =>
    expect(youtubeId('https://www.youtube.com/shorts/a1B2-c3_D4e?feature=share')).toBe('a1B2-c3_D4e'))
  it('앞뒤 공백과 빠진 https://를 받아준다', () => {
    expect(youtubeId('  https://youtu.be/dQw4w9WgXcQ \n')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })
  it('유튜브가 아닌 주소는 null', () => {
    expect(youtubeId('https://vimeo.com/123456789')).toBeNull()
    expect(youtubeId('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubeId('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubeId('https://example.com/?u=https://youtu.be/dQw4w9WgXcQ')).toBeNull()
  })
  it('영상 id가 없거나 형식이 틀리면 null', () => {
    expect(youtubeId('')).toBeNull()
    expect(youtubeId('스키장 가기')).toBeNull()
    expect(youtubeId('https://www.youtube.com/')).toBeNull()
    expect(youtubeId('https://www.youtube.com/watch?v=short')).toBeNull()
    expect(youtubeId('https://www.youtube.com/@channel')).toBeNull()
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ"onload="x')).toBeNull()
  })
  it('http가 아닌 주소는 null', () => expect(youtubeId('javascript://youtu.be/dQw4w9WgXcQ')).toBeNull())
})
