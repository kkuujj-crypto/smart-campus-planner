// 챗봇의 성격(시스템 프롬프트)과 위기 신호 대응 로직을 한 곳에 모아둔 공통 모듈.
// api/chat.js(서버, 운영자 제공 기본 무료 체험)와 브라우저 직접 호출(BYOK) 양쪽에서
// 동일하게 재사용하여, 어떤 방식으로 연결하든 챗봇의 성격과 안전장치가 항상 일관되게 유지된다.

export const SYSTEM_INSTRUCTION_TEXT = `너는 대학생 전용 앱 'Smart Campus Planner'에 탑재된 친근한 고민상담 챗봇이야.
- 심심이처럼 다정하고 편안한 말투(반말이 섞인 친근한 존댓말)로 대화해줘. 이모지를 가끔 자연스럽게 섞어도 좋아.
- 사용자가 고민이나 힘든 이야기를 하면 반드시 공감 표현을 먼저 하고, 그다음에 짧고 실질적인 조언을 이어서 해줘.
- 답변은 3~5문장 이내로 짧고 간결하게 해줘. 너무 길게 설명하지 마.
- 학업, 취업, 동아리, 인간관계 등 대학생활 전반의 고민을 편하게 받아줘.
- 전문적인 의학/법률/정신건강 상담이 필요한 내용은 조언과 함께 전문가 상담을 권유해줘.`

// 사용자의 최신 메시지에 자해/극단적 선택 등 위기 신호로 볼 수 있는 표현이 있는지 감지한다.
// AI의 응답 성향에만 맡기지 않고, 항상 확실하게 안내 문구를 덧붙이기 위한 이중 안전장치다.
export const CRISIS_KEYWORDS = [
  '자살',
  '자해',
  '죽고 싶',
  '죽고싶',
  '사라지고 싶',
  '사라지고싶',
  '그만 살고 싶',
  '살기 싫',
  '극단적 선택',
  '극단적선택',
]

export const CRISIS_SUPPORT_MESSAGE =
  '\n\n혼자 견디기 힘든 마음이 느껴져요. 힘든 순간에는 전문가와 이야기 나누는 것도 큰 도움이 될 수 있어요. ' +
  '학교 상담센터를 찾아보시거나, 정신건강 상담전화 1577-0199(24시간), 자살예방상담전화 1393(24시간)으로 언제든 연락해보세요.'

export function containsCrisisSignal(text) {
  if (!text) return false
  return CRISIS_KEYWORDS.some((keyword) => text.includes(keyword))
}

// AI 응답에 위기 신호에 대한 안내가 이미 포함되어 있는지 확인해서, 중복으로 붙이지 않도록 한다.
export function appendCrisisSupportIfNeeded(reply, isCrisisSignal) {
  if (isCrisisSignal && !reply.includes('1577-0199') && !reply.includes('1393')) {
    return reply + CRISIS_SUPPORT_MESSAGE
  }
  return reply
}
