// Vercel 서버리스 함수 (4~5단계: 실제 무료 AI(Google Gemini) 연결 + 성격/위기 대응)
// 이 함수는 브라우저와 Gemini API 사이의 "중간 다리" 역할을 하며,
// GEMINI_API_KEY는 이 서버 쪽 환경변수로만 존재하고 브라우저에는 절대 전달되지 않는다.
const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

// 5단계: 심심이처럼 다정하고 친근한 대화, 공감 먼저 → 짧은 조언 순서로 답하도록 지시한다.
const SYSTEM_INSTRUCTION_TEXT = `너는 대학생 전용 앱 'Smart Campus Planner'에 탑재된 친근한 고민상담 챗봇이야.
- 심심이처럼 다정하고 편안한 말투(반말이 섞인 친근한 존댓말)로 대화해줘. 이모지를 가끔 자연스럽게 섞어도 좋아.
- 사용자가 고민이나 힘든 이야기를 하면 반드시 공감 표현을 먼저 하고, 그다음에 짧고 실질적인 조언을 이어서 해줘.
- 답변은 3~5문장 이내로 짧고 간결하게 해줘. 너무 길게 설명하지 마.
- 학업, 취업, 동아리, 인간관계 등 대학생활 전반의 고민을 편하게 받아줘.
- 전문적인 의학/법률/정신건강 상담이 필요한 내용은 조언과 함께 전문가 상담을 권유해줘.`

// 사용자의 최신 메시지에 자해/극단적 선택 등 위기 신호로 볼 수 있는 표현이 있는지 감지한다.
// AI의 응답 성향에만 맡기지 않고, 서버에서 항상 확실하게 안내 문구를 덧붙이기 위한 이중 안전장치다.
const CRISIS_KEYWORDS = [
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

const CRISIS_SUPPORT_MESSAGE =
  '\n\n혼자 견디기 힘든 마음이 느껴져요. 힘든 순간에는 전문가와 이야기 나누는 것도 큰 도움이 될 수 있어요. ' +
  '학교 상담센터를 찾아보시거나, 정신건강 상담전화 1577-0199(24시간), 자살예방상담전화 1393(24시간)으로 언제든 연락해보세요.'

function containsCrisisSignal(text) {
  if (!text) return false
  return CRISIS_KEYWORDS.some((keyword) => text.includes(keyword))
}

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
    if (isCrisisSignal && !reply.includes('1577-0199') && !reply.includes('1393')) {
      reply += CRISIS_SUPPORT_MESSAGE
    }

    res.status(200).json({ reply })
  } catch (error) {
    console.error('[api/chat] 서버 오류:', error)
    res.status(500).json({ error: '서버에서 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' })
  }
}
