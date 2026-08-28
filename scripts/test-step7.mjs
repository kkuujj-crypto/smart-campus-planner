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

  const email = `cal${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('캘린더테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)
  const todayDay = today.getDate()

  // 4개 카테고리 일정을 오늘 날짜로 각각 등록
  await page.goto(`${BASE_URL}/academic`)
  const assignmentForm = page.locator('form').nth(1)
  await assignmentForm.locator('input[placeholder="과목명"]').fill('알고리즘')
  await assignmentForm.locator('.todo-form__title').fill('과제제출')
  await assignmentForm.locator('input[type=date]').fill(todayStr)
  await assignmentForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  await page.goto(`${BASE_URL}/club`)
  await page.locator('input[placeholder="동아리 이름"]').fill('밴드동아리')
  await page.locator('.todo-form__title').fill('합주')
  await page.locator('input[type=date]').fill(todayStr)
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  await page.goto(`${BASE_URL}/job`)
  await page.locator('.todo-form__title').fill('카카오')
  await page.locator('input[type=date]').fill(todayStr)
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  await page.goto(`${BASE_URL}/todos`)
  await page.locator('.todo-form__title').fill('빨래하기')
  await page.locator('.todo-form input[type=date]').fill(todayStr)
  await page.locator('.todo-form select').selectOption('personal')
  await page.getByRole('button', { name: '추가' }).click()
  await page.waitForTimeout(200)

  // 통합 캘린더 확인
  await page.goto(`${BASE_URL}/calendar`)
  await page.waitForTimeout(300)

  const dayCells = page.locator('.calendar-cell:not(.calendar-cell--empty)')
  const targetCell = dayCells.filter({ hasText: String(todayDay) }).first()
  const dotCount = await targetCell.locator('.calendar-cell__dot').count()
  assert(dotCount === 4, `오늘 날짜 칸에 4개 카테고리 일정 점이 모두 표시됨 (실제 개수: ${dotCount})`)

  // 날짜 클릭 -> 상세 목록 확인
  await targetCell.click()
  await page.waitForTimeout(200)
  const detailCount = await page.locator('.calendar-detail .todo-item').count()
  assert(detailCount === 4, '날짜 클릭 시 그날의 일정 4건이 상세 목록에 표시됨')

  // 카테고리 필터: 학과만 해제
  await page.locator('.calendar-filter__item', { hasText: '학과' }).locator('input').uncheck()
  await page.waitForTimeout(200)
  const dotCountAfterFilter = await targetCell.locator('.calendar-cell__dot').count()
  assert(dotCountAfterFilter === 3, '학과 카테고리 필터 해제 시 해당 일정이 캘린더에서 사라짐')

  const detailCountAfterFilter = await page.locator('.calendar-detail .todo-item').count()
  assert(detailCountAfterFilter === 3, '필터 적용 시 상세 목록에서도 해당 카테고리가 제외됨')

  // 필터 다시 켜면 복원
  await page.locator('.calendar-filter__item', { hasText: '학과' }).locator('input').check()
  await page.waitForTimeout(200)
  const dotCountRestored = await targetCell.locator('.calendar-cell__dot').count()
  assert(dotCountRestored === 4, '필터를 다시 켜면 일정이 복원됨')

  await browser.close()
  console.log('\n모든 7단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
