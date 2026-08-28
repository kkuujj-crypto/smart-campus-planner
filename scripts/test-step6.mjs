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

  const email = `job${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('취업테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.goto(`${BASE_URL}/job`)

  const future = new Date()
  future.setDate(future.getDate() + 7)
  const futureStr = future.toISOString().slice(0, 10)

  await page.locator('.todo-form__title').fill('네이버')
  await page.locator('.todo-form select').selectOption('면접')
  await page.locator('input[type=date]').fill(futureStr)
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  const itemCount = await page.locator('.todo-item').count()
  assert(itemCount === 1, '취업 일정 등록 시 목록에 나타남')

  const titleText = await page.locator('.todo-item__title').first().textContent()
  assert(titleText.includes('네이버') && titleText.includes('면접'), '회사명과 일정 종류가 함께 표시됨')

  const ddayText = await page.locator('.dday-badge').first().textContent()
  assert(ddayText.trim() === 'D-7', `D-day가 표시됨 (실제: ${ddayText.trim()})`)

  // 수정
  await page.getByRole('button', { name: '수정' }).click()
  await page.locator('.todo-item__edit-title').fill('[네이버] 최종면접')
  await page.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(300)
  const editedTitle = await page.locator('.todo-item__title').first().textContent()
  assert(editedTitle.trim() === '[네이버] 최종면접', '취업 일정 수정이 반영됨')

  // 삭제
  await page.getByRole('button', { name: '삭제' }).click()
  await page.waitForTimeout(300)
  const afterDeleteCount = await page.locator('.todo-item').count()
  assert(afterDeleteCount === 0, '취업 일정 삭제가 반영됨')

  // 4개 화면 폼 구조 일관성 확인 (todo-form, auth-form__submit 클래스 공통 사용)
  const pagesToCheck = ['/academic', '/club', '/job', '/todos']
  for (const path of pagesToCheck) {
    await page.goto(`${BASE_URL}${path}`)
    const hasForm = await page.locator('form.todo-form').count()
    assert(hasForm >= 1, `${path} 화면이 공통 등록 폼 스타일(todo-form)을 사용함`)
  }

  await browser.close()
  console.log('\n모든 6단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
