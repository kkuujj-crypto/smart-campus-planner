// 7단계(BYOK): 사용자가 등록한 자신의 Gemini API 키로 브라우저에서 직접 호출하는 함수.
// Google Gemini는 브라우저에서 직접 호출(CORS)을 허용하므로 별도 중계 서버가 필요 없다.
import {
  SYSTEM_INSTRUCTION_TEXT,
  containsCrisisSignal,
  appendCrisisSupportIfNeeded,
} from '../../constants/chatbotPersona'

const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export async function sendGeminiMessageDirect(messages, apiKey) {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }))

  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')
  const isCrisisSignal = containsCrisisSignal(latestUserMessage?.text)

  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION_TEXT }] },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    console.error('[gemini direct] API 오류:', response.status, errorText)
    const error = new Error('내 API 키로 Gemini 응답을 가져오지 못했습니다. 키가 올바른지 확인해주세요.')
    error.status = response.status
    throw error
  }

  const data = await response.json()
  let reply =
    data.candidates?.[0]?.content?.parts?.[0]?.text ||
    '죄송해요, 지금은 답변을 만들지 못했어요. 다시 한 번 이야기해 주실래요?'

  reply = appendCrisisSupportIfNeeded(reply, isCrisisSignal)
  return reply
}
