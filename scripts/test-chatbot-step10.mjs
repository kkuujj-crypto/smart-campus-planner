import { chromium } from 'playwright'

const BASE_URL = 'http://localhost:5173'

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

async function run() {
  const browser = await chromium.launch()

  // ── 1) 오류 상황 대응: 서버가 429(사용량 한도 초과)를 반환할 때 안내 문구가 나오는가 ──
  const page1 = await browser.newPage()
  await page1.route('**/api/chat', (route) =>
    route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate limited"}' }),
  )
  const email1 = `error_case_${Date.now()}@school.ac.kr`
  await signUp(page1, email1, 'password123', '오류상황테스트')
  await page1.locator('.chatbot-widget__toggle').click()
  await page1.waitForTimeout(150)
  await page1.locator('.chatbot-widget__input').fill('테스트 메시지')
  await page1.locator('.chatbot-widget__send').click()
  await page1.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 10000 })
  const errorReply = await page1.locator('.chatbot-widget__bubble--bot').last().textContent()
  console.log(`  (429 오류 상황 안내 문구: ${errorReply})`)
  assert(
    errorReply.includes('한도') || errorReply.includes('많아'),
    '하루 사용량 한도 초과(429) 시 그 상황에 맞는 안내 문구가 나온다',
  )

  // 네트워크 자체가 끊긴 경우도 확인
  const page1b = await browser.newPage()
  await page1b.route('**/api/chat', (route) => route.abort('failed'))
  const email1b = `error_case_net_${Date.now()}@school.ac.kr`
  await signUp(page1b, email1b, 'password123', '네트워크오류테스트')
  await page1b.locator('.chatbot-widget__toggle').click()
  await page1b.waitForTimeout(150)
  await page1b.locator('.chatbot-widget__input').fill('테스트 메시지')
  await page1b.locator('.chatbot-widget__send').click()
  await page1b.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 10000 })
  const netErrorReply = await page1b.locator('.chatbot-widget__bubble--bot').last().textContent()
  console.log(`  (네트워크 오류 안내 문구: ${netErrorReply})`)
  assert(
    Boolean(netErrorReply && netErrorReply.trim().length > 0),
    '네트워크 연결이 끊겼을 때도 오류 문구가 자연스럽게 나온다(빈 화면이 아님)',
  )

  // ── 2) 모바일 대응: 작은 화면에서 챗봇 버튼/대화창/프로필 폼이 잘리거나 겹치지 않는가 ──
  const mobilePage = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const emailM = `mobile_check_${Date.now()}@school.ac.kr`
  await signUp(mobilePage, emailM, 'password123', '모바일테스트')

  const viewportWidth = 360
  const toggleBox = await mobilePage.locator('.chatbot-widget__toggle').boundingBox()
  assert(
    toggleBox && toggleBox.x >= 0 && toggleBox.x + toggleBox.width <= viewportWidth,
    `360px 화면에서 챗봇 버튼이 화면 밖으로 잘려나가지 않는다 (x: ${toggleBox?.x}, width: ${toggleBox?.width})`,
  )

  await mobilePage.locator('.chatbot-widget__toggle').click()
  await mobilePage.waitForTimeout(200)
  const panelBox = await mobilePage.locator('.chatbot-widget__panel').boundingBox()
  assert(
    panelBox && panelBox.x >= 0 && panelBox.x + panelBox.width <= viewportWidth,
    `360px 화면에서 챗봇 대화창이 화면 밖으로 잘려나가지 않는다 (x: ${panelBox?.x}, width: ${panelBox?.width})`,
  )
  await mobilePage.locator('.chatbot-widget__toggle').click()
  await mobilePage.waitForTimeout(150)

  await mobilePage.goto(`${BASE_URL}/profile`)
  await mobilePage.waitForTimeout(300)
  const hasHorizontalScroll = await mobilePage.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  )
  assert(!hasHorizontalScroll, '모바일 화면(360px)에서 내 정보 화면이 가로 스크롤 없이 잘 보인다')

  // ── 3) 보안 최종 점검: 입력값에 스크립트 코드를 넣어도 실행되지 않고 안전하게 표시되는가 ──
  const xssPayload = '<img src=x onerror="window.__xssFired = true">'
  await mobilePage.locator('.chatbot-widget__toggle').click()
  await mobilePage.waitForTimeout(150)
  await mobilePage.locator('.chatbot-widget__input').fill(xssPayload)
  await mobilePage.locator('.chatbot-widget__send').click()
  await mobilePage.waitForTimeout(500)

  const xssFired = await mobilePage.evaluate(() => window.__xssFired === true)
  assert(!xssFired, '챗봇 입력창에 스크립트/HTML 태그를 입력해도 실제로 실행되지 않는다')

  const userBubbleText = await mobilePage.locator('.chatbot-widget__bubble--user').last().textContent()
  assert(
    userBubbleText.includes('<img'),
    '입력한 태그가 실행되지 않고 있는 그대로 글자로만 표시된다',
  )

  // API 키 입력란에도 스크립트를 넣어도 안전하게 표시되는지 확인
  await mobilePage.goto(`${BASE_URL}/profile`)
  await mobilePage.waitForTimeout(200)
  const apiKeyForm = mobilePage.locator('form').filter({ hasText: '사용할 AI 회사' })
  await apiKeyForm.locator('input[type="password"]').fill(xssPayload)
  await apiKeyForm.getByRole('button', { name: '저장' }).click()
  await mobilePage.waitForTimeout(300)
  const xssFiredOnProfile = await mobilePage.evaluate(() => window.__xssFired === true)
  assert(!xssFiredOnProfile, 'API 키 입력란에 스크립트를 넣어도 실행되지 않는다')

  // API 키 오남용 방지 안내(도메인 제한/사용량 한도) 문구가 화면에 남아있는지 확인
  const hintText = await apiKeyForm.locator('.api-key-hint').textContent()
  assert(
    hintText.includes('도메인') && hintText.includes('사용량'),
    'API 키 등록 화면에 도메인 제한/사용량 한도 설정 권장 안내 문구가 남아있다',
  )

  await browser.close()
  console.log('\n모든 10단계(전체 통합 점검 및 마무리) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
