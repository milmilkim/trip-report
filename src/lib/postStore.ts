import {addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, type FirestoreError} from 'firebase/firestore'
import {db, TRIPS} from './firebase'
import {newestFirst, type Post} from './posts'

const postsRef = (tripId: string) => collection(db, TRIPS, tripId, 'posts')

export function subscribePosts(tripId: string, cb: (posts: Post[]) => void): () => void {
  return onSnapshot(
    postsRef(tripId),
    snap => cb(newestFirst(snap.docs.map(d => ({id: d.id, ...d.data()}) as Post))),
    console.error,
  )
}

export async function addPost(tripId: string, post: {text: string; images: string[]; createdBy: string}): Promise<void> {
  await addDoc(postsRef(tripId), {...post, createdAt: serverTimestamp()})
}

export function deletePost(tripId: string, postId: string): Promise<void> {
  return deleteDoc(doc(postsRef(tripId), postId)).catch(err => {
    if ((err as FirestoreError).code !== 'not-found') throw err
  })
}
