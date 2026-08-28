import { chromium } from 'playwright'

const BASE_URL = 'https://smart-campus-planner-six.vercel.app'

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
  const browser = await chromium.launch()

  // 1) 배포 환경에서도 모바일 화면(360px)에서 챗봇 버튼/대화창이 잘리지 않는가
  const mobilePage = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const emailM = `deploy_mobile_${Date.now()}@school.ac.kr`
  await signUp(mobilePage, emailM, 'password123', '배포모바일테스트')

  const viewportWidth = 360
  const toggleBox = await mobilePage.locator('.chatbot-widget__toggle').boundingBox()
  assert(
    toggleBox && toggleBox.x + toggleBox.width <= viewportWidth,
    `배포 환경 360px 화면에서 챗봇 버튼이 잘리지 않는다 (x: ${toggleBox?.x}, width: ${toggleBox?.width})`,
  )

  await mobilePage.locator('.chatbot-widget__toggle').click()
  await mobilePage.waitForTimeout(200)
  const panelBox = await mobilePage.locator('.chatbot-widget__panel').boundingBox()
  assert(
    panelBox && panelBox.x >= 0 && panelBox.x + panelBox.width <= viewportWidth,
    `배포 환경 360px 화면에서 챗봇 대화창이 잘리지 않는다 (x: ${panelBox?.x}, width: ${panelBox?.width})`,
  )

  // 2) 배포 환경에서도 XSS 입력이 안전하게 표시되는가
  const xssPayload = '<img src=x onerror="window.__xssFired = true">'
  await mobilePage.locator('.chatbot-widget__input').fill(xssPayload)
  await mobilePage.locator('.chatbot-widget__send').click()
  await mobilePage.waitForTimeout(500)
  const xssFired = await mobilePage.evaluate(() => window.__xssFired === true)
  assert(!xssFired, '배포 환경에서도 스크립트/HTML 태그 입력이 실행되지 않는다')

  await browser.close()
  console.log('\n배포 환경 10단계 최종 점검 항목을 모두 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
