// Vercel 서버리스 함수 (4~5단계: 실제 무료 AI(Google Gemini) 연결 + 성격/위기 대응)
// 이 함수는 브라우저와 Gemini API 사이의 "중간 다리" 역할을 하며,
// GEMINI_API_KEY는 이 서버 쪽 환경변수로만 존재하고 브라우저에는 절대 전달되지 않는다.
// 챗봇의 성격/위기 대응 로직은 src/constants/chatbotPersona.js를 공유해서,
// 7단계(BYOK, 브라우저 직접 호출)에서도 동일한 성격과 안전장치가 유지되도록 한다.
import {
  SYSTEM_INSTRUCTION_TEXT,
  containsCrisisSignal,
  appendCrisisSupportIfNeeded,
} from '../src/constants/chatbotPersona.js'

const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY 환경변수가 설정되어 있지 않습니다.' })
    return
  }

  const { messages } = req.body || {}
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages가 비어 있습니다.' })
    return
  }

  // 프론트엔드의 { role: 'user' | 'assistant', text } 형태를
  // Gemini API가 요구하는 { role: 'user' | 'model', parts: [{ text }] } 형태로 변환한다.
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }))

  // 위기 신호 감지는 사용자가 가장 최근에 보낸 메시지를 기준으로 판단한다.
  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')
  const isCrisisSignal = containsCrisisSignal(latestUserMessage?.text)

  try {
    const geminiResponse = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION_TEXT }] },
      }),
    })

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text()
      console.error('[api/chat] Gemini API 오류:', geminiResponse.status, errorText)
      res.status(geminiResponse.status).json({
        error: 'AI 응답을 가져오지 못했습니다. 잠시 후 다시 시도해주세요.',
      })
      return
    }

    const data = await geminiResponse.json()
    let reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      '죄송해요, 지금은 답변을 만들지 못했어요. 다시 한 번 이야기해 주실래요?'

    // AI가 스스로 상담기관을 안내하지 않았을 경우를 대비해,
    // 위기 신호가 감지되면 서버에서 항상 안내 문구를 덧붙인다(이중 안전장치).
    reply = appendCrisisSupportIfNeeded(reply, isCrisisSignal)

    res.status(200).json({ reply })
  } catch (error) {
    console.error('[api/chat] 서버 오류:', error)
    res.status(500).json({ error: '서버에서 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' })
  }
}
