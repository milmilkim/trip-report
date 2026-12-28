import type {Reply} from './replyStore'
import {formatStamp} from './time'

type Stamp = {toMillis(): number}

export type Post = {
  id: string
  text: string
  images?: string[]
  replies?: Reply[]
  createdBy: string
  createdAt?: Stamp | null
}

// 방금 올려 아직 서버에 닿지 않은 글은 createdAt이 비어 있으므로 맨 위에 둔다
export function newestFirst<T extends {createdAt?: Stamp | null}>(items: T[]): T[] {
  const order = (item: T) => item.createdAt?.toMillis() ?? Infinity
  return [...items].sort((a, b) => order(b) - order(a))
}

export function postStamp(at: Stamp | null | undefined): string {
  return at ? formatStamp(new Date(at.toMillis()).toISOString()) : ''
}
