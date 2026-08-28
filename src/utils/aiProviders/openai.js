// 9단계(BYOK 예외 회사): OpenAI는 브라우저에서 곧바로 호출하는 것이 CORS 정책상 막혀 있다.
// 그래서 사용자의 키를 저장하지 않고 그대로 전달만 해주는 서버리스 중계 함수(api/openai-relay.js)를
// 거쳐서 호출한다. 이 함수는 사용자 본인의 키를 요청 헤더에 담아 그 순간의 요청에만 사용하며,
// 운영자의 서버에는 어떤 형태로도 저장되지 않는다.
import {
  SYSTEM_INSTRUCTION_TEXT,
  containsCrisisSignal,
  appendCrisisSupportIfNeeded,
} from '../../constants/chatbotPersona'

export async function sendOpenAiMessageViaRelay(messages, apiKey) {
  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')
  const isCrisisSignal = containsCrisisSignal(latestUserMessage?.text)

  const response = await fetch('/api/openai-relay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-openai-key': apiKey,
    },
    body: JSON.stringify({ messages, systemInstruction: SYSTEM_INSTRUCTION_TEXT }),
  })

  if (!response.ok) {
    const error = new Error('내 API 키로 OpenAI 응답을 가져오지 못했습니다. 키가 올바른지 확인해주세요.')
    error.status = response.status
    throw error
  }

  const data = await response.json()
  let reply = data.reply
  reply = appendCrisisSupportIfNeeded(reply, isCrisisSignal)
  return reply
}
