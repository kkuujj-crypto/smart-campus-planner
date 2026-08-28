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

  const email = `notify${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('알림테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  // 마감이 하루(D-1) 남은 일정 등록 (내일 날짜)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().slice(0, 10)

  await page.goto(`${BASE_URL}/job`)
  await page.locator('.todo-form__title').fill('삼성전자')
  await page.locator('input[type=date]').fill(tomorrowStr)
  await page.getByRole('button', { name: '등록' }).click()
  await page.waitForTimeout(300)

  await page.goto(`${BASE_URL}/`)
  await page.waitForTimeout(300)

  // 1) 알림 배지 표시 확인
  const badgeText = await page.locator('.notification-bell__badge').textContent()
  assert(badgeText.trim() === '1', `마감 하루 전 일정에 대해 알림 배지가 표시됨 (실제: ${badgeText.trim()})`)

  // 2) 알림 클릭 시 상세 정보 확인
  await page.locator('.notification-bell__button').click()
  await page.waitForTimeout(200)
  const itemText = await page.locator('.notification-bell__item').first().textContent()
  assert(
    itemText.includes('취업') && itemText.includes('삼성전자') && itemText.includes(tomorrowStr),
    `알림 항목에 카테고리/제목/마감일 정보가 모두 표시됨 (실제: ${itemText})`,
  )

  // 3) 알림 확인(읽음 처리) 후 배지가 사라지는지 확인
  await page.locator('.notification-bell__item').first().click()
  await page.waitForTimeout(200)
  const badgeAfterRead = await page.locator('.notification-bell__badge').count()
  assert(badgeAfterRead === 0, '알림을 확인(클릭)하면 읽음 처리되어 배지가 사라짐')

  // 4) 새로고침해도 읽음 상태가 유지되는지 확인 (반복해서 나타나지 않음)
  await page.reload()
  await page.waitForTimeout(400)
  const badgeAfterReload = await page.locator('.notification-bell__badge').count()
  assert(badgeAfterReload === 0, '새로고침 후에도 읽음 처리된 알림은 다시 나타나지 않음')

  await browser.close()
  console.log('\n모든 9단계 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
