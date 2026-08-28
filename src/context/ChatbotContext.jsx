import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { useApiKey } from './ApiKeyContext'
import { loadData, saveData } from '../utils/storage'
import { sendChatMessage } from '../utils/chatbotApi'
import { sendMessageWithProvider } from '../utils/aiProviders'
import { AI_PROVIDERS } from '../constants/aiProviders'

// AI 챗봇(고민상담) 대화 내용을 사용자별로 저장/조회하는 Context
// 공통 항목 형태: { id, userId, role('user'|'assistant'), text, createdAt }
const ChatbotContext = createContext(null)

const MESSAGES_KEY = 'chatbot_messages'

export function ChatbotProvider({ children }) {
  const { currentUser } = useAuth()
  const { myKeyInfo, hasOwnKey } = useApiKey()
  const [messages, setMessages] = useState(() => loadData(MESSAGES_KEY, []))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    saveData(MESSAGES_KEY, messages)
  }, [messages])

  // 현재 로그인한 사용자의 대화만 필터링(다른 사용자와 섞이지 않도록)
  const myMessages = currentUser
    ? messages.filter((m) => m.userId === currentUser.id)
    : []

  function addMessage(role, text) {
    if (!currentUser) return
    const newMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      userId: currentUser.id,
      role,
      text,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, newMessage])
    return newMessage
  }

  // 4단계: 서버리스 함수(api/chat.js)를 거쳐서 실제 Gemini AI의 응답을 받아온다.
  // 7단계(BYOK): 사용자가 자신의 API 키를 등록했다면, 서버를 거치지 않고
  // 브라우저에서 곧바로 해당 AI 회사로 요청을 보내 운영자의 무료 한도와 무관하게 이용한다.
  // 최근 대화 몇 개를 함께 보내서 AI가 이전 맥락을 참고할 수 있도록 한다.
  const RECENT_HISTORY_LIMIT = 12

  async function sendMessage(text) {
    if (!currentUser || !text.trim()) return
    const userMessage = addMessage('user', text.trim())

    setLoading(true)
    try {
      const history = [...myMessages, userMessage]
        .slice(-RECENT_HISTORY_LIMIT)
        .map((m) => ({ role: m.role, text: m.text }))

      // 사용자가 자신의 키를 등록했고, 그 공급사가 브라우저 직접 호출을 지원하면
      // 서버를 거치지 않고 곧바로 해당 AI 회사로 요청을 보낸다.
      const provider = myKeyInfo ? AI_PROVIDERS[myKeyInfo.provider] : null
      const reply =
        hasOwnKey && provider?.directBrowserCall
          ? await sendMessageWithProvider(myKeyInfo.provider, history, myKeyInfo.apiKey)
          : await sendChatMessage(history)

      addMessage('assistant', reply)
    } catch (error) {
      addMessage(
        'assistant',
        hasOwnKey
          ? '등록하신 API 키로 응답을 가져오지 못했어요. 키가 올바른지 확인해주세요.'
          : '지금은 답변을 가져올 수 없어요. 잠시 후 다시 시도해주세요.',
      )
    } finally {
      setLoading(false)
    }
  }

  const value = {
    messages: myMessages,
    sendMessage,
    loading,
    usingOwnKey: hasOwnKey,
  }

  return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>
}

export function useChatbot() {
  const ctx = useContext(ChatbotContext)
  if (!ctx) {
    throw new Error('useChatbot은 ChatbotProvider 내부에서만 사용할 수 있습니다.')
  }
  return ctx
}
