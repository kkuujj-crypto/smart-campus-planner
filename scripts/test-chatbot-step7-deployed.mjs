import { chromium } from 'playwright'

const BASE_URL = 'https://smart-campus-planner-six.vercel.app'
const REAL_GEMINI_KEY = process.env.TEST_GEMINI_API_KEY

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function signUp(page, email, password, name) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' })
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill(name)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(600)
}

async function run() {
  if (!REAL_GEMINI_KEY) {
    console.log('TEST_GEMINI_API_KEY 환경변수가 없어 배포 환경 BYOK 검증을 건너뜁니다.')
    return
  }

  const browser = await chromium.launch()
  const page = await browser.newPage()

  const email = `deploy_byok_${Date.now()}@school.ac.kr`
  await signUp(page, email, 'password123', '배포BYOK테스트')

  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(300)
  const apiKeyForm = page.locator('form').filter({ hasText: 'Gemini API' })
  await apiKeyForm.getByPlaceholder('Google AI Studio에서 발급받은 키를 입력하세요').fill(REAL_GEMINI_KEY)
  await apiKeyForm.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(500)

  const apiChatRequests = []
  const geminiDirectRequests = []
  page.on('request', (req) => {
    if (req.url().includes('/api/chat')) apiChatRequests.push(req.url())
    if (req.url().includes('generativelanguage.googleapis.com')) {
      geminiDirectRequests.push(req.url())
    }
  })

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  await page.locator('.chatbot-widget__input').fill('1+1은 얼마야? 숫자로만 대답해줘')
  await page.locator('.chatbot-widget__send').click()
  await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })

  const reply = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  console.log(`  (배포 환경에서 내 키로 직접 호출한 응답: ${reply})`)
  assert(reply.includes('2'), '배포 환경에서도 내 API 키로 등록한 뒤 챗봇이 정상 응답한다')
  assert(
    geminiDirectRequests.length > 0,
    '배포 환경에서도 브라우저가 Gemini API로 직접 요청을 보낸다(서버리스 함수 미경유)',
  )
  assert(
    apiChatRequests.length === 0,
    '배포 환경에서 내 키를 등록한 경우 운영자의 서버리스 함수(/api/chat)는 호출되지 않는다',
  )

  await browser.close()
  console.log('\n배포 환경 BYOK 검증 항목을 모두 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
