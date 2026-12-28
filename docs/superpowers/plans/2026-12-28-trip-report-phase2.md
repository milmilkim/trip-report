# 출장보고서 2단계 구현 계획 (항공 탭, 스티커, 메모 탭, 이미지)

**Goal:** 여정 화면에 항공 탭과 메모 탭을 더하고, 블록에 스티커와 이미지를 붙일 수 있게 한다.

**Spec:** `docs/superpowers/specs/2026-12-28-trip-report-design.md` 의 "항공편, 스티커, 블록 이미지 (1.5단계)", "메모장 (2단계)", "이미지 첨부 (3단계)"

## Global Constraints

- 1단계 계획의 Global Constraints를 그대로 따른다 (문구는 `src/copy.ts`, 확정분만, Astryx 컴포넌트, FullCalendar 7 방식, 시각은 시간대 없는 문자열, 배포 금지, 커밋 형식).
- 미확정 문구("이미지", "이미지 추가", 메모 탭에 새로 필요한 문구)는 사용자 확정 전에 화면에 넣지 않는다.
- 화면 확인은 에뮬레이터로 한다. 사용자의 `dev:emu`(5183, 8080, 9099)와 실프로젝트 데이터는 건드리지 않는다. 에뮬레이터와 dev 서버는 다른 포트로 띄운다.
- 단계를 끝낼 때마다 체크하고 Task마다 커밋한다.

---

### Task 1: 하루 안에서만 블록 생성

**Files:** `src/lib/time.ts`, `src/lib/time.test.ts`, `src/components/Timetable.tsx`

- [x] **Step 1:** `sameColumn(start, end, slotMinTime)` 의 실패하는 테스트를 쓴다. 같은 열이면 true, 날짜 열을 넘으면 false, 표시 시간이 자정을 넘는 경우 23:00~다음 날 01:00은 true.
- [x] **Step 2:** 구현하고 `Timetable`의 `selectAllow`와 `eventAllow`에 연결한다.
- [x] **Step 3:** `npm test`, `npm run build`. 커밋 `fix: 블록이 하루 안에서만 만들어지게 제한`

### Task 2: 항공 탭

**Files:** `src/lib/time.ts`(+test), `src/lib/trips.ts`, `src/copy.ts`, `src/components/FlightDialog.tsx`, `src/components/Flights.tsx`, `src/components/Timetable.tsx`, `src/pages/Trip.tsx`

- [x] **Step 1:** `Block`에 선택 필드 `kind`, `direction`, `from`, `to`, `airline`, `flightNo`, `sticker`, `images`를 더한다. `blockToEvent`가 항공편을 옮기거나 늘릴 수 없는 이벤트로 바꾸는 테스트를 먼저 쓴다. 도착 시각이 출발 시각보다 이르면 다음 날로 보는 `flightEnd(date, depart, arrive)` 테스트도 쓴다.
- [x] **Step 2:** 구현한다. 항공편 블록의 색은 고정(`cyan`)이다.
- [x] **Step 3:** `copy.ts`에 확정 문구(항공, 메모, 가는편, 오는편, 항공편 추가, 날짜, 출발, 도착, 공항, 항공사, 편명, 스티커, 스티커 없음)를 넣는다.
- [x] **Step 4:** `FlightDialog`(구분, 날짜, 출발 시각과 공항, 도착 시각과 공항, 항공사, 편명, 메모, 저장, 취소, 삭제)와 `Flights`(카드 목록과 추가 버튼)를 만든다. 시각은 분 단위 그대로 저장한다.
- [x] **Step 5:** `Trip.tsx`의 탭을 타임테이블, 항공으로 늘린다. 타임테이블에서 항공편 블록을 누르면 `FlightDialog`가 뜬다.
- [x] **Step 6:** 검사와 화면 확인(10:20~13:10 항공편이 그 위치에 그려지고 끌 수 없음). 커밋 `feat: 항공 탭 추가`

### Task 3: 스티커

**Files:** `src/lib/time.ts`(+test), `src/components/BlockDialog.tsx`, `src/components/Timetable.tsx`, `src/components/timetable.css`

- [x] **Step 1:** `STICKERS` 프리셋과 `blockToEvent`의 `sticker` 전달 테스트를 먼저 쓴다.
- [x] **Step 2:** 블록 창에 스티커 선택(프리셋과 "스티커 없음")을 넣고 타임테이블 블록 모서리에 표시한다.
- [x] **Step 3:** 검사와 화면 확인. 커밋 `feat: 블록 스티커 추가`

### Task 4: 메모 탭

**Files:** `firestore.rules`, `tests/rules.test.ts`, `src/lib/trips.ts`, `src/components/Notes.tsx`, `src/pages/Trip.tsx`, `package.json`

- [x] **Step 1:** `notes` 하위 컬렉션 규칙 테스트(동행만 읽고 씀, 동행이 아니면 거부)를 먼저 쓰고 실패를 확인한다.
- [x] **Step 2:** `firestore.rules`에 `match /notes/{nid}` 를 더한다. 규칙 테스트 통과.
- [x] **Step 3:** `@astryxdesign/richtext`를 설치하고 `trips.ts`에 메모 구독, 추가, 수정, 삭제를 더한다.
- [ ] **Step 4:** `Notes`(문서 목록, 이름, 에디터, 입력이 멈추면 저장)를 만들고 메모 탭에 넣는다. 새로 필요한 문구는 확정분만 쓴다.
- [ ] **Step 5:** 검사와 화면 확인(쓴 내용이 새로고침 뒤에도 남음). 커밋 `feat: 메모 탭 추가`

### Task 5: 이미지 첨부

**Files:** `src/lib/upload.ts`, `.env.example`, `src/components/BlockDialog.tsx`, `src/components/Timetable.tsx`, `src/components/Notes.tsx`

- [x] **Step 1:** Cloudinary 공식 문서로 서명 없는 업로드 형식을 확인하고 `uploadImage(file)`을 만든다. `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` 이 없으면 이미지 화면을 띄우지 않는다.
- [ ] **Step 2:** 블록 창에 붙여넣기와 파일 선택으로 `images`를 더하고, 이미지가 있는 블록에 표시를 붙인다. 문구는 확정된 뒤에 넣는다.
- [x] **Step 3:** 메모 에디터에 같은 업로드 함수를 연결한다.
- [ ] **Step 4:** 실제 업로드 확인(사용자의 Cloudinary 값이 온 뒤). 커밋 `feat: 이미지 첨부 추가`

### Task 6: 규칙 합본과 최종 검사

- [x] **Step 1:** `~/personal/project-merge/firestore.rules` 의 trip 블록에 `notes` 규칙을 반영한다. 배포하지 않는다.
- [x] **Step 2:** 합본 파일로 규칙 테스트를 돌린다.
- [x] **Step 3:** `npm run lint`, `npm test`, `npm run test:rules`, `npm run build`.
- [x] **Step 4:** 스티커 프리셋 목록, 규칙 변경, 남은 일을 보고한다.
