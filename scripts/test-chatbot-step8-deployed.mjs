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

function apiKeyForm(page) {
  return page.locator('form').filter({ hasText: '사용할 AI 회사' })
}

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  const email = `deploy_provider_${Date.now()}@school.ac.kr`
  await signUp(page, email, 'password123', '배포공급사테스트')
  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(300)

  const form = apiKeyForm(page)
  const options = await form.locator('select option').allTextContents()
  assert(
    ['Google Gemini', 'Anthropic Claude', 'Groq', 'OpenRouter'].every((label) =>
      options.some((o) => o.includes(label)),
    ),
    `배포 환경에서도 4개 AI 회사를 선택할 수 있다 (실제: ${options.join(', ')})`,
  )

  if (REAL_GEMINI_KEY) {
    await form.locator('select').selectOption('gemini')
    await form.locator('input[type="password"]').fill(REAL_GEMINI_KEY)
    await form.getByRole('button', { name: '저장' }).click()
    await page.waitForTimeout(500)

    await page.locator('.chatbot-widget__toggle').click()
    await page.waitForTimeout(200)
    await page.locator('.chatbot-widget__input').fill('1+1은 얼마야? 숫자로만 대답해줘')
    await page.locator('.chatbot-widget__send').click()
    await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })
    const reply = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
    console.log(`  (배포 환경 Gemini 공급사 선택 후 응답: ${reply})`)
    assert(reply.includes('2'), '배포 환경에서도 공급사 선택 후 실제 응답을 받는다')
  }

  await browser.close()
  console.log('\n배포 환경 8단계 공급사 선택 검증 항목을 모두 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
