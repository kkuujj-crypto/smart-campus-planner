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

  // 1) 로그인 없이 캘린더 접근 시 로그인 화면으로 이동해야 함
  await page.goto(`${BASE_URL}/calendar`)
  await page.waitForTimeout(500)
  assert(page.url().includes('/login'), '비로그인 상태에서 /calendar 접근 시 /login으로 리다이렉트')

  // 2) 회원가입
  const email = `test${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('테스트유저')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(500)
  assert(page.url() === `${BASE_URL}/`, '회원가입 성공 후 홈으로 이동')

  // 3) 로그아웃 후 다시 로그인
  await page.goto(`${BASE_URL}/profile`)
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.waitForTimeout(500)
  assert(page.url().includes('/login'), '로그아웃 후 로그인 화면으로 이동')

  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '로그인' }).click()
  await page.waitForTimeout(500)
  assert(page.url() === `${BASE_URL}/`, '재로그인 성공 후 홈으로 이동')

  // 4) 프로필 저장 확인
  await page.goto(`${BASE_URL}/profile`)
  await page.getByPlaceholder('예: 컴퓨터공학과').fill('컴퓨터공학과')
  await page.getByPlaceholder('예: 3학년').fill('3학년')
  await page.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(300)
  const savedText = await page.getByText('저장되었습니다.').isVisible()
  assert(savedText, '프로필 저장 시 저장 완료 메시지 표시')

  await page.reload()
  await page.waitForTimeout(500)
  const deptValue = await page.getByPlaceholder('예: 컴퓨터공학과').inputValue()
  const gradeValue = await page.getByPlaceholder('예: 3학년').inputValue()
  assert(deptValue === '컴퓨터공학과', '새로고침 후에도 학과 정보가 유지됨')
  assert(gradeValue === '3학년', '새로고침 후에도 학년 정보가 유지됨')

  // 5) 잘못된 비밀번호로 로그인 시 에러 표시
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.waitForTimeout(500)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill('wrong-password')
  await page.getByRole('button', { name: '로그인' }).click()
  await page.waitForTimeout(300)
  const errorVisible = await page.getByText('이메일 또는 비밀번호가 올바르지 않습니다.').isVisible()
  assert(errorVisible, '잘못된 비밀번호 입력 시 에러 메시지 표시')

  await browser.close()
  console.log('\n모든 2단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
