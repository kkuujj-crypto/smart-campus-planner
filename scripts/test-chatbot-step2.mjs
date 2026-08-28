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
  await page.waitForTimeout(200)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill(name)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)
}

async function logOut(page) {
  // 로그아웃 버튼은 ProfilePage에 있으므로 먼저 이동한 뒤 클릭한다.
  await page.goto(`${BASE_URL}/profile`)
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.waitForTimeout(300)
}

async function openChat(page) {
  const isOpen = await page.locator('.chatbot-widget__panel').count()
  if (isOpen === 0) {
    await page.locator('.chatbot-widget__toggle').click()
    await page.waitForTimeout(150)
  }
}

async function closeChat(page) {
  const isOpen = await page.locator('.chatbot-widget__panel').count()
  if (isOpen > 0) {
    await page.locator('.chatbot-widget__toggle').click()
    await page.waitForTimeout(150)
  }
}

async function sendChatMessage(page, text) {
  await openChat(page)
  const beforeCount = await page.locator('.chatbot-widget__bubble--bot').count()
  await page.locator('.chatbot-widget__input').fill(text)
  await page.locator('.chatbot-widget__send').click()
  await page.waitForFunction(
    (prevCount) =>
      document.querySelectorAll('.chatbot-widget__bubble--bot').length > prevCount,
    beforeCount,
    { timeout: 5000 },
  )
}

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  const emailA = `chatstore_a_${Date.now()}@school.ac.kr`
  const emailB = `chatstore_b_${Date.now()}@school.ac.kr`
  const password = 'password123'

  // 사용자 A로 가입 후 대화 남기기
  await signUp(page, emailA, password, '사용자A')
  await sendChatMessage(page, '사용자A의 첫 메시지입니다')

  let userBubble = await page.locator('.chatbot-widget__bubble--user').last().textContent()
  assert(userBubble.includes('사용자A의 첫 메시지입니다'), '사용자A가 보낸 메시지가 화면에 표시된다')

  // 1) 새로고침해도 대화 내용이 그대로 남아있는가
  await page.reload()
  await page.waitForTimeout(300)
  await openChat(page)
  const bubblesAfterReload = await page.locator('.chatbot-widget__bubble--user').allTextContents()
  assert(
    bubblesAfterReload.some((t) => t.includes('사용자A의 첫 메시지입니다')),
    '새로고침 후에도 대화 내용이 그대로 남아있다',
  )
  await closeChat(page)

  // 2) 로그아웃 후 다시 로그인하면 이전 대화가 그대로 보이는가
  await logOut(page)
  await page.getByPlaceholder('example@school.ac.kr').fill(emailA)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '로그인' }).click()
  await page.waitForTimeout(400)

  await openChat(page)
  const bubblesAfterRelogin = await page.locator('.chatbot-widget__bubble--user').allTextContents()
  assert(
    bubblesAfterRelogin.some((t) => t.includes('사용자A의 첫 메시지입니다')),
    '로그아웃 후 다시 로그인하면 이전 대화가 그대로 보인다',
  )
  await closeChat(page)

  // 3) 다른 계정으로 로그인했을 때 서로의 대화 내용이 섞이지 않는가
  await logOut(page)
  await signUp(page, emailB, password, '사용자B')

  await openChat(page)
  const emptyStateForB = await page.locator('.chatbot-widget__empty').count()
  const bubblesForB = await page.locator('.chatbot-widget__bubble--user').allTextContents()
  assert(
    emptyStateForB === 1 || !bubblesForB.some((t) => t.includes('사용자A의 첫 메시지입니다')),
    '다른 계정(사용자B)에는 사용자A의 대화 내용이 보이지 않는다',
  )

  await sendChatMessage(page, '사용자B의 메시지입니다')
  const userBubbleB = await page.locator('.chatbot-widget__bubble--user').last().textContent()
  assert(userBubbleB.includes('사용자B의 메시지입니다'), '사용자B가 보낸 메시지는 정상적으로 표시된다')

  await browser.close()
  console.log('\n모든 2단계(대화 내용 저장 기능) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
