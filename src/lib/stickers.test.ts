import {describe, expect, it} from 'vitest'
import {STICKERS, stickerUrl} from './stickers'

describe('stickers', () => {
  it('프리셋마다 SVG 파일이 있다', () => {
    expect(STICKERS).toHaveLength(24)
    for (const key of STICKERS) expect(stickerUrl(key)).toMatch(/svg/)
  })
  it('프리셋에 없는 값(예전에 저장된 이모지 글자)은 주소가 없다', () => expect(stickerUrl('🏨')).toBeUndefined())
})
