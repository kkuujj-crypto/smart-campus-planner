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

  const email = `club${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('동아리테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  // 학과 일정도 하나 등록해서 카테고리 혼동 여부 확인
  await page.goto(`${BASE_URL}/academic`)
  const assignmentForm = page.locator('form').nth(1)
  await assignmentForm.locator('input[placeholder="과목명"]').fill('전공수업')
  await assignmentForm.locator('.todo-form__title').fill('기말고사')
  await assignmentForm.locator('input[type=date]').fill('2026-12-01')
  await assignmentForm.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  // 동아리 페이지로 이동
  await page.goto(`${BASE_URL}/club`)

  await page.locator('input[placeholder="동아리 이름"]').fill('사진동아리')
  await page.locator('.todo-form__title').fill('가을 정기모임')
  await page.locator('input[type=date]').fill('2026-10-10')
  await page.locator('input[placeholder="장소(선택)"]').fill('학생회관 3층')
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  const itemCount = await page.locator('.todo-item').count()
  assert(itemCount === 1, '동아리 일정 등록 시 목록에 정상적으로 나타남 (학과 일정과 섞이지 않음)')

  const titleText = await page.locator('.todo-item__title').first().textContent()
  assert(titleText.includes('사진동아리') && titleText.includes('가을 정기모임'), '동아리 이름과 제목이 함께 표시됨')

  const categoryTag = await page.locator('.todo-item__category').first().textContent()
  assert(categoryTag.trim() === '동아리', '등록한 일정이 "동아리" 카테고리로 표시됨')

  // 수정
  await page.getByRole('button', { name: '수정' }).click()
  await page.locator('.todo-item__edit-title').fill('가을 MT')
  await page.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(300)
  const editedTitle = await page.locator('.todo-item__title').first().textContent()
  assert(editedTitle.trim() === '가을 MT', '동아리 일정 수정이 반영됨')

  // 삭제
  await page.getByRole('button', { name: '삭제' }).click()
  await page.waitForTimeout(300)
  const afterDeleteCount = await page.locator('.todo-item').count()
  assert(afterDeleteCount === 0, '동아리 일정 삭제가 반영됨')

  // 학과 페이지 데이터는 영향받지 않았는지 확인
  await page.goto(`${BASE_URL}/academic`)
  const academicItemVisible = await page.locator('.todo-item__title', { hasText: '기말고사' }).isVisible()
  assert(academicItemVisible, '동아리 일정 삭제 후에도 학과 일정은 그대로 유지됨 (카테고리 분리 확인)')

  await browser.close()
  console.log('\n모든 5단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
