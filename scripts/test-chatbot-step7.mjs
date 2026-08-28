import { chromium } from 'playwright'

const BASE_URL = 'http://localhost:5173'
const REAL_GEMINI_KEY = process.env.TEST_GEMINI_API_KEY

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function signUp(page, email, password, name) {
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill(name)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)
}

async function sendAndWaitReply(page, text) {
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)
  const beforeCount = await page.locator('.chatbot-widget__bubble--bot').count()
  await page.locator('.chatbot-widget__input').fill(text)
  await page.locator('.chatbot-widget__send').click()
  await page.waitForFunction(
    (prevCount) =>
      document.querySelectorAll('.chatbot-widget__bubble--bot').length > prevCount,
    beforeCount,
    { timeout: 20000 },
  )
  const reply = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)
  return reply
}

async function run() {
  const browser = await chromium.launch()

  // 1) 내 정보 화면에서 API 키를 등록하고 저장할 수 있는가
  const pageA = await browser.newPage()
  const emailA = `byok_a_${Date.now()}@school.ac.kr`
  await signUp(pageA, emailA, 'password123', 'BYOK사용자A')

  await pageA.goto(`${BASE_URL}/profile`)
  await pageA.waitForTimeout(200)
  const fakeKey = 'TEST_FAKE_KEY_1234567890'
  const apiKeyFormA = pageA.locator('form').filter({ hasText: 'Gemini API' })
  await apiKeyFormA.getByPlaceholder('Google AI Studio에서 발급받은 키를 입력하세요').fill(fakeKey)
  await apiKeyFormA.getByRole('button', { name: '저장' }).click()
  await pageA.waitForTimeout(300)

  const savedText = await apiKeyFormA.locator('.auth-form__success').textContent()
  assert(savedText.includes('저장'), '내 정보 화면에서 API 키를 등록하고 저장할 수 있다')

  // 새로고침해도 등록한 키 상태가 유지되는지 확인
  await pageA.reload()
  await pageA.waitForTimeout(300)
  const statusText = await pageA.locator('.api-key-status').textContent()
  assert(statusText.includes('Gemini'), '등록한 키 정보가 새로고침 후에도 유지된다')

  // 2) 키를 등록하지 않은 사용자는 여전히 기본 무료 체험이 동작하는가
  const pageB = await browser.newPage()
  const emailB = `byok_b_${Date.now()}@school.ac.kr`
  await signUp(pageB, emailB, 'password123', 'BYOK미등록사용자B')

  const freeReply = await sendAndWaitReply(pageB, '안녕! 나는 API 키를 등록 안 했어.')
  console.log(`  (무료 체험 사용자 응답: ${freeReply})`)
  assert(
    Boolean(freeReply && freeReply.trim().length > 0) && !freeReply.includes('가져오지 못했'),
    '키를 등록하지 않은 사용자는 여전히 기본 무료 체험(서버리스 함수 경유)이 정상 동작한다',
  )

  // 3) 등록한 키가 다른 사용자에게 보이지 않고 내 브라우저에만 저장되는가
  await pageB.goto(`${BASE_URL}/profile`)
  await pageB.waitForTimeout(200)
  const keyInputValueForB = await pageB
    .getByPlaceholder('Google AI Studio에서 발급받은 키를 입력하세요')
    .inputValue()
  assert(
    keyInputValueForB === '',
    '사용자A가 등록한 키가 사용자B의 화면에는 보이지 않는다(계정별로 분리 저장됨)',
  )

  // 4) 키를 등록한 뒤에는 챗봇이 정상적으로 응답하는가 (실제 Gemini 키가 있을 때만 검증)
  if (REAL_GEMINI_KEY) {
    const pageC = await browser.newPage()
    const emailC = `byok_c_${Date.now()}@school.ac.kr`
    await signUp(pageC, emailC, 'password123', 'BYOK실키사용자C')

    await pageC.goto(`${BASE_URL}/profile`)
    await pageC.waitForTimeout(200)
    const apiKeyFormC = pageC.locator('form').filter({ hasText: 'Gemini API' })
    await apiKeyFormC.getByPlaceholder('Google AI Studio에서 발급받은 키를 입력하세요').fill(REAL_GEMINI_KEY)
    await apiKeyFormC.getByRole('button', { name: '저장' }).click()
    await pageC.waitForTimeout(300)

    // 요청이 실제로 브라우저에서 곧바로 Gemini로 나가는지(서버리스 함수를 거치지 않는지) 확인
    const apiChatRequests = []
    const geminiDirectRequests = []
    pageC.on('request', (req) => {
      if (req.url().includes('/api/chat')) apiChatRequests.push(req.url())
      if (req.url().includes('generativelanguage.googleapis.com')) {
        geminiDirectRequests.push(req.url())
      }
    })

    const ownKeyReply = await sendAndWaitReply(pageC, '1+1은 얼마야? 숫자로만 대답해줘')
    console.log(`  (내 키로 직접 호출한 응답: ${ownKeyReply})`)
    assert(ownKeyReply.includes('2'), '내 API 키로 등록한 뒤 챗봇이 실제로 정상 응답한다')
    assert(
      geminiDirectRequests.length > 0,
      '브라우저에서 Gemini API로 직접 요청이 나간다(서버리스 함수 미경유)',
    )
    assert(
      apiChatRequests.length === 0,
      '내 키를 등록한 경우 운영자의 서버리스 함수(/api/chat)는 호출되지 않는다',
    )
  } else {
    console.log(
      '  (참고: TEST_GEMINI_API_KEY 환경변수가 없어 실제 키로 응답을 받는 항목은 건너뜁니다.)',
    )
  }

  await browser.close()
  console.log('\n모든 7단계(개인 API 키 등록 기능, BYOK) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
