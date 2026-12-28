import {BLOCK_COLORS, type BlockColor} from './time'

export type Cover = {kind: 'none'} | {kind: 'color'; background: string} | {kind: 'image'; url: string}

// 여정의 cover 필드는 블록 색 이름이거나 올린 이미지 주소다
export function coverOf(cover: string | undefined): Cover {
  if (!cover) return {kind: 'none'}
  if (BLOCK_COLORS.includes(cover as BlockColor)) return {kind: 'color', background: `var(--color-background-${cover})`}
  return {kind: 'image', url: cover}
}
