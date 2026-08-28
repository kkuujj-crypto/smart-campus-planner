// Vercel 서버리스 함수 (9단계: OpenAI 등 브라우저 직접 호출이 막힌 회사를 위한 안전한 중계)
// OpenAI API는 브라우저에서 곧바로 호출하는 것을 CORS 정책으로 막고 있다.
// 이 함수는 "사용자 본인의" OpenAI 키를 요청 헤더로 그대로 전달받아 OpenAI 서버로 중계만 해줄 뿐,
// 운영자의 키를 쓰지 않고, 전달받은 키를 저장하거나 로그로 남기지도 않는다(요청-응답이 끝나면 사라짐).
const OPENAI_MODEL = 'gpt-4o-mini'
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  // 사용자가 브라우저에서 자신의 키를 이 헤더에 담아 보낸다. 이 서버는 이 값을
  // 그 요청을 처리하는 동안만 사용하고, 어디에도 저장하거나 기록하지 않는다.
  const userApiKey = req.headers['x-user-openai-key']
  if (!userApiKey) {
    res.status(400).json({ error: '개인 OpenAI API 키가 전달되지 않았습니다.' })
    return
  }

  const { messages, systemInstruction } = req.body || {}
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages가 비어 있습니다.' })
    return
  }

  const chatMessages = [
    ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
    ...messages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    })),
  ]

  try {
    const openaiResponse = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userApiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: chatMessages,
      }),
    })

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text()
      console.error('[api/openai-relay] OpenAI API 오류:', openaiResponse.status, errorText)
      res.status(openaiResponse.status).json({
        error: '개인 OpenAI 키로 응답을 가져오지 못했습니다. 키가 올바른지 확인해주세요.',
      })
      return
    }

    const data = await openaiResponse.json()
    const reply =
      data.choices?.[0]?.message?.content ||
      '죄송해요, 지금은 답변을 만들지 못했어요. 다시 한 번 이야기해 주실래요?'

    res.status(200).json({ reply })
  } catch (error) {
    console.error('[api/openai-relay] 서버 오류:', error)
    res.status(500).json({ error: '서버에서 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' })
  }
}
