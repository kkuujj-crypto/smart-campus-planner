// 8단계: 공급사 ID에 맞는 브라우저 직접 호출 함수를 찾아 실행하는 어댑터 라우터.
// 새로운 공급사를 추가할 때는 이 매핑에 한 줄만 추가하면 된다.
import { sendGeminiMessageDirect } from './gemini'
import { sendClaudeMessageDirect } from './claude'
import { sendGroqMessageDirect } from './groq'
import { sendOpenRouterMessageDirect } from './openrouter'

const DIRECT_CALL_HANDLERS = {
  gemini: sendGeminiMessageDirect,
  claude: sendClaudeMessageDirect,
  groq: sendGroqMessageDirect,
  openrouter: sendOpenRouterMessageDirect,
}

export async function sendMessageWithProvider(provider, messages, apiKey) {
  const handler = DIRECT_CALL_HANDLERS[provider]
  if (!handler) {
    throw new Error(`지원하지 않는 AI 공급사입니다: ${provider}`)
  }
  return handler(messages, apiKey)
}
