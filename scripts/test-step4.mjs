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

  const email = `academic${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('학과테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.goto(`${BASE_URL}/academic`)

  // 1) 시간표 등록
  const timetableForm = page.locator('form').first()
  await timetableForm.locator('.todo-form__title').fill('자료구조')
  await timetableForm.locator('select').selectOption('수')
  await timetableForm.locator('input[type=time]').fill('10:30')
  await timetableForm.locator('input[placeholder="강의실(선택)"]').fill('공학관 401')
  await timetableForm.locator('input[placeholder="담당교수(선택)"]').fill('김교수')
  await timetableForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  const courseVisible = await page.locator('.timetable__course-title', { hasText: '자료구조' }).isVisible()
  assert(courseVisible, '시간표에 등록한 과목이 요일별 칸에 표시됨')
  const timeVisible = await page.locator('.timetable__course-time', { hasText: '10:30' }).isVisible()
  assert(timeVisible, '등록한 시간이 시간표에 표시됨')

  // 2) 과제/시험 등록 (미래 날짜, D-day 확인)
  const future = new Date()
  future.setDate(future.getDate() + 5)
  const futureStr = future.toISOString().slice(0, 10)

  const assignmentForm = page.locator('form').nth(1)
  await assignmentForm.locator('input[placeholder="과목명"]').fill('운영체제')
  await assignmentForm.locator('.todo-form__title').fill('중간고사')
  await assignmentForm.locator('input[type=date]').fill(futureStr)
  await assignmentForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  const itemTitle = await page.locator('.todo-item__title', { hasText: '중간고사' }).textContent()
  assert(itemTitle.includes('운영체제'), '과제/시험 목록에 과목명과 제목이 함께 표시됨')

  const ddayText = await page.locator('.dday-badge').first().textContent()
  assert(ddayText.trim() === 'D-5', `D-day가 정확히 표시됨 (실제: ${ddayText.trim()})`)

  // 3) 지난 날짜 등록 시 "지남" 표시 확인
  const past = new Date()
  past.setDate(past.getDate() - 3)
  const pastStr = past.toISOString().slice(0, 10)

  await assignmentForm.locator('input[placeholder="과목명"]').fill('데이터베이스')
  await assignmentForm.locator('.todo-form__title').fill('퀴즈1')
  await assignmentForm.locator('input[type=date]').fill(pastStr)
  await assignmentForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  const pastBadge = await page.locator('.todo-item', { hasText: '퀴즈1' }).locator('.dday-badge').textContent()
  assert(pastBadge.includes('지남'), '마감이 지난 일정은 "지남"으로 구분되어 표시됨')

  await browser.close()
  console.log('\n모든 4단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
