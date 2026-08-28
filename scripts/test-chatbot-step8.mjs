import { chromium } from 'playwright'

const BASE_URL = 'http://localhost:5173'
const REAL_GEMINI_KEY = process.env.TEST_GEMINI_API_KEY
const REAL_GROQ_KEY = process.env.TEST_GROQ_API_KEY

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

function apiKeyForm(page) {
  return page.locator('form').filter({ hasText: '사용할 AI 회사' })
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

  // 1) 내 정보 화면에서 Gemini/Claude/Groq/OpenRouter 중 원하는 회사를 선택할 수 있는가
  const page = await browser.newPage()
  const email = `provider_select_${Date.now()}@school.ac.kr`
  await signUp(page, email, 'password123', '공급사선택테스트')
  await page.goto(`${BASE_URL}/profile`)
  await page.waitForTimeout(200)

  const form = apiKeyForm(page)
  const options = await form.locator('select option').allTextContents()
  assert(
    ['Google Gemini', 'Anthropic Claude', 'Groq', 'OpenRouter'].every((label) =>
      options.some((o) => o.includes(label)),
    ),
    `내 정보 화면에서 4개 AI 회사(Gemini/Claude/Groq/OpenRouter)를 선택할 수 있다 (실제 목록: ${options.join(', ')})`,
  )

  // 회사를 바꿔서 선택하면 입력란의 placeholder/안내 링크가 그 회사에 맞게 바뀌는지 확인
  await form.locator('select').selectOption('claude')
  await page.waitForTimeout(100)
  const claudePlaceholder = await form.locator('input[type="password"]').getAttribute('placeholder')
  assert(
    claudePlaceholder.includes('Anthropic'),
    `Claude를 선택하면 안내 문구가 Claude에 맞게 바뀐다 (실제: ${claudePlaceholder})`,
  )

  await form.locator('select').selectOption('groq')
  await page.waitForTimeout(100)
  const groqPlaceholder = await form.locator('input[type="password"]').getAttribute('placeholder')
  assert(
    groqPlaceholder.includes('GroqCloud'),
    `Groq를 선택하면 안내 문구가 Groq에 맞게 바뀐다 (실제: ${groqPlaceholder})`,
  )

  // 3) 회사를 바꿔서 선택해도 챗봇 대화창의 사용 방법과 화면이 동일하게 보이는가
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)
  const chatPanelVisibleAfterSwitch = await page.locator('.chatbot-widget__panel').count()
  assert(
    chatPanelVisibleAfterSwitch === 1,
    '공급사를 여러 번 바꿔도 챗봇 대화창은 동일한 방식(같은 버튼/입력창 구조)으로 열린다',
  )
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)

  // 2) 각 회사의 키를 등록하면 그 회사의 AI가 실제로 응답하는가 (실제 키가 있는 것만 검증)
  if (REAL_GEMINI_KEY) {
    const pageG = await browser.newPage()
    const emailG = `provider_gemini_${Date.now()}@school.ac.kr`
    await signUp(pageG, emailG, 'password123', 'Gemini테스트')
    await pageG.goto(`${BASE_URL}/profile`)
    await pageG.waitForTimeout(200)
    const formG = apiKeyForm(pageG)
    await formG.locator('select').selectOption('gemini')
    await formG.locator('input[type="password"]').fill(REAL_GEMINI_KEY)
    await formG.getByRole('button', { name: '저장' }).click()
    await pageG.waitForTimeout(300)

    const geminiReply = await sendAndWaitReply(pageG, '1+1은 얼마야? 숫자로만 대답해줘')
    console.log(`  (Gemini 응답: ${geminiReply})`)
    assert(geminiReply.includes('2'), 'Gemini 키를 등록하면 Gemini가 실제로 응답한다')
  } else {
    console.log('  (참고: TEST_GEMINI_API_KEY가 없어 Gemini 실응답 검증을 건너뜁니다.)')
  }

  if (REAL_GROQ_KEY) {
    const pageR = await browser.newPage()
    const emailR = `provider_groq_${Date.now()}@school.ac.kr`
    await signUp(pageR, emailR, 'password123', 'Groq테스트')
    await pageR.goto(`${BASE_URL}/profile`)
    await pageR.waitForTimeout(200)
    const formR = apiKeyForm(pageR)
    await formR.locator('select').selectOption('groq')
    await formR.locator('input[type="password"]').fill(REAL_GROQ_KEY)
    await formR.getByRole('button', { name: '저장' }).click()
    await pageR.waitForTimeout(300)

    const groqRequests = []
    pageR.on('request', (req) => {
      if (req.url().includes('api.groq.com')) groqRequests.push(req.url())
    })

    const groqReply = await sendAndWaitReply(pageR, '1+1은 얼마야? 숫자로만 대답해줘')
    console.log(`  (Groq 응답: ${groqReply})`)
    assert(groqReply.includes('2'), 'Groq 키를 등록하면 Groq가 실제로 응답한다')
    assert(groqRequests.length > 0, 'Groq 선택 시 브라우저가 Groq API로 직접 요청을 보낸다')
  } else {
    console.log('  (참고: TEST_GROQ_API_KEY가 없어 Groq 실응답 검증을 건너뜁니다.)')
  }

  await browser.close()
  console.log('\n모든 8단계(여러 AI 회사 선택 기능) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
