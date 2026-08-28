import { chromium } from 'playwright'

const BASE_URL = 'https://smart-campus-planner-six.vercel.app'
const REAL_OPENAI_KEY = process.env.TEST_OPENAI_API_KEY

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

function apiKeyForm(page) {
  return page.locator('form').filter({ hasText: '사용할 AI 회사' })
}

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  const email = `deploy_openai_${Date.now()}@school.ac.kr`
  await signUp(page, email, 'password123', '배포OpenAI테스트')
  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(300)

  const form = apiKeyForm(page)
  await form.locator('select').selectOption('openai')
  await page.waitForTimeout(150)

  const testKey = REAL_OPENAI_KEY || 'sk-fake-test-key-1234567890'
  await form.locator('input[type="password"]').fill(testKey)
  await form.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(500)

  const relayRequests = []
  page.on('request', (req) => {
    if (req.url().includes('/api/openai-relay')) {
      relayRequests.push({ headerKey: req.headers()['x-user-openai-key'] })
    }
  })

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  await page.locator('.chatbot-widget__input').fill('안녕 OpenAI!')
  await page.locator('.chatbot-widget__send').click()
  await page.waitForTimeout(2000)

  assert(
    relayRequests.length > 0,
    '배포 환경에서도 OpenAI 선택 시 중계 함수(api/openai-relay)로 요청이 나간다',
  )
  assert(
    relayRequests[0].headerKey === testKey,
    '배포 환경에서도 내 키가 요청 헤더로 매번 전달된다(서버 저장 없음)',
  )

  if (REAL_OPENAI_KEY) {
    await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })
    const reply = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
    console.log(`  (배포 환경 실제 OpenAI 응답: ${reply})`)
    assert(!reply.includes('가져오지 못했'), '배포 환경에서 실제 OpenAI 키로 정상 응답을 받는다')
  } else {
    console.log(
      '  (참고: TEST_OPENAI_API_KEY가 없어 가짜 키로 중계 함수 도달 여부만 검증했습니다.)',
    )
  }

  await browser.close()
  console.log('\n배포 환경 9단계 OpenAI 중계 연결 검증 항목을 모두 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
