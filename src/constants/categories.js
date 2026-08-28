// 4대 카테고리(학과/동아리/취업/개인) 공통 정의
// PRD.md, TASKS.md에서 정의한 카테고리 구분 색상 규칙
export const CATEGORIES = {
  academic: {
    key: 'academic',
    label: '학과',
    color: '#3b82f6', // 파란색
  },
  club: {
    key: 'club',
    label: '동아리',
    color: '#22c55e', // 초록색
  },
  job: {
    key: 'job',
    label: '취업',
    color: '#f97316', // 주황색
  },
  personal: {
    key: 'personal',
    label: '개인',
    color: '#a855f7', // 보라색
  },
}

export const CATEGORY_LIST = Object.values(CATEGORIES)
