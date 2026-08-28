// 8~9단계: 공급사 ID에 맞는 호출 함수를 찾아 실행하는 어댑터 라우터.
// 새로운 공급사를 추가할 때는 이 매핑에 한 줄만 추가하면 된다.
// gemini/claude/groq/openrouter는 브라우저에서 직접 호출하고,
// openai는 예외적으로 서버리스 중계 함수(api/openai-relay.js)를 거친다.
import { sendGeminiMessageDirect } from './gemini'
import { sendClaudeMessageDirect } from './claude'
import { sendGroqMessageDirect } from './groq'
import { sendOpenRouterMessageDirect } from './openrouter'
import { sendOpenAiMessageViaRelay } from './openai'

const PROVIDER_HANDLERS = {
  gemini: sendGeminiMessageDirect,
  claude: sendClaudeMessageDirect,
  groq: sendGroqMessageDirect,
  openrouter: sendOpenRouterMessageDirect,
  openai: sendOpenAiMessageViaRelay,
}

export async function sendMessageWithProvider(provider, messages, apiKey) {
  const handler = PROVIDER_HANDLERS[provider]
  if (!handler) {
    throw new Error(`지원하지 않는 AI 공급사입니다: ${provider}`)
  }
  return handler(messages, apiKey)
}
