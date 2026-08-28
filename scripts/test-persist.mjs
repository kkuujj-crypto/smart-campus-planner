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
  // storageState를 저장해서 "브라우저를 다시 열어도" 상황까지 검증
  const context = await browser.newContext()
  const page = await context.newPage()

  const email = `persist${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('저장테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.goto(`${BASE_URL}/todos`)

  // 1) 할 일 3개 등록
  const titles = ['과제 제출', '동아리 회의 준비', '토익 접수']
  for (const t of titles) {
    await page.locator('.todo-form__title').fill(t)
    await page.locator('.todo-form input[type=date]').fill('2026-09-01')
    await page.getByRole('button', { name: '추가' }).click()
    await page.waitForTimeout(200)
  }
  const countAfterAdd = await page.locator('.todo-item').count()
  assert(countAfterAdd === 3, '할 일 3건 등록 직후 목록에 정확히 표시됨')

  // 2) 새로고침 전에도 storage에 즉시 반영되는지 확인 (자동 저장)
  const storedBefore = await page.evaluate(() => localStorage.getItem('scp_schedules'))
  assert(
    storedBefore && JSON.parse(storedBefore).length >= 3,
    '할 일을 추가하는 즉시 localStorage에 자동 저장됨',
  )

  // 3) 완료 체크 (2번째 항목)
  await page.locator('.todo-item input[type=checkbox]').nth(1).click()
  await page.waitForTimeout(200)
  const rateAfterCheck = await page.locator('.todo-summary__rate').textContent()
  assert(rateAfterCheck.trim() === '33%', `완료 체크 시 완료율이 즉시 갱신됨 (실제: ${rateAfterCheck.trim()})`)

  const storedAfterCheck = await page.evaluate(() => localStorage.getItem('scp_schedules'))
  const doneCountStored = JSON.parse(storedAfterCheck).filter((s) => s.done).length
  assert(doneCountStored === 1, '완료 체크 결과가 localStorage에 즉시 자동 저장됨')

  // 4) 새로고침 후 목록/완료 상태/완료율 유지 확인
  await page.reload()
  await page.waitForTimeout(500)
  const countAfterReload = await page.locator('.todo-item').count()
  assert(countAfterReload === 3, '새로고침 후에도 등록했던 할 일 3건이 그대로 남아있음')

  const doneAfterReload = await page.locator('.todo-item__title--done').count()
  assert(doneAfterReload === 1, '새로고침 후에도 완료 체크 상태가 유지됨')

  const rateAfterReload = await page.locator('.todo-summary__rate').textContent()
  assert(rateAfterReload.trim() === '33%', `새로고침 후에도 완료율이 그대로 유지됨 (실제: ${rateAfterReload.trim()})`)

  // 5) 삭제 후 자동 저장 확인
  await page.getByRole('button', { name: '삭제' }).first().click()
  await page.waitForTimeout(300)
  const countAfterDelete = await page.locator('.todo-item').count()
  assert(countAfterDelete === 2, '삭제 시 목록에서 즉시 제거됨')

  const storedAfterDelete = await page.evaluate(() => localStorage.getItem('scp_schedules'))
  const todoCountStored = JSON.parse(storedAfterDelete).filter((s) => s.type === 'todo').length
  assert(todoCountStored === 2, '삭제 결과가 localStorage에 즉시 자동 저장됨')

  // 6) "브라우저를 다시 열어도" 유지되는 상황을 시뮬레이션: 저장된 storageState로 새 컨텍스트 생성
  const storageState = await context.storageState()
  await context.close()

  const newContext = await browser.newContext({ storageState })
  const newPage = await newContext.newPage()
  await newPage.goto(`${BASE_URL}/todos`)
  await newPage.waitForTimeout(500)
  const countInNewBrowser = await newPage.locator('.todo-item').count()
  assert(countInNewBrowser === 2, '브라우저를 새로 열어도(새 컨텍스트) 등록한 할 일이 남아있음')

  const rateInNewBrowser = await newPage.locator('.todo-summary__rate').textContent()
  assert(rateInNewBrowser.trim() === '50%', `브라우저를 새로 열어도 완료율이 유지됨 (실제: ${rateInNewBrowser.trim()})`)

  await newContext.close()
  await browser.close()
  console.log('\n모든 저장 기능 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
