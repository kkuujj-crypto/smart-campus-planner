import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { loadData, saveData } from '../utils/storage'

// 7단계(BYOK): 사용자가 직접 등록한 개인 AI API 키를 사용자별로 저장/조회하는 Context.
// 이 키는 서버로 전송되지 않고 브라우저(localStorage)에만 저장되며,
// 로그인한 사용자가 자신의 것만 볼 수 있도록 userId 기준으로 구분한다.
const ApiKeyContext = createContext(null)

const API_KEYS_STORE_KEY = 'user_ai_keys'

export function ApiKeyProvider({ children }) {
  const { currentUser } = useAuth()
  // 형태: { [userId]: { provider: 'gemini', apiKey: '...' } }
  const [allKeys, setAllKeys] = useState(() => loadData(API_KEYS_STORE_KEY, {}))

  useEffect(() => {
    saveData(API_KEYS_STORE_KEY, allKeys)
  }, [allKeys])

  const myKeyInfo = currentUser ? allKeys[currentUser.id] || null : null

  function setMyApiKey(provider, apiKey) {
    if (!currentUser) return
    setAllKeys((prev) => ({
      ...prev,
      [currentUser.id]: { provider, apiKey: apiKey.trim() },
    }))
  }

  function clearMyApiKey() {
    if (!currentUser) return
    setAllKeys((prev) => {
      const next = { ...prev }
      delete next[currentUser.id]
      return next
    })
  }

  const value = {
    myKeyInfo,
    hasOwnKey: Boolean(myKeyInfo?.apiKey),
    setMyApiKey,
    clearMyApiKey,
  }

  return <ApiKeyContext.Provider value={value}>{children}</ApiKeyContext.Provider>
}

export function useApiKey() {
  const ctx = useContext(ApiKeyContext)
  if (!ctx) {
    throw new Error('useApiKey는 ApiKeyProvider 내부에서만 사용할 수 있습니다.')
  }
  return ctx
}
