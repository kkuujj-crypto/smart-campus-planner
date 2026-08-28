// 챗봇 메시지를 서버리스 함수(api/chat.js)로 보내는 유틸리티.
// 브라우저는 이 함수를 통해서만 AI와 통신하며, AI API 키는 서버 쪽(api/chat.js)에서만 다룬다.
export async function sendChatMessage(messages) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  })

  if (!response.ok) {
    throw new Error('챗봇 서버 응답에 실패했습니다.')
  }

  const data = await response.json()
  return data.reply
}
