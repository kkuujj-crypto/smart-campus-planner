// 챗봇 메시지를 서버리스 함수(api/chat.js)로 보내는 유틸리티.
// 브라우저는 이 함수를 통해서만 AI와 통신하며, AI API 키는 서버 쪽(api/chat.js)에서만 다룬다.
// 10단계: 하루 사용량 한도 초과(429) 등 오류 상황을 구분해서 사용자에게 더 명확한 안내를 줄 수 있도록
// 오류 메시지에 상태 코드 정보를 함께 담는다.
export async function sendChatMessage(messages) {
  let response
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    })
  } catch (networkError) {
    const error = new Error('챗봇 서버에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.')
    error.code = 'NETWORK_ERROR'
    throw error
  }

  if (!response.ok) {
    const error = new Error('챗봇 서버 응답에 실패했습니다.')
    error.status = response.status
    error.code = response.status === 429 ? 'RATE_LIMITED' : 'SERVER_ERROR'
    throw error
  }

  const data = await response.json()
  return data.reply
}
