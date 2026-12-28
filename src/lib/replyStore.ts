import {arrayRemove, arrayUnion, doc, updateDoc, type FirestoreError} from 'firebase/firestore'
import {db, TRIPS} from './firebase'

export type Reply = {text: string; createdBy: string; at: string}

// 답글이 달리는 곳. 안건(polls)과 게시판 글(posts)
export type ReplyTarget = {tripId: string; sub: 'polls' | 'posts'; id: string}

const targetRef = ({tripId, sub, id}: ReplyTarget) => doc(db, TRIPS, tripId, sub, id)

// 다른 동행이 먼저 지운 안건이나 글에 답글을 달려 할 때는 조용히 넘어간다
function ignoreMissing(err: unknown) {
  if ((err as FirestoreError).code !== 'not-found') throw err
}

// ponytail: 답글을 안건과 글 문서의 배열에 둔다. 규칙이 하위 컬렉션 아래의 하위 컬렉션을 막고 있고,
// 문서 1MiB 한도라 한 글에 답글이 수천 개가 되면 여정 바로 아래 컬렉션으로 옮긴다.
// 배열 안에는 serverTimestamp를 쓸 수 없어 기기 시각을 적는다
export function addReply(target: ReplyTarget, reply: {text: string; createdBy: string}): Promise<void> {
  return updateDoc(targetRef(target), {replies: arrayUnion({...reply, at: new Date().toISOString()})}).catch(
    ignoreMissing,
  )
}

export function deleteReply(target: ReplyTarget, reply: Reply): Promise<void> {
  return updateDoc(targetRef(target), {replies: arrayRemove(reply)}).catch(ignoreMissing)
}
