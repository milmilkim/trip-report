# 출장보고서

여행 타임테이블을 끌어서 짜는 개인용 웹앱. 동행과 같이 고치고, 항공편과 메모, 이미지도 같이 둔다.

Vite, React, Astryx, FullCalendar, Firebase(Auth, Firestore), Cloudinary.

## 실행

```bash
npm install
cp .env.example .env   # Firebase 웹 설정과 Cloudinary 값을 채운다
npm run dev
```

로컬 에뮬레이터로 띄우려면 `npm run dev:emu`.

## 검사

```bash
npm run lint
npm test
npm run test:rules
npm run build
```

스티커 그림은 Microsoft Fluent Emoji(MIT)다. `src/assets/stickers/LICENSE` 참고.
