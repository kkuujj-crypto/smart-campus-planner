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

  // 회원가입으로 새 계정 생성 후 시작
  const email = `todo${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('할일테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.goto(`${BASE_URL}/todos`)

  // 1) 할 일 등록
  await page.locator('.todo-form__title').fill('중간고사 공부')
  await page.locator('.todo-form input[type=date]').fill('2026-09-01')
  await page.locator('.todo-form select').selectOption('academic')
  await page.getByRole('button', { name: '추가' }).click()
  await page.waitForTimeout(300)

  const itemCount = await page.locator('.todo-item').count()
  assert(itemCount === 1, '할 일을 등록하면 목록에 나타남')

  const titleText = await page.locator('.todo-item__title').first().textContent()
  assert(titleText.trim() === '중간고사 공부', '등록한 제목이 목록에 정확히 표시됨')

  // 2) 완료 체크
  await page.locator('.todo-item input[type=checkbox]').first().click()
  await page.waitForTimeout(200)
  const doneClass = await page.locator('.todo-item__title').first().getAttribute('class')
  assert(doneClass.includes('todo-item__title--done'), '완료 체크 시 완료 표시(취소선) 적용')

  await page.locator('.todo-item input[type=checkbox]').first().click()
  await page.waitForTimeout(200)
  const undoneClass = await page.locator('.todo-item__title').first().getAttribute('class')
  assert(!undoneClass.includes('todo-item__title--done'), '완료 체크 해제 시 취소선 제거')

  // 3) 수정
  await page.getByRole('button', { name: '수정' }).click()
  await page.locator('.todo-item__edit-title').fill('중간고사 복습')
  await page.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(300)
  const editedTitle = await page.locator('.todo-item__title').first().textContent()
  assert(editedTitle.trim() === '중간고사 복습', '할 일 수정이 반영됨')

  // 4) 두 번째 할 일 추가 후 삭제 검증
  await page.locator('.todo-form__title').fill('삭제될 항목')
  await page.locator('.todo-form input[type=date]').fill('2026-09-05')
  await page.getByRole('button', { name: '추가' }).click()
  await page.waitForTimeout(300)
  let count = await page.locator('.todo-item').count()
  assert(count === 2, '두 번째 할 일 추가 확인')

  await page.locator('.todo-item', { hasText: '삭제될 항목' }).getByRole('button', { name: '삭제' }).click()
  await page.waitForTimeout(300)
  count = await page.locator('.todo-item').count()
  assert(count === 1, '할 일 삭제가 반영됨')

  // 5) 로그아웃 후 재로그인해도 데이터 유지
  await page.goto(`${BASE_URL}/profile`)
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.waitForTimeout(300)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '로그인' }).click()
  await page.waitForTimeout(400)
  await page.goto(`${BASE_URL}/todos`)
  const persistedCount = await page.locator('.todo-item').count()
  assert(persistedCount === 1, '로그아웃 후 재로그인해도 등록한 할 일이 남아있음')

  await browser.close()
  console.log('\n모든 3단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
