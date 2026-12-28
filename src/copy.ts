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
    copyLink: '링크 복사',
    linkCopied: '링크를 복사했습니다',
    notFound: '여정을 찾을 수 없습니다',
  },
  fields: { title: '이름', period: '기간', hours: '표시 시간', members: '동행' },
  block: { text: '내용', memo: '메모', save: '저장', remove: '삭제', cancel: '취소', noColor: '색 없음' },
} as const
