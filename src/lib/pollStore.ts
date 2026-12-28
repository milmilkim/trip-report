import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type FirestoreError,
} from 'firebase/firestore'
import {db, TRIPS} from './firebase'
import {oldestFirst, type Poll, type Vote} from './polls'

const pollsRef = (tripId: string) => collection(db, TRIPS, tripId, 'polls')

// 다른 동행이 먼저 지운 안건에 투표하거나 다시 지우려 할 때는 조용히 넘어간다
function ignoreMissing(err: unknown) {
  if ((err as FirestoreError).code !== 'not-found') throw err
}

export function subscribePolls(tripId: string, cb: (polls: Poll[]) => void): () => void {
  return onSnapshot(
    pollsRef(tripId),
    snap => cb(oldestFirst(snap.docs.map(d => ({id: d.id, ...d.data()}) as Poll))),
    console.error,
  )
}

export async function addPoll(tripId: string, poll: {text: string; youtube: string; createdBy: string}): Promise<void> {
  await addDoc(pollsRef(tripId), {...poll, votes: {}, createdAt: serverTimestamp()})
}

// 내 표의 필드만 고친다. votes를 통째로 쓰면 동시에 누른 다른 동행의 표가 지워진다
export function castVote(tripId: string, pollId: string, uid: string, vote: Vote | null): Promise<void> {
  return updateDoc(doc(pollsRef(tripId), pollId), {[`votes.${uid}`]: vote ?? deleteField()}).catch(ignoreMissing)
}

export function deletePoll(tripId: string, pollId: string): Promise<void> {
  return deleteDoc(doc(pollsRef(tripId), pollId)).catch(ignoreMissing)
}
