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

  const email = `home${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('홈테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  // 1) 로그인 시 홈 화면이 가장 먼저 보이는지 확인
  assert(page.url() === `${BASE_URL}/`, '로그인 직후 홈 화면(/)이 가장 먼저 나타남')
  const titleVisible = await page.getByRole('heading', { name: '홈 대시보드' }).isVisible()
  assert(titleVisible, '홈 대시보드 제목이 화면에 표시됨')

  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)
  const twoDaysLater = new Date()
  twoDaysLater.setDate(twoDaysLater.getDate() + 2)
  const twoDaysStr = twoDaysLater.toISOString().slice(0, 10)
  const farFuture = new Date()
  farFuture.setDate(farFuture.getDate() + 6)
  const farFutureStr = farFuture.toISOString().slice(0, 10)

  // 오늘 일정 등록 (개인)
  await page.goto(`${BASE_URL}/todos`)
  await page.locator('.todo-form__title').fill('오늘할일')
  await page.locator('.todo-form input[type=date]').fill(todayStr)
  await page.getByRole('button', { name: '추가' }).click()
  await page.waitForTimeout(200)

  // 2일 후 마감(취업) - 임박 일정에 포함되어야 함
  await page.goto(`${BASE_URL}/job`)
  await page.locator('.todo-form__title').fill('토스')
  await page.locator('input[type=date]').fill(twoDaysStr)
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  // 6일 후 마감(학과) - 이번 주에는 포함되지만 임박 목록에는 없어야 함
  await page.goto(`${BASE_URL}/academic`)
  const assignmentForm = page.locator('form').nth(1)
  await assignmentForm.locator('input[placeholder="과목명"]').fill('영어')
  await assignmentForm.locator('.todo-form__title').fill('과제')
  await assignmentForm.locator('input[type=date]').fill(farFutureStr)
  await assignmentForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  await page.goto(`${BASE_URL}/`)
  await page.waitForTimeout(300)

  const todayHeading = await page.getByRole('heading', { name: /오늘 할 일/ }).textContent()
  assert(todayHeading.includes('(1건)'), `오늘 할 일 개수가 정확히 표시됨 (실제: ${todayHeading})`)

  const weekHeading = await page.getByRole('heading', { name: /이번 주 할 일/ }).textContent()
  assert(weekHeading.includes('(3건)'), `이번 주 할 일 개수가 정확히 표시됨 (실제: ${weekHeading})`)

  const urgentHeading = await page.getByRole('heading', { name: /마감 임박/ }).textContent()
  assert(urgentHeading.includes('2건'), `마감 임박(D-3 이내) 개수가 정확히 표시됨 (실제: ${urgentHeading})`)

  const urgentSectionVisible = await page.locator('.dashboard-urgent').first().isVisible()
  assert(urgentSectionVisible, '마감 임박 영역이 강조 스타일로 화면에 표시됨')

  await browser.close()
  console.log('\n모든 8단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
