import { chromium } from 'playwright'

const BASE_URL = 'http://localhost:5173'

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  // 0) 로그인하지 않은 상태에서는 챗봇 버튼이 보이지 않는가
  await page.goto(`${BASE_URL}/login`)
  await page.waitForTimeout(300)
  const toggleCountBeforeLogin = await page.locator('.chatbot-widget__toggle').count()
  assert(toggleCountBeforeLogin === 0, '로그인하지 않은 상태에서는 챗봇 버튼이 보이지 않는다')

  // 회원가입 후 로그인 상태로 전환
  const email = `chatbot${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('챗봇테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  // 1) 로그인한 상태에서 화면 어디에 있든 챗봇 버튼이 보이는가 (홈 화면에서 확인)
  await page.waitForSelector('.chatbot-widget__toggle', { timeout: 3000 })
  const toggleCountAfterLogin = await page.locator('.chatbot-widget__toggle').count()
  assert(toggleCountAfterLogin === 1, '로그인 후 홈 화면에서 챗봇 버튼이 보인다')

  // 다른 화면(캘린더)으로 이동해도 버튼이 계속 보이는지 확인
  await page.goto(`${BASE_URL}/calendar`)
  await page.waitForTimeout(300)
  const toggleOnCalendar = await page.locator('.chatbot-widget__toggle').count()
  assert(toggleOnCalendar === 1, '다른 화면(캘린더)에서도 챗봇 버튼이 보인다')

  // 2) 버튼을 누르면 대화창이 열리고 닫히는가
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  const panelOpenCount = await page.locator('.chatbot-widget__panel').count()
  assert(panelOpenCount === 1, '챗봇 버튼을 누르면 대화창이 열린다')

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  const panelClosedCount = await page.locator('.chatbot-widget__panel').count()
  assert(panelClosedCount === 0, '챗봇 버튼을 다시 누르면 대화창이 닫힌다')

  // 3) 메시지를 입력하고 보내면 내가 쓴 말과 임시 응답 문구가 화면에 나타나는가
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  await page.locator('.chatbot-widget__input').fill('안녕 챗봇아')
  await page.locator('.chatbot-widget__send').click()

  const userBubbleText = await page.locator('.chatbot-widget__bubble--user').last().textContent()
  assert(userBubbleText.includes('안녕 챗봇아'), '내가 입력한 메시지가 말풍선으로 표시된다')

  await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 5000 })
  const botBubbleText = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  assert(
    Boolean(botBubbleText && botBubbleText.trim().length > 0),
    `봇의 응답 문구가 말풍선으로 표시된다 (실제: ${botBubbleText})`,
  )

  await browser.close()
  console.log('\n모든 1단계(챗봇 화면 기본 틀) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
