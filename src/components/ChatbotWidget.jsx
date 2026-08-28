import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useChatbot } from '../context/ChatbotContext'
import './ChatbotWidget.css'

// AI 챗봇(고민상담) 위젯. 2단계부터는 ChatbotContext를 통해 사용자별로
// 대화 내용을 저장하고 불러온다. 3단계부터는 서버리스 함수(api/chat.js)를 거쳐서
// 응답을 받아오지만, 아직 그 함수 안에서 실제 AI를 호출하지 않아 정해진 문구가 돌아온다.
function ChatbotWidget() {
  const { isAuthenticated } = useAuth()
  const { messages, sendMessage, loading } = useChatbot()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')

  if (!isAuthenticated) {
    return null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    setInput('')
    await sendMessage(text)
  }

  return (
    <div className="chatbot-widget">
      <button
        type="button"
        className="chatbot-widget__toggle"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="고민상담 챗봇 열기"
      >
        💬
      </button>

      {open && (
        <div className="chatbot-widget__panel">
          <div className="chatbot-widget__header">고민상담 챗봇</div>
          <div className="chatbot-widget__messages">
            {messages.length === 0 && (
              <p className="chatbot-widget__empty">
                무엇이든 편하게 이야기해보세요 :)
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.role === 'user'
                    ? 'chatbot-widget__bubble chatbot-widget__bubble--user'
                    : 'chatbot-widget__bubble chatbot-widget__bubble--bot'
                }
              >
                {m.text}
              </div>
            ))}
          </div>
          <form className="chatbot-widget__form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="메시지를 입력하세요"
              className="chatbot-widget__input"
            />
            <button type="submit" className="chatbot-widget__send" disabled={loading}>
              {loading ? '전송 중' : '전송'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default ChatbotWidget
