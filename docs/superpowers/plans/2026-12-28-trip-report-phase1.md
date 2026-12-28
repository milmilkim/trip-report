# 출장보고서 1단계 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Google 로그인, 여정 만들기, 링크로 동행 참여, 끌어서 짜는 타임테이블까지 동작하는 웹앱을 만든다.

**Architecture:** 서버 코드 없는 정적 SPA. 화면은 Firestore를 `onSnapshot`으로 구독하고 변경을 바로 쓴다. 타임테이블은 FullCalendar 7의 timeGrid를 Astryx 토큰으로 꾸며서 쓴다. 날짜와 시각 계산은 순수 함수 파일 하나에 모아 단위 테스트한다.

**Tech Stack:** Vite, React 19, TypeScript, `@astryxdesign/core` 0.7.36, `@stylexjs/stylex` 0.19, `@fullcalendar/react` 7.2, `temporal-polyfill`, `firebase` 12, `react-router-dom` 7, Vitest, `@firebase/rules-unit-testing`, `firebase-tools`, oxlint

**Spec:** `docs/superpowers/specs/2026-12-28-trip-report-design.md`

## Global Constraints

- 화면 문구는 전부 `src/copy.ts`에 둔다. 컴포넌트에 한글 문자열을 직접 적지 않는다.
- 문구는 스펙 "문구" 표의 확정분만 쓴다. 표에 없는 문구가 필요하면 구현을 멈추고 사용자 검토를 받는다. "검토 전" 표의 3개는 사용자가 확정하기 전에는 넣지 않는다.
- 문구와 주석에 해요체, 엠대시, 가운뎃점을 쓰지 않는다. 문장은 합니다체.
- Tailwind, shadcn을 쓰지 않는다. 화면 요소는 Astryx 컴포넌트로 만든다. props는 `npm run astryx -- component <이름> --dense`로 확인한다.
- FullCalendar는 7버전 방식만 쓴다: 플러그인은 `@fullcalendar/react/timegrid`, `/interaction`, `/themes/classic`, `/locales/ko`에서 가져오고, 블록 색은 `color`와 `contrastColor`로 준다.
- Firestore 컬렉션 이름은 `trip_trips`, 하위 컬렉션은 `blocks`.
- 시각은 시간대 없는 `YYYY-MM-DDTHH:mm` 문자열로만 저장한다. FullCalendar는 `timeZone="UTC"`.
- `members`에는 로그인 토큰의 이메일을 변형 없이 그대로 넣는다. 규칙이 토큰 이메일과 직접 비교한다.
- 보안 규칙 배포는 하지 않는다. 합본 파일 수정까지만 하고 배포는 사용자 확인 후 따로 한다.
- 커밋 메시지는 `타입: 한국어 설명` 형식. scope 표기와 Co-Authored-By 트레일러를 붙이지 않는다.
- 주석은 코드로 알 수 없는 이유와 제약만 적는다.

## Review Focus

1. 종료일이 시작일보다 앞선 기간을 입력함. 저장이 막히고 화면이 깨지지 않아야 한다. (Task 2 테스트, Task 5와 6 저장 버튼 조건)
2. 기기 시간대가 한국이 아닌 상태에서 블록을 만들고 옮김. 저장된 시각 문자열이 표에 보이는 시각과 같아야 한다. (Task 2 테스트)
3. 표시 시간이나 기간을 줄여서 범위 밖이 된 블록. 지워지지 않고 범위를 다시 넓히면 보여야 한다. (Task 6 확인 단계)
4. 이미 동행인 사람이 오프라인에서 여정을 엶. 참여 쓰기를 기다리느라 멈추지 않고 캐시로 열려야 한다. (Task 6 확인 단계)
5. 다른 동행이 지운 블록을 내 수정 창에서 저장함. 오류로 화면이 깨지지 않고 창이 닫혀야 한다. (Task 7 확인 단계)

## 파일 구조

| 파일 | 책임 |
|---|---|
| `src/copy.ts` | 화면 문구 전부 |
| `src/lib/time.ts` | 날짜 수, 표시 시간 검증, 블록과 FullCalendar 이벤트 변환, 표기 형식. 순수 함수 |
| `src/lib/firebase.ts` | Firebase 앱, `auth`, `db`, 컬렉션 이름 |
| `src/lib/auth.tsx` | 로그인 상태 context와 `useAuth` |
| `src/lib/trips.ts` | 여정과 블록의 Firestore 읽기, 쓰기, 구독 |
| `src/components/Layout.tsx` | 상단 바 |
| `src/components/Timetable.tsx`, `timetable.css` | FullCalendar 래퍼와 Astryx 토큰 연결 |
| `src/components/BlockDialog.tsx` | 블록의 글, 메모, 색, 삭제 창 |
| `src/pages/Login.tsx`, `Trips.tsx`, `Trip.tsx`, `TripSettings.tsx` | 화면 4개 |
| `src/App.tsx`, `src/main.tsx` | 라우팅, 로그인 가드, 테마 장착 |
| `firestore.rules`, `tests/rules.test.ts` | 이 앱의 규칙 블록과 규칙 테스트 |

---

### Task 1: 프로젝트 뼈대와 테마

**Files:**
- Create: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `vercel.json`, `.gitignore`, `.env.example`, `.oxlintrc.json`, `src/main.tsx`, `src/App.tsx`, `src/copy.ts`
- Delete: `spike/`

**Interfaces:**
- Produces: `copy` 객체 (`src/copy.ts`), npm 스크립트 `dev`, `build`, `lint`, `test`, `test:rules`, `astryx`

- [x] **Step 1:** `spike/`를 지우고 `git init` 한다. `.gitignore`에 `node_modules`, `dist`, `.env`, `.env.local`, `.vercel`, `*.log`를 넣는다.
- [x] **Step 2:** 의존성을 설치한다. 스크립트와 설정 파일은 `~/personal/gyeranmali`의 `package.json`, `vitest.config.ts`, `vercel.json`, `.env.example`, `.oxlintrc.json`을 따른다. `build`는 `tsc --noEmit && vite build`, `test:rules`의 프로젝트 id는 `demo-trip`.
- [x] **Step 3:** `index.html`에 `<html lang="ko">`, 제목 `출장보고서`, 나눔스퀘어 네오 CSS 링크 `https://hangeul.pstatic.net/hangeul_static/css/nanum-square-neo.css`를 넣는다.
- [x] **Step 4:** Astryx 테마 편집기로 `neutral` 기반 테마 `trip`을 만들고 본문과 제목 글꼴을 `NanumSquareNeo`로 지정한 뒤 앱 기본 테마로 추가한다. 명령은 `npm run astryx -- docs`와 `npm run astryx -- experimental theme editor --help`로 확인한다.
- [x] **Step 5:** `src/copy.ts`에 스펙 문구 표의 확정분을 아래 키로 넣는다.

```ts
export const copy = {
  appName: '출장보고서',
  nav: { trips: '여정 목록', signOut: '로그아웃' },
  offline: '오프라인 상태입니다',
  login: { google: 'Google로 로그인' },
  trips: { empty: '아직 여정이 없습니다', create: '새 여정' },
  trip: {
    settings: '여정 설정',
    memberCount: (n: number) => `동행 ${n}명`,
    tabTimetable: '타임테이블',
  },
  fields: { title: '이름', period: '기간', hours: '표시 시간', members: '동행' },
  block: { text: '내용', memo: '메모', save: '저장', remove: '삭제', cancel: '취소', noColor: '색 없음' },
} as const
```

- [x] **Step 6:** `src/main.tsx`에서 Astryx reset과 테마를 장착하고 `App`은 `copy.appName`을 `Heading`으로 띄우기만 한다.
- [x] **Step 7:** `npm run build`와 `npm run lint`를 실행한다. Expected: 둘 다 오류 없이 끝남.
- [x] **Step 8:** `npm run dev`로 띄워 제목 글꼴의 computed `font-family`가 `NanumSquareNeo`로 시작하는지 확인한다.
- [x] **Step 9:** 커밋 `chore: 프로젝트 뼈대와 Astryx 테마 구성`

### Task 2: 날짜와 시각 유틸

**Files:**
- Create: `src/lib/time.ts`
- Test: `src/lib/time.test.ts`

**Interfaces:**
- Produces:

```ts
export const BLOCK_COLORS = ['purple', 'blue', 'orange', 'green', 'pink', 'yellow', 'teal', 'gray'] as const
export type BlockColor = (typeof BLOCK_COLORS)[number]
export type Block = { id: string; start: string; end: string; text: string; memo: string; color: BlockColor | '' }
export function dayCount(startDate: string, endDate: string): number
export function isValidSlotRange(min: string, max: string): boolean
export function toLocalString(date: Date): string
export function blockToEvent(block: Block): { id: string; title: string; start: string; end: string; color: string; contrastColor: string; extendedProps: { memo: string; colorKey: BlockColor | '' } }
export function formatDay(date: string): string
```

- [x] **Step 1: 실패하는 테스트 작성**

```ts
describe('dayCount', () => {
  it('양 끝 날짜를 포함해서 센다', () => expect(dayCount('2027-02-03', '2027-02-07')).toBe(5))
  it('하루짜리는 1', () => expect(dayCount('2027-02-03', '2027-02-03')).toBe(1))
  it('종료일이 앞서면 0', () => expect(dayCount('2027-02-07', '2027-02-03')).toBe(0))
  it('월을 넘겨도 센다', () => expect(dayCount('2027-01-30', '2027-02-02')).toBe(4))
  it('형식이 틀리면 0', () => expect(dayCount('', '2027-02-03')).toBe(0))
})
describe('isValidSlotRange', () => {
  it('기본 범위', () => expect(isValidSlotRange('07:00', '24:00')).toBe(true))
  it('자정을 넘는 끝 시각', () => expect(isValidSlotRange('07:00', '26:00')).toBe(true))
  it('시작이 끝과 같거나 늦으면 거부', () => {
    expect(isValidSlotRange('09:00', '09:00')).toBe(false)
    expect(isValidSlotRange('10:00', '09:00')).toBe(false)
  })
  it('30분 단위가 아니면 거부', () => expect(isValidSlotRange('07:15', '24:00')).toBe(false))
  it('시작이 24시 이상이거나 끝이 30시를 넘으면 거부', () => {
    expect(isValidSlotRange('24:00', '26:00')).toBe(false)
    expect(isValidSlotRange('07:00', '30:30')).toBe(false)
  })
})
describe('toLocalString', () => {
  it('UTC 필드를 그대로 현지 시각 문자열로 쓴다', () =>
    expect(toLocalString(new Date('2027-02-03T09:30:00Z'))).toBe('2027-02-03T09:30'))
  it('기기 시간대와 무관하다', () => {
    const tz = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    expect(toLocalString(new Date('2027-02-04T01:00:00Z'))).toBe('2027-02-04T01:00')
    process.env.TZ = tz
  })
})
describe('blockToEvent', () => {
  const base = { id: 'b1', start: '2027-02-03T09:00', end: '2027-02-03T10:30', text: '출국', memo: '' }
  it('색 이름을 Astryx 토큰으로 바꾼다', () => {
    const e = blockToEvent({ ...base, color: 'purple' })
    expect(e).toMatchObject({ id: 'b1', title: '출국', start: '2027-02-03T09:00', end: '2027-02-03T10:30',
      color: 'var(--color-background-purple)', contrastColor: 'var(--color-text-primary)' })
    expect(e.extendedProps).toEqual({ memo: '', colorKey: 'purple' })
  })
  it('색 없는 블록은 surface 배경', () =>
    expect(blockToEvent({ ...base, color: '' }).color).toBe('var(--color-background-surface)'))
})
describe('formatDay', () => {
  it('월/일 (요일)', () => expect(formatDay('2027-02-03')).toBe('2/3 (수)'))
})
```

- [x] **Step 2:** `npm test` 실행. Expected: FAIL, `time.ts`가 없음.
- [x] **Step 3:** `src/lib/time.ts`를 구현한다. `toLocalString`은 `getUTC*`만 쓴다. `formatDay`는 `Date.UTC`로 요일을 구한다.
- [x] **Step 4:** `npm test` 실행. Expected: PASS.
- [x] **Step 5:** 커밋 `feat: 날짜와 시각 유틸 추가`

### Task 3: 보안 규칙

**Files:**
- Create: `firestore.rules`, `firebase.json`, `.firebaserc`
- Test: `tests/rules.test.ts`

**Interfaces:**
- Produces: `trip_trips/{tid}`와 `trip_trips/{tid}/blocks/{bid}`에 대한 규칙. 내용은 스펙 "권한"의 규칙 블록 그대로.

- [x] **Step 1: 실패하는 테스트 작성.** 구성은 `~/personal/gyeranmali/tests/rules.test.ts`를 따르되 `projectId: 'demo-trip'`. 로그인 컨텍스트는 `env.authenticatedContext(uid, { email, email_verified: true })`. 준비 데이터는 `trip_trips/t1` = `{ title: 't', startDate: '2027-02-03', endDate: '2027-02-07', slotMinTime: '07:00', slotMaxTime: '24:00', members: ['alice@x.com'] }`와 그 아래 `blocks/b1`. 테스트 목록:

```
동행이 아니면 여정과 블록을 읽지 못한다            bob: getDoc(t1), getDoc(t1/blocks/b1) → assertFails
링크로 들어온 사람은 본인만 추가할 수 있다          bob: updateDoc(t1, {members: arrayUnion('bob@x.com')}) → assertSucceeds
본인 추가와 함께 다른 필드를 바꾸면 거부           bob: updateDoc(t1, {members: arrayUnion('bob@x.com'), title: 'x'}) → assertFails
남을 추가하면 거부                                bob: updateDoc(t1, {members: arrayUnion('carol@x.com')}) → assertFails
기존 동행을 빼면서 들어오면 거부                   bob: updateDoc(t1, {members: ['bob@x.com']}) → assertFails
참여 후에는 읽고 블록을 만들고 고치고 지운다        bob 참여 뒤 getDoc(t1), setDoc/updateDoc/deleteDoc(blocks) → assertSucceeds
동행은 여정 필드를 고친다                          alice: updateDoc(t1, {title: 'y'}) → assertSucceeds
동행은 자기 자신을 빼지 못한다                     alice: updateDoc(t1, {members: []}) → assertFails
여정을 만들 때 members는 본인 한 명이어야 한다      bob: setDoc(t2, {...members: ['bob@x.com']}) → assertSucceeds, members: ['bob@x.com','z@x.com'] → assertFails
여정은 지울 수 없다                               alice: deleteDoc(t1) → assertFails
이메일 미인증 계정은 거부                          email_verified: false 인 alice: getDoc(t1) → assertFails
로그인하지 않으면 거부                            unauthenticatedContext: getDoc(t1) → assertFails
내 여정 목록 조회                                 alice: getDocs(query(collection('trip_trips'), where('members','array-contains','alice@x.com'))) → assertSucceeds
```

- [x] **Step 2:** `npm run test:rules` 실행. Expected: FAIL, 규칙 파일이 없음.
- [x] **Step 3:** `firestore.rules`에 스펙의 규칙 블록을 `rules_version = '2'`와 `service cloud.firestore` 틀 안에 넣는다. `firebase.json`과 `.firebaserc`는 계란말이와 같은 형태로 만든다.
- [x] **Step 4:** `npm run test:rules` 실행. Expected: 13개 PASS.
- [x] **Step 5:** 커밋 `feat: 여정 보안 규칙과 규칙 테스트 추가`

### Task 4: 로그인과 라우팅

**Files:**
- Create: `src/lib/firebase.ts`, `src/lib/auth.tsx`, `src/pages/Login.tsx`, `src/components/Layout.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`

**Interfaces:**
- Produces:

```ts
// src/lib/firebase.ts
export const auth: Auth
export const db: Firestore   // initializeFirestore(app, { localCache: persistentLocalCache() })
export const TRIPS = 'trip_trips'
// src/lib/auth.tsx
export function AuthProvider(props: { children: ReactNode }): JSX.Element
export function useAuth(): { user: User | null; email: string; loading: boolean; signIn(): Promise<void>; signOut(): Promise<void> }
```

- [x] **Step 1:** 사용자가 `.env`를 채웠는지 확인한다 (계란말이 `.env`와 같은 값). 없으면 멈추고 요청한다.
- [x] **Step 2:** `firebase.ts`를 계란말이 `src/lib/firebase.ts`와 같은 env 이름으로 만든다. `email`은 `user?.email ?? ''`.
- [x] **Step 3:** `auth.tsx`를 구현한다. `signIn`은 `signInWithPopup`과 `GoogleAuthProvider`.
- [x] **Step 4:** 라우트를 만든다: `/login`, `/`, `/t/:tripId`, `/t/:tripId/settings`. 로그인하지 않은 채 `/login` 밖의 주소를 열면 `/login`으로 보내고 원래 주소를 `location.state.from`에 담는다. 로그인하면 그 주소로 돌아간다. 없으면 `/`.
- [x] **Step 5:** `Layout`은 왼쪽에 `copy.appName`, 가운데 `copy.nav.trips` 링크, 오른쪽에 계정 아바타와 `copy.nav.signOut` 메뉴를 둔다. `navigator.onLine`이 false면 `copy.offline`을 `Banner`로 띄운다.
- [x] **Step 6:** `Login`은 `copy.appName`과 `copy.login.google` 버튼 하나.
- [x] **Step 7:** `npm run build` 실행. Expected: 통과.
- [x] **Step 8:** 화면 확인. 로그아웃 상태로 `/t/abc`를 열면 `/login`으로 가고, 로그인하면 `/t/abc`로 돌아온다.
- [x] **Step 9:** 커밋 `feat: Google 로그인과 라우팅 가드 추가`

### Task 5: 여정 데이터와 여정 목록

**Files:**
- Create: `src/lib/trips.ts`, `src/pages/Trips.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `db`, `TRIPS` (Task 4), `Block`, `dayCount` (Task 2)
- Produces:

```ts
export type Trip = { id: string; title: string; startDate: string; endDate: string; slotMinTime: string; slotMaxTime: string; members: string[] }
export function createTrip(input: { title: string; startDate: string; endDate: string }, email: string): Promise<string>
export function joinTrip(tripId: string, email: string): Promise<boolean>
export function updateTrip(tripId: string, patch: Partial<Omit<Trip, 'id'>>): Promise<void>
export function subscribeTrips(email: string, cb: (trips: Trip[]) => void): () => void
export function subscribeTrip(tripId: string, cb: (trip: Trip | null) => void, onDenied: () => void): () => void
export function subscribeBlocks(tripId: string, cb: (blocks: Block[]) => void): () => void
export function addBlock(tripId: string, block: Omit<Block, 'id'>): Promise<void>
export function updateBlock(tripId: string, blockId: string, patch: Partial<Omit<Block, 'id'>>): Promise<void>
export function deleteBlock(tripId: string, blockId: string): Promise<void>
```

- [x] **Step 1:** `trips.ts`를 구현한다. `createTrip`은 `slotMinTime: '07:00'`, `slotMaxTime: '24:00'`, `members: [email]`, `createdAt: serverTimestamp()`로 만들고 새 문서 id를 돌려준다. `joinTrip`은 `updateDoc(ref, { members: arrayUnion(email) })`가 성공하면 true, 거부되거나 문서가 없으면 false. `subscribeTrips`는 `where('members', 'array-contains', email)`. `subscribeTrip`은 `permission-denied` 오류일 때 `onDenied`를 부른다. `updateBlock`과 `deleteBlock`은 문서가 이미 없을 때의 오류를 삼킨다.
- [x] **Step 2:** `Trips` 화면을 만든다. 여정이 없으면 `copy.trips.empty`, 있으면 이름과 기간(`formatDay`)을 담은 `ClickableCard` 목록. `copy.trips.create` 버튼을 누르면 `copy.fields.title`과 `copy.fields.period`(Astryx `Calendar` 기간 선택)를 받는 창이 뜨고, 저장하면 `createTrip` 뒤 `/t/{id}`로 간다. 이름이 비었거나 `dayCount`가 0이면 `copy.block.save` 버튼을 비활성화한다.
- [x] **Step 3:** `npm run build` 실행. Expected: 통과.
- [x] **Step 4:** 화면 확인. 여정을 만들면 목록에 뜨고, 새로고침해도 남아 있다.
- [x] **Step 5:** 커밋 `feat: 여정 목록과 새 여정 만들기 추가`

### Task 6: 여정 화면, 링크 참여, 설정

**Files:**
- Create: `src/pages/Trip.tsx`, `src/pages/TripSettings.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `subscribeTrip`, `joinTrip`, `updateTrip`, `Trip` (Task 5), `isValidSlotRange`, `dayCount`, `formatDay` (Task 2)
- Produces: `Trip.tsx`가 타임테이블을 넣을 자리. Task 7이 `<Timetable trip={trip} />`를 여기에 넣는다.

- [x] **Step 1:** `Trip` 화면의 열기 순서를 구현한다. 먼저 `subscribeTrip`으로 구독한다. `onDenied`가 불리면 `joinTrip`을 시도하고, true면 다시 구독한다. false면 없는 여정 상태로 둔다. 이 순서인 이유는 이미 동행인 사람이 오프라인에서 열 때 참여 쓰기를 기다리지 않게 하기 위해서다.
- [x] **Step 2:** 없는 여정 상태의 안내 문구는 스펙 "검토 전" 표에 있다. 사용자 확정 전이므로 문구 없이 `/`로 돌려보낸다. 확정되면 `EmptyState`로 바꾼다.
- [x] **Step 3:** 여정 머리를 만든다: 이름, `formatDay(startDate) ~ formatDay(endDate)`, `copy.trip.memberCount(members.length)`, `copy.trip.settings` 버튼. 그 아래 `copy.trip.tabTimetable` 탭 하나. 링크 복사 버튼은 문구 확정 전이므로 아이콘만 있는 버튼으로 두고 `navigator.clipboard.writeText(location.href)`를 부른다.
- [x] **Step 4:** `TripSettings`를 만든다. `copy.fields`의 네 항목: 이름(`TextInput`), 기간(`Calendar` 기간 선택), 표시 시간(시작과 끝, 30분 단위 선택. 끝은 `30:00`까지), 동행(이메일 목록. 본인이 아닌 줄에만 빼기 버튼). `dayCount`가 0이거나 `isValidSlotRange`가 false면 저장 버튼을 비활성화한다. 저장은 `updateTrip`.
- [x] **Step 5:** `npm run build` 실행. Expected: 통과.
- [x] **Step 6:** 화면 확인.
  - 다른 Google 계정으로 여정 주소를 열면 바로 여정이 보이고 동행 수가 1 늘어난다.
  - 없는 주소 `/t/nope`를 열면 `/`로 간다.
  - 기간 종료일을 시작일 앞으로 고르면 저장 버튼이 비활성화된다.
  - 개발자 도구에서 네트워크를 끊고 이미 동행인 여정을 새로고침하면 여정이 열린다.
- [x] **Step 7:** 커밋 `feat: 여정 화면과 링크 참여, 여정 설정 추가`

### Task 7: 타임테이블

**Files:**
- Create: `src/components/Timetable.tsx`, `src/components/timetable.css`, `src/components/BlockDialog.tsx`
- Modify: `src/pages/Trip.tsx`

**Interfaces:**
- Consumes: `Trip`, `subscribeBlocks`, `addBlock`, `updateBlock`, `deleteBlock` (Task 5), `Block`, `BLOCK_COLORS`, `blockToEvent`, `toLocalString`, `dayCount` (Task 2)
- Produces: `export function Timetable(props: { trip: Trip }): JSX.Element`, `export function BlockDialog(props: { block: Omit<Block, 'id'> & { id?: string }; onSave(patch: { text: string; memo: string; color: BlockColor | '' }): void; onDelete?(): void; onClose(): void }): JSX.Element`

- [x] **Step 1:** `timetable.css`에서 `.timetable` 아래에 FullCalendar 변수를 Astryx 토큰에 연결한다.

```css
.timetable {
  font-family: var(--font-family-body);
  --fc-classic-background: var(--color-background-card);
  --fc-classic-faint: var(--color-background-muted);
  --fc-classic-muted: var(--color-background-muted);
  --fc-classic-foreground: var(--color-text-primary);
  --fc-classic-muted-foreground: var(--color-text-secondary);
  --fc-classic-faint-foreground: var(--color-text-disabled);
  --fc-classic-border: var(--color-border);
  --fc-classic-strong-border: var(--color-border-emphasized);
  --fc-classic-primary: var(--color-accent);
  --fc-classic-event: var(--color-accent);
  --fc-classic-highlight: var(--color-accent-muted);
  --fc-classic-today: transparent;
}
```

- [x] **Step 2:** `Timetable`에서 FullCalendar를 아래 옵션으로 띄운다.

| 옵션 | 값 |
|---|---|
| `plugins` | timeGrid, interaction, classic 테마 |
| `locale` | `@fullcalendar/react/locales/ko` |
| `timeZone` | `'UTC'` |
| `initialView` | `'trip'`, `views={{ trip: { type: 'timeGrid', duration: { days } } }}` |
| `days` | 화면 너비 768px 이상이면 `dayCount(trip.startDate, trip.endDate)`, 미만이면 1 |
| `initialDate`, `validRange` | 여정 시작일, 시작일부터 종료일 다음 날까지 |
| `headerToolbar` | 768px 이상이면 `false`, 미만이면 이전과 다음 버튼만 |
| `allDaySlot` | `false` |
| `slotDuration` | `'00:30:00'` |
| `slotMinTime`, `slotMaxTime` | `trip.slotMinTime + ':00'`, `trip.slotMaxTime + ':00'` |
| `height` | `'auto'` |
| `editable`, `selectable`, `selectMirror`, `eventResizableFromStart` | `true` |
| `selectMinDistance` | `12` |
| `events` | `blocks.map(blockToEvent)` |

- [x] **Step 3:** 시간 표기가 `7:00`, `13:30`, 날짜 머리가 `2/3 (수)` 형식이 되도록 `slotLabelFormat`, `eventTimeFormat`, `dayHeaderFormat`을 맞춘다. 옵션 타입은 `node_modules/@fullcalendar/react/chunks/*.d.ts`에서 확인한다.
- [x] **Step 4:** 조작을 연결한다.
  - `select`: 먼저 `info.view.calendar.unselect()`를 부르고, `toLocalString(info.start)`, `toLocalString(info.end)`로 빈 블록의 `BlockDialog`를 연다. 글이 빈 채로 닫으면 아무것도 만들지 않는다. 저장하면 `addBlock`.
  - `eventClick`: 그 블록의 `BlockDialog`를 연다. 저장은 `updateBlock`, 삭제는 `deleteBlock`.
  - `eventChange`: `updateBlock(trip.id, id, { start: toLocalString(event.start), end: toLocalString(event.end) })`.
- [x] **Step 5:** `BlockDialog`를 만든다. `copy.block.text`(여러 줄 `TextArea`), `copy.block.memo`(`TextArea`), 색 선택(`BLOCK_COLORS` 8개와 `copy.block.noColor`), `copy.block.save`, `copy.block.cancel`, 기존 블록일 때만 `copy.block.remove`. 768px 이상은 `Dialog`, 미만은 `BottomSheet`.
- [x] **Step 6:** 메모가 있는 블록은 블록 오른쪽 위에 작은 점 표시를 붙인다 (`eventContent` 또는 `eventClass`와 CSS). 긴 글은 블록 밖으로 넘치지 않고 잘리게 한다.
- [x] **Step 7:** `Trip.tsx`의 타임테이블 자리에 `<Timetable trip={trip} />`를 넣는다.
- [x] **Step 8:** `npm run build`와 `npm test` 실행. Expected: 통과.
- [x] **Step 9:** 화면 확인.
  - 빈 칸 클릭으로는 블록이 안 생기고, 끌면 창이 뜨고, 글을 넣어 저장하면 블록 하나만 생긴다.
  - 블록을 다른 날짜로 옮기고 끝을 끌어 늘린 뒤 새로고침해도 그대로다.
  - 다른 브라우저(다른 계정)에서 같은 여정을 열어두면 변경이 새로고침 없이 반영된다.
  - 설정에서 표시 시간을 `07:00`부터 `26:00`으로 바꾸면 새벽 칸이 생긴다. 다음 날 새벽 블록이 어느 열에 그려지는지 기록한다.
  - 표시 시간을 `10:00`부터로 좁혔다가 다시 `07:00`으로 넓히면 9시 블록이 그대로 있다.
  - 한쪽에서 블록을 지운 뒤 다른 쪽에서 열려 있던 그 블록의 창을 저장해도 오류 화면이 뜨지 않고 창이 닫힌다.
  - 폰 너비(375px)에서 하루씩 보이고 이전, 다음으로 날짜를 넘길 수 있다.
- [x] **Step 10:** 커밋 `feat: 끌어서 짜는 타임테이블 추가`

### Task 8: 디자인 점검과 규칙 합본

**Files:**
- Modify: `~/personal/project-merge/firestore.rules` (끝에 `trip_` 블록 추가)
- Modify: 필요한 화면 파일과 테마

- [ ] **Step 1:** 로그인, 여정 목록, 여정, 설정, 블록 창을 PC 너비와 폰 너비에서 스크린샷으로 찍어 사용자에게 보인다. 통과 기준은 스펙 "디자인"대로 사용자 판단이다. 지적받은 곳을 고친다.
- [x] **Step 2:** 스펙 "검토 전" 문구 3개의 확정 여부를 사용자에게 확인하고, 확정된 것만 `copy.ts`와 화면에 넣는다.
- [x] **Step 3:** `~/personal/project-merge/firestore.rules`의 마지막 `match` 블록 뒤, 닫는 중괄호 두 개 앞에 `// ===== 출장보고서 (trip-report) / trip_ prefix 컬렉션 =====` 주석과 이 앱의 함수 3개, `match /trip_trips/{tid}` 블록을 붙인다. 기존 블록은 건드리지 않는다. 룰렛 규칙은 추가하지 않는다.
- [x] **Step 4:** 합본 파일로 규칙 테스트를 한 번 돌린다: `tests/rules.test.ts`가 읽는 규칙 경로를 환경 변수 `RULES_FILE`로 바꿀 수 있게 하고 `RULES_FILE=~/personal/project-merge/firestore.rules npm run test:rules`. Expected: 13개 PASS.
- [x] **Step 5:** `npm run lint`, `npm test`, `npm run test:rules`, `npm run build` 실행. Expected: 전부 통과.
- [ ] **Step 6:** 커밋 `chore: 1단계 디자인 점검 반영`. `project-merge` 레포의 규칙 변경은 그 레포에서 따로 커밋한다.
- [x] **Step 7:** 사용자에게 남은 일을 알린다: 규칙 배포 확인, Firebase 승인된 도메인에 버셀 도메인 추가, 버셀에 레포 연결.
