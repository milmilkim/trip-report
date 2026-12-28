import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type FirestoreError,
  type QuerySnapshot,
  type Timestamp,
} from 'firebase/firestore'
import {db, TRIPS} from './firebase'
import {castVote, type Choice, type Votes} from './votes'
import type {Preview} from './preview'
import type {Block} from './time'

export type Note = {
  id: string
  title: string
  content: string
  place?: string
  images?: string[]
  createdAt?: Timestamp | null
}

export type Trip = {
  id: string
  title: string
  startDate: string
  endDate: string
  slotMinTime: string
  slotMaxTime: string
  members: string[]
  images?: TripImage[]
  cover?: string
  // 동행이 여정을 열 때 자기 Google 계정 이름과 사진을 적어 둔다. 키는 uid
  profiles?: Record<string, Profile>
  // 동행마다 본인 드라이브에 만든 백업 시트. 키는 uid
  sheets?: Record<string, BackupSheet>
}

export type BackupSheet = {id: string; at: string}

export type Profile = {email: string; name: string; photo: string}

export type TripImage = {url: string; publicId: string; at: string}

const tripRef = (tripId: string) => doc(db, TRIPS, tripId)
const blocksRef = (tripId: string) => collection(db, TRIPS, tripId, 'blocks')
const notesRef = (tripId: string) => collection(db, TRIPS, tripId, 'notes')

// 다른 동행이 먼저 지운 블록을 고치려 할 때는 조용히 넘어간다
function ignoreMissing(err: unknown) {
  if ((err as FirestoreError).code !== 'not-found') throw err
}

export async function createTrip(
  input: {title: string; startDate: string; endDate: string},
  email: string,
): Promise<string> {
  const ref = doc(collection(db, TRIPS))
  await setDoc(ref, {
    ...input,
    slotMinTime: '07:00',
    slotMaxTime: '24:00',
    members: [email],
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// 동행이 아니면 여정을 읽을 수 없으므로 읽지 않고 쓰기만 시도한다. 없는 여정이면 규칙에서 거부된다
export async function joinTrip(tripId: string, email: string): Promise<boolean> {
  try {
    await updateDoc(tripRef(tripId), {members: arrayUnion(email)})
    return true
  } catch {
    return false
  }
}

// members는 통째로 덮어쓰지 않고 뺄 사람만 지운다. 설정 화면을 여는 동안 링크로 들어온 동행이 지워지지 않게 하기 위해서다
export function updateTrip(
  tripId: string,
  patch: Partial<Omit<Trip, 'id' | 'members'>>,
  removedMembers: string[] = [],
): Promise<void> {
  return updateDoc(tripRef(tripId), {
    ...patch,
    ...(removedMembers.length > 0 && {members: arrayRemove(...removedMembers)}),
  })
}

export function subscribeTrips(email: string, cb: (trips: Trip[]) => void): () => void {
  return onSnapshot(
    query(collection(db, TRIPS), where('members', 'array-contains', email)),
    snap => {
      const trips = snap.docs.map(d => ({id: d.id, ...d.data()}) as Trip)
      cb(trips.sort((a, b) => b.startDate.localeCompare(a.startDate)))
    },
    console.error,
  )
}

export function subscribeTrip(tripId: string, cb: (trip: Trip | null) => void, onDenied: () => void): () => void {
  return onSnapshot(
    tripRef(tripId),
    snap => cb(snap.exists() ? ({id: snap.id, ...snap.data()} as Trip) : null),
    err => (err.code === 'permission-denied' ? onDenied() : console.error(err)),
  )
}

const toBlocks = (snap: QuerySnapshot) => snap.docs.map(d => ({id: d.id, ...d.data()}) as Block)

export function subscribeBlocks(tripId: string, cb: (blocks: Block[]) => void): () => void {
  return onSnapshot(blocksRef(tripId), snap => cb(toBlocks(snap)), console.error)
}

export async function fetchBlocks(tripId: string): Promise<Block[]> {
  return toBlocks(await getDocs(blocksRef(tripId)))
}

export async function addBlock(tripId: string, block: Omit<Block, 'id'>): Promise<void> {
  await addDoc(blocksRef(tripId), block)
}

export function updateBlock(tripId: string, blockId: string, patch: Partial<Omit<Block, 'id'>>): Promise<void> {
  return updateDoc(doc(blocksRef(tripId), blockId), patch).catch(ignoreMissing)
}

export function deleteBlock(tripId: string, blockId: string): Promise<void> {
  return deleteDoc(doc(blocksRef(tripId), blockId)).catch(ignoreMissing)
}

function toNotes(snap: QuerySnapshot): Note[] {
  // 아직 서버에 닿지 않은 새 메모는 createdAt이 비어 있으므로 맨 뒤에 둔다
  const order = (note: Note) => note.createdAt?.toMillis() ?? Infinity
  return snap.docs.map(d => ({id: d.id, ...d.data()}) as Note).sort((a, b) => order(a) - order(b))
}

export function subscribeNotes(tripId: string, cb: (notes: Note[]) => void): () => void {
  return onSnapshot(notesRef(tripId), snap => cb(toNotes(snap)), console.error)
}

export async function fetchNotes(tripId: string): Promise<Note[]> {
  return toNotes(await getDocs(notesRef(tripId)))
}

export function addNote(tripId: string): string {
  const ref = doc(notesRef(tripId))
  setDoc(ref, {title: '', content: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp()}).catch(
    console.error,
  )
  return ref.id
}

export function updateNote(
  tripId: string,
  noteId: string,
  patch: {title?: string; content?: string; place?: string; images?: string[]},
): Promise<void> {
  return updateDoc(doc(notesRef(tripId), noteId), {...patch, updatedAt: serverTimestamp()}).catch(ignoreMissing)
}

export function deleteNote(tripId: string, noteId: string): Promise<void> {
  return deleteDoc(doc(notesRef(tripId), noteId)).catch(ignoreMissing)
}

// ponytail: 올린 이미지 기록을 여정 문서의 배열에 둔다(규칙 추가 없이 동행이 쓸 수 있음). 문서 1MiB 한도라 수천 장이 되면 하위 컬렉션으로 옮긴다
export function recordImage(tripId: string, image: {url: string; publicId: string}): Promise<void> {
  return updateDoc(tripRef(tripId), {images: arrayUnion({...image, at: new Date().toISOString()})})
}

// 앱 목록과 블록에서만 뺀다. Cloudinary의 파일은 서명이 있어야 지울 수 있어 그대로 남는다 (사용자 결정)
export async function deleteImage(tripId: string, image: TripImage): Promise<void> {
  await updateDoc(tripRef(tripId), {images: arrayRemove(image)})
  const using = await getDocs(query(blocksRef(tripId), where('images', 'array-contains', image.url)))
  await Promise.all(using.docs.map(block => updateDoc(block.ref, {images: arrayRemove(image.url)})))
}

export function saveProfile(tripId: string, uid: string, profile: Profile): Promise<void> {
  return updateDoc(tripRef(tripId), {[`profiles.${uid}`]: profile})
}

export function saveSheet(tripId: string, uid: string, sheet: BackupSheet): Promise<void> {
  return updateDoc(tripRef(tripId), {[`sheets.${uid}`]: sheet})
}

const previewRef = (tripId: string) => doc(db, 'trip_previews', tripId)

export function savePreview(tripId: string, preview: Preview): Promise<void> {
  return setDoc(previewRef(tripId), preview)
}

// 로그인 전에도 읽힌다. 없거나 규칙이 아직 배포되지 않았으면 null
export async function getPreview(tripId: string): Promise<Preview | null> {
  try {
    const snap = await getDoc(previewRef(tripId))
    return snap.exists() ? (snap.data() as Preview) : null
  } catch (err) {
    console.error(err)
    return null
  }
}

// 창에서 올린 이미지는 저장을 눌러야 여정의 이미지 목록에 기록한다. 취소하면 앱에는 흔적이 남지 않는다
const uploadedNotSaved = new Map<string, string>()

export function holdUpload(image: {url: string; publicId: string}) {
  uploadedNotSaved.set(image.url, image.publicId)
}

export function commitImages(tripId: string, urls: string[]) {
  for (const url of urls) {
    const publicId = uploadedNotSaved.get(url)
    if (!publicId) continue
    uploadedNotSaved.delete(url)
    recordImage(tripId, {url, publicId}).catch(console.error)
  }
}

export type Poll = {
  id: string
  text: string
  youtube: string
  votes?: Votes
  createdBy: string
  createdAt?: Timestamp | null
}

const pollsRef = (tripId: string) => collection(db, TRIPS, tripId, 'polls')

export function subscribePolls(tripId: string, cb: (polls: Poll[]) => void): () => void {
  // 아직 서버에 닿지 않은 새 안건은 createdAt이 비어 있으므로 맨 앞(최신)에 둔다
  const order = (poll: Poll) => poll.createdAt?.toMillis() ?? Infinity
  return onSnapshot(
    pollsRef(tripId),
    snap => cb(snap.docs.map(d => ({id: d.id, ...d.data()}) as Poll).sort((a, b) => order(b) - order(a))),
    console.error,
  )
}

export async function addPoll(tripId: string, poll: {text: string; youtube: string; createdBy: string}): Promise<void> {
  await addDoc(pollsRef(tripId), {...poll, votes: {}, createdAt: serverTimestamp()})
}

// 내 표만 바꾼다. 다른 동행이 동시에 눌러도 서로의 표를 덮어쓰지 않게 필드 하나만 쓴다
export function votePoll(tripId: string, poll: Poll, uid: string, choice: Choice): Promise<void> {
  const mine = castVote(poll.votes ?? {}, uid, choice)[uid]
  return updateDoc(doc(pollsRef(tripId), poll.id), {[`votes.${uid}`]: mine ?? deleteField()}).catch(ignoreMissing)
}

export function deletePoll(tripId: string, pollId: string): Promise<void> {
  return deleteDoc(doc(pollsRef(tripId), pollId)).catch(ignoreMissing)
}

export type Post = {id: string; text: string; images?: string[]; createdBy: string; createdAt?: Timestamp | null}

const postsRef = (tripId: string) => collection(db, TRIPS, tripId, 'posts')

export function subscribePosts(tripId: string, cb: (posts: Post[]) => void): () => void {
  // 아직 서버에 닿지 않은 새 글은 createdAt이 비어 있으므로 맨 위(최신)에 둔다
  const order = (post: Post) => post.createdAt?.toMillis() ?? Infinity
  return onSnapshot(
    postsRef(tripId),
    snap => cb(snap.docs.map(d => ({id: d.id, ...d.data()}) as Post).sort((a, b) => order(b) - order(a))),
    console.error,
  )
}

export async function addPost(tripId: string, post: {text: string; images: string[]; createdBy: string}): Promise<void> {
  await addDoc(postsRef(tripId), {...post, createdAt: serverTimestamp()})
}

export function deletePost(tripId: string, postId: string): Promise<void> {
  return deleteDoc(doc(postsRef(tripId), postId)).catch(ignoreMissing)
}
