import {readFileSync} from 'node:fs'
import {afterAll, beforeAll, beforeEach, describe, it} from 'vitest'
import {assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment} from '@firebase/rules-unit-testing'
import {arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where} from 'firebase/firestore'

let env: RulesTestEnvironment
const trip = {title: 't', startDate: '2027-02-03', endDate: '2027-02-07', slotMinTime: '07:00', slotMaxTime: '24:00', members: ['alice@x.com']}
const block = {start: '2027-02-03T09:00', end: '2027-02-03T10:00', text: 'b', memo: '', color: ''}
const T1 = 'trip_trips/t1'
const B1 = `${T1}/blocks/b1`
const N1 = `${T1}/notes/n1`
const note = {title: 'n', content: '', updatedAt: 0}

const as = (name: string, verified = true) =>
  env.authenticatedContext(name, {email: `${name}@x.com`, email_verified: verified}).firestore()

// 에뮬레이터 주소는 emulators:exec가 넣어주는 FIRESTORE_EMULATOR_HOST에서 읽힌다
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-trip',
    firestore: {rules: readFileSync(process.env.RULES_FILE ?? 'firestore.rules', 'utf8')},
  })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), T1), trip)
    await setDoc(doc(c.firestore(), B1), block)
    await setDoc(doc(c.firestore(), N1), note)
  })
})

describe('trip_ 규칙', () => {
  it('동행이 아니면 여정과 블록을 읽지 못한다', async () => {
    const bob = as('bob')
    await assertFails(getDoc(doc(bob, T1)))
    await assertFails(getDoc(doc(bob, B1)))
  })
  it('링크로 들어온 사람은 본인만 추가할 수 있다', async () => {
    await assertSucceeds(updateDoc(doc(as('bob'), T1), {members: arrayUnion('bob@x.com')}))
  })
  it('본인 추가와 함께 다른 필드를 바꾸면 거부', async () => {
    await assertFails(updateDoc(doc(as('bob'), T1), {members: arrayUnion('bob@x.com'), title: 'x'}))
  })
  it('남을 추가하면 거부', async () => {
    await assertFails(updateDoc(doc(as('bob'), T1), {members: arrayUnion('carol@x.com')}))
  })
  it('기존 동행을 빼면서 들어오면 거부', async () => {
    await assertFails(updateDoc(doc(as('bob'), T1), {members: ['bob@x.com']}))
  })
  it('참여 후에는 읽고 블록을 만들고 고치고 지운다', async () => {
    const bob = as('bob')
    await updateDoc(doc(bob, T1), {members: arrayUnion('bob@x.com')})
    await assertSucceeds(getDoc(doc(bob, T1)))
    await assertSucceeds(setDoc(doc(bob, `${T1}/blocks/b2`), block))
    await assertSucceeds(updateDoc(doc(bob, B1), {text: 'c'}))
    await assertSucceeds(deleteDoc(doc(bob, B1)))
  })
  it('동행은 여정 필드를 고친다', async () => {
    await assertSucceeds(updateDoc(doc(as('alice'), T1), {title: 'y'}))
  })
  it('동행은 자기 자신을 빼지 못한다', async () => {
    await assertFails(updateDoc(doc(as('alice'), T1), {members: []}))
  })
  it('여정을 만들 때 members는 본인 한 명이어야 한다', async () => {
    const bob = as('bob')
    await assertSucceeds(setDoc(doc(bob, 'trip_trips/t2'), {...trip, members: ['bob@x.com']}))
    await assertFails(setDoc(doc(bob, 'trip_trips/t3'), {...trip, members: ['bob@x.com', 'z@x.com']}))
  })
  it('여정은 지울 수 없다', async () => {
    await assertFails(deleteDoc(doc(as('alice'), T1)))
  })
  it('이메일 미인증 계정은 거부', async () => {
    await assertFails(getDoc(doc(as('alice', false), T1)))
  })
  it('로그인하지 않으면 거부', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), T1)))
  })
  it('내 여정 목록 조회', async () => {
    const alice = as('alice')
    await assertSucceeds(getDocs(query(collection(alice, 'trip_trips'), where('members', 'array-contains', 'alice@x.com'))))
  })
  it('동행이 아니면 메모를 읽지도 쓰지도 못한다', async () => {
    const bob = as('bob')
    await assertFails(getDoc(doc(bob, N1)))
    await assertFails(setDoc(doc(bob, `${T1}/notes/n2`), note))
  })
  it('동행은 메모를 읽고 만들고 고치고 지운다', async () => {
    const alice = as('alice')
    await assertSucceeds(getDoc(doc(alice, N1)))
    await assertSucceeds(setDoc(doc(alice, `${T1}/notes/n2`), note))
    await assertSucceeds(updateDoc(doc(alice, N1), {title: 'm'}))
    await assertSucceeds(deleteDoc(doc(alice, N1)))
  })
  it('동행은 여정 아래 새 하위 컬렉션도 읽고 쓴다', async () => {
    const alice = as('alice')
    await assertSucceeds(setDoc(doc(alice, `${T1}/polls/p1`), {text: 'p'}))
    await assertSucceeds(getDoc(doc(alice, `${T1}/polls/p1`)))
    await assertSucceeds(deleteDoc(doc(alice, `${T1}/polls/p1`)))
  })
  it('동행이 아니면 새 하위 컬렉션을 읽지도 쓰지도 못한다', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), `${T1}/polls/p1`), {text: 'p'}))
    const bob = as('bob')
    await assertFails(getDoc(doc(bob, `${T1}/polls/p1`)))
    await assertFails(setDoc(doc(bob, `${T1}/posts/x1`), {text: 'x'}))
  })
  it('하위 컬렉션 규칙이 여정 문서의 삭제 금지와 members 보호를 풀지 않는다', async () => {
    await assertFails(deleteDoc(doc(as('alice'), T1)))
    await assertFails(updateDoc(doc(as('alice'), T1), {members: ['bob@x.com']}))
  })
  describe('초대 미리보기 (trip_previews)', () => {
    const P1 = 'trip_previews/t1'
    const preview = {title: 't', startDate: '2027-02-03', endDate: '2027-02-07', cover: '', memberCount: 1, people: []}
    it('로그인하지 않아도 주소를 알면 한 건을 읽는다', async () => {
      await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), P1), preview))
      await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), P1)))
    })
    it('목록으로는 읽지 못한다', async () => {
      await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'trip_previews')))
      await assertFails(getDocs(collection(as('alice'), 'trip_previews')))
    })
    it('그 여정의 동행만 쓴다', async () => {
      await assertSucceeds(setDoc(doc(as('alice'), P1), preview))
      await assertFails(setDoc(doc(as('bob'), P1), preview))
      await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), P1), preview))
    })
  })
})
