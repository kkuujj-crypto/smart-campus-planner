// 8단계: BYOK로 지원하는 생성형 AI 공급사 목록과 메타데이터.
// directBrowserCall이 true인 공급사는 브라우저에서 곧바로 호출(CORS 허용)할 수 있고,
// false인 공급사(예: OpenAI)는 9단계에서 만들 별도의 안전한 중계 서버리스 함수가 필요하다.
export const AI_PROVIDERS = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    keyPlaceholder: 'Google AI Studio에서 발급받은 키를 입력하세요',
    keyIssueUrl: 'https://aistudio.google.com/apikey',
    directBrowserCall: true,
  },
  claude: {
    id: 'claude',
    label: 'Anthropic Claude',
    keyPlaceholder: 'Anthropic Console에서 발급받은 키를 입력하세요',
    keyIssueUrl: 'https://console.anthropic.com/settings/keys',
    directBrowserCall: true,
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    keyPlaceholder: 'GroqCloud에서 발급받은 키를 입력하세요',
    keyIssueUrl: 'https://console.groq.com/keys',
    directBrowserCall: true,
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    keyPlaceholder: 'OpenRouter에서 발급받은 키를 입력하세요',
    keyIssueUrl: 'https://openrouter.ai/keys',
    directBrowserCall: true,
  },
  openai: {
    id: 'openai',
    label: 'OpenAI (ChatGPT)',
    keyPlaceholder: 'OpenAI Platform에서 발급받은 키를 입력하세요',
    keyIssueUrl: 'https://platform.openai.com/api-keys',
    // OpenAI는 브라우저에서 곧바로 호출하는 것을 막고 있어(CORS 미허용),
    // 9단계에서 만든 얇은 중계 서버리스 함수(api/openai-relay.js)를 거쳐야 한다.
    // 이 중계 함수는 사용자의 키를 저장하지 않고 그 요청에만 사용한다.
    directBrowserCall: false,
  },
}

export const AI_PROVIDER_LIST = Object.values(AI_PROVIDERS)
