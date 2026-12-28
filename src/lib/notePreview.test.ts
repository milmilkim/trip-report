import {describe, expect, it} from 'vitest'
import {notePreview} from './notePreview'

const doc = (children: unknown[]) => JSON.stringify({root: {type: 'root', children}})
const p = (...texts: string[]) => ({type: 'paragraph', children: texts.map(text => ({type: 'text', text}))})

describe('notePreview', () => {
  it('문단마다 줄을 나눠 글만 뽑는다', () =>
    expect(notePreview(doc([p('환전하기'), p('유심 ', '사기')])).text).toBe('환전하기\n유심 사기'))
  it('목록처럼 안쪽에 있는 글도 뽑는다', () =>
    expect(
      notePreview(doc([{type: 'list', children: [{type: 'listitem', children: [{type: 'text', text: '여권'}]}]}])).text,
    ).toBe('여권'))
  it('첫 이미지 주소를 돌려준다', () =>
    expect(notePreview(doc([p('a'), {type: 'image', src: 'https://x/1.png'}, {type: 'image', src: 'https://x/2.png'}])).image).toBe(
      'https://x/1.png',
    ))
  it('빈 내용이나 깨진 내용은 빈 미리보기', () => {
    expect(notePreview('')).toEqual({text: '', image: undefined})
    expect(notePreview('{oops')).toEqual({text: '', image: undefined})
  })
})
