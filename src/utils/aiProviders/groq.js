// 8단계(BYOK): 사용자가 등록한 자신의 Groq API 키로 브라우저에서 직접 호출하는 함수.
// Groq는 OpenAI 호환 API 형식을 사용하며, 브라우저에서 직접 호출이 가능하다.
import {
  SYSTEM_INSTRUCTION_TEXT,
  containsCrisisSignal,
  appendCrisisSupportIfNeeded,
} from '../../constants/chatbotPersona'

const GROQ_MODEL = 'llama-3.3-70b-versatile'
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

export async function sendGroqMessageDirect(messages, apiKey) {
  const chatMessages = [
    { role: 'system', content: SYSTEM_INSTRUCTION_TEXT },
    ...messages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    })),
  ]

  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')
  const isCrisisSignal = containsCrisisSignal(latestUserMessage?.text)

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: chatMessages,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    console.error('[groq direct] API 오류:', response.status, errorText)
    const error = new Error('내 API 키로 Groq 응답을 가져오지 못했습니다. 키가 올바른지 확인해주세요.')
    error.status = response.status
    throw error
  }

  const data = await response.json()
  let reply =
    data.choices?.[0]?.message?.content ||
    '죄송해요, 지금은 답변을 만들지 못했어요. 다시 한 번 이야기해 주실래요?'

  reply = appendCrisisSupportIfNeeded(reply, isCrisisSignal)
  return reply
}
