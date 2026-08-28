// 8단계(BYOK): 사용자가 등록한 자신의 Anthropic Claude API 키로 브라우저에서 직접 호출하는 함수.
// Claude는 기본적으로 브라우저 직접 호출을 막아두지만, 'anthropic-dangerous-direct-browser-access'
// 헤더를 추가하면 허용된다. BYOK 상황(본인 키를 본인이 사용하는 경우)에는 이 위험이 문제되지 않는다.
import {
  SYSTEM_INSTRUCTION_TEXT,
  containsCrisisSignal,
  appendCrisisSupportIfNeeded,
} from '../../constants/chatbotPersona'

const CLAUDE_MODEL = 'claude-haiku-4-5'
const CLAUDE_URL = 'https://api.anthropic.com/v1/messages'

export async function sendClaudeMessageDirect(messages, apiKey) {
  const claudeMessages = messages.map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.text,
  }))

  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')
  const isCrisisSignal = containsCrisisSignal(latestUserMessage?.text)

  const response = await fetch(CLAUDE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 512,
      system: SYSTEM_INSTRUCTION_TEXT,
      messages: claudeMessages,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    console.error('[claude direct] API 오류:', response.status, errorText)
    const error = new Error('내 API 키로 Claude 응답을 가져오지 못했습니다. 키가 올바른지 확인해주세요.')
    error.status = response.status
    throw error
  }

  const data = await response.json()
  let reply =
    data.content?.[0]?.text ||
    '죄송해요, 지금은 답변을 만들지 못했어요. 다시 한 번 이야기해 주실래요?'

  reply = appendCrisisSupportIfNeeded(reply, isCrisisSignal)
  return reply
}
