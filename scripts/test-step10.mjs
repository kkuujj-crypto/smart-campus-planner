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

  const email = `final${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('최종테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  // 각 카테고리에 검색용 데이터 등록
  await page.goto(`${BASE_URL}/todos`)
  await page.locator('.todo-form__title').fill('스마트캠퍼스 발표준비')
  await page.locator('.todo-form input[type=date]').fill('2026-09-10')
  await page.getByRole('button', { name: '추가' }).click()
  await page.waitForTimeout(200)

  await page.goto(`${BASE_URL}/club`)
  await page.locator('input[placeholder="동아리 이름"]').fill('스마트동아리')
  await page.locator('.todo-form__title').fill('세미나')
  await page.locator('input[type=date]').fill('2026-09-12')
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(200)

  // 1) 통합 검색 검증
  await page.goto(`${BASE_URL}/`)
  await page.locator('.search-bar__input').fill('스마트')
  await page.waitForTimeout(300)
  const searchCount = await page.locator('.search-bar__item').count()
  assert(searchCount === 2, `검색창에 "스마트" 입력 시 관련 일정 2건이 검색됨 (실제: ${searchCount})`)

  // 2) 모바일 화면 대응 검증
  await page.setViewportSize({ width: 375, height: 720 })
  await page.goto(`${BASE_URL}/calendar`)
  await page.waitForTimeout(300)
  const navbarBox = await page.locator('.navbar').boundingBox()
  const bodyWidth = await page.evaluate(() => document.body.clientWidth)
  assert(navbarBox.width <= bodyWidth + 1, '모바일 화면 크기에서 메뉴가 화면 밖으로 넘치지 않음')

  const calendarGridBox = await page.locator('.calendar-grid').boundingBox()
  assert(calendarGridBox.width <= bodyWidth + 1, '모바일 화면 크기에서 캘린더가 화면 밖으로 넘치지 않음')

  await page.goto(`${BASE_URL}/todos`)
  await page.waitForTimeout(300)
  const todoListBox = await page.locator('.todo-list').boundingBox()
  assert(todoListBox.width <= bodyWidth + 1, '모바일 화면 크기에서 할 일 목록이 화면 밖으로 넘치지 않음')

  await page.setViewportSize({ width: 1280, height: 800 })

  // 3) 전체 기능 점검 (1~9단계)
  // 로그인 상태 유지 확인
  await page.goto(`${BASE_URL}/`)
  const homeVisible = await page.getByRole('heading', { name: '홈 대시보드' }).isVisible()
  assert(homeVisible, '[점검] 홈 대시보드 정상 동작')

  await page.goto(`${BASE_URL}/todos`)
  const todosVisible = await page.getByRole('heading', { name: /할 일/ }).isVisible()
  assert(todosVisible, '[점검] 할 일 화면 정상 동작')

  await page.goto(`${BASE_URL}/academic`)
  const academicVisible = await page.getByRole('heading', { name: '학과(학업) 관리' }).isVisible()
  assert(academicVisible, '[점검] 학과 화면 정상 동작')

  await page.goto(`${BASE_URL}/club`)
  const clubVisible = await page.getByRole('heading', { name: '동아리 활동 관리' }).isVisible()
  assert(clubVisible, '[점검] 동아리 화면 정상 동작')

  await page.goto(`${BASE_URL}/job`)
  const jobVisible = await page.getByRole('heading', { name: '취업 준비 관리' }).isVisible()
  assert(jobVisible, '[점검] 취업 화면 정상 동작')

  await page.goto(`${BASE_URL}/calendar`)
  const calendarVisible = await page.getByRole('heading', { name: '통합 캘린더' }).isVisible()
  assert(calendarVisible, '[점검] 통합 캘린더 화면 정상 동작')

  await page.goto(`${BASE_URL}/profile`)
  const profileVisible = await page.getByRole('heading', { name: '내 정보' }).isVisible()
  assert(profileVisible, '[점검] 프로필 화면 정상 동작')

  const bellVisible = await page.locator('.notification-bell').isVisible()
  assert(bellVisible, '[점검] 알림 기능 UI 정상 노출')

  await browser.close()
  console.log('\n모든 10단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
