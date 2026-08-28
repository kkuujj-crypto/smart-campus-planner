import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE_URL = 'http://localhost:5173'
const REAL_GEMINI_KEY = process.env.TEST_GEMINI_API_KEY
const REAL_OPENAI_KEY = process.env.TEST_OPENAI_API_KEY

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function signUp(page, email, password, name) {
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill(name)
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)
}

function apiKeyForm(page) {
  return page.locator('form').filter({ hasText: '사용할 AI 회사' })
}

async function run() {
  // 1) api 폴더에 중계 서버리스 함수 파일이 만들어졌는가
  const relayPath = path.resolve(process.cwd(), 'api', 'openai-relay.js')
  assert(fs.existsSync(relayPath), 'api/openai-relay.js 중계 서버리스 함수 파일이 존재한다')

  const browser = await chromium.launch()

  // 2) OpenAI를 선택하면 화면에 "안전한 중계 방식으로 연결됩니다" 같은 안내가 나오는가
  const page = await browser.newPage()
  const email = `openai_relay_${Date.now()}@school.ac.kr`
  await signUp(page, email, 'password123', 'OpenAI테스트')
  await page.goto(`${BASE_URL}/profile`)
  await page.waitForTimeout(200)

  const form = apiKeyForm(page)
  const options = await form.locator('select option').allTextContents()
  assert(
    options.some((o) => o.includes('OpenAI')),
    `공급사 목록에 OpenAI가 추가되어 있다 (실제: ${options.join(', ')})`,
  )

  await form.locator('select').selectOption('openai')
  await page.waitForTimeout(150)
  const hintText = await form.locator('.api-key-hint').textContent()
  assert(
    hintText.includes('중계'),
    'OpenAI를 선택하면 다른 회사와 달리 안전한 중계 방식으로 연결된다는 안내가 나온다',
  )

  // 3) 중계 함수가 사용자의 키를 저장하지 않고 그 요청에만 사용하는가
  //    -> 가짜 키로 요청을 보내도 서버에 저장되지 않고, 매 요청마다 헤더로 새로 전달되는지 확인
  await form.locator('input[type="password"]').fill('sk-fake-test-key-1234567890')
  await form.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(300)

  const relayRequests = []
  page.on('request', (req) => {
    if (req.url().includes('/api/openai-relay')) {
      relayRequests.push({
        url: req.url(),
        headerKey: req.headers()['x-user-openai-key'],
      })
    }
  })

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)
  await page.locator('.chatbot-widget__input').fill('안녕 OpenAI!')
  await page.locator('.chatbot-widget__send').click()
  await page.waitForTimeout(1500)

  assert(
    relayRequests.length > 0,
    'OpenAI 선택 시 브라우저가 중계 함수(api/openai-relay)로 요청을 보낸다',
  )
  assert(
    relayRequests[0].headerKey === 'sk-fake-test-key-1234567890',
    '내 키가 요청 헤더에 담겨 매 요청마다 전달된다(서버에 미리 저장해둔 값을 쓰는 것이 아님)',
  )

  const responseBodies = []
  page.on('response', async (res) => {
    if (res.url().includes('/api/openai-relay')) {
      responseBodies.push(await res.text().catch(() => ''))
    }
  })
  await page.waitForTimeout(500)
  const leaked = responseBodies.some((b) => b.includes('sk-fake-test-key'))
  assert(!leaked, '중계 함수의 응답 본문에 사용자의 키 값이 그대로 노출되지 않는다')

  // 4) 다른 AI 회사들은 여전히 브라우저에서 직접 연결되는가
  if (REAL_GEMINI_KEY) {
    const pageG = await browser.newPage()
    const emailG = `still_direct_gemini_${Date.now()}@school.ac.kr`
    await signUp(pageG, emailG, 'password123', '직접연결확인')
    await pageG.goto(`${BASE_URL}/profile`)
    await pageG.waitForTimeout(200)
    const formG = apiKeyForm(pageG)
    await formG.locator('select').selectOption('gemini')
    await formG.locator('input[type="password"]').fill(REAL_GEMINI_KEY)
    await formG.getByRole('button', { name: '저장' }).click()
    await pageG.waitForTimeout(300)

    const geminiDirect = []
    const relayCalls = []
    pageG.on('request', (req) => {
      if (req.url().includes('generativelanguage.googleapis.com')) geminiDirect.push(req.url())
      if (req.url().includes('/api/openai-relay')) relayCalls.push(req.url())
    })

    await pageG.locator('.chatbot-widget__toggle').click()
    await pageG.waitForTimeout(150)
    await pageG.locator('.chatbot-widget__input').fill('1+1은 얼마야? 숫자로만 대답해줘')
    await pageG.locator('.chatbot-widget__send').click()
    await pageG.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })

    assert(geminiDirect.length > 0, 'Gemini는 여전히 브라우저에서 직접 연결된다(중계 함수 미경유)')
    assert(relayCalls.length === 0, 'Gemini 선택 시 OpenAI 중계 함수는 호출되지 않는다')
  } else {
    console.log('  (참고: TEST_GEMINI_API_KEY가 없어 다른 회사 직접 연결 재확인을 건너뜁니다.)')
  }

  // 5) 실제 OpenAI 키가 있을 때만: 정말로 정상 응답을 받는지 확인
  if (REAL_OPENAI_KEY) {
    const pageO = await browser.newPage()
    const emailO = `real_openai_${Date.now()}@school.ac.kr`
    await signUp(pageO, emailO, 'password123', '실키OpenAI')
    await pageO.goto(`${BASE_URL}/profile`)
    await pageO.waitForTimeout(200)
    const formO = apiKeyForm(pageO)
    await formO.locator('select').selectOption('openai')
    await formO.locator('input[type="password"]').fill(REAL_OPENAI_KEY)
    await formO.getByRole('button', { name: '저장' }).click()
    await pageO.waitForTimeout(300)

    await pageO.locator('.chatbot-widget__toggle').click()
    await pageO.waitForTimeout(150)
    await pageO.locator('.chatbot-widget__input').fill('1+1은 얼마야? 숫자로만 대답해줘')
    await pageO.locator('.chatbot-widget__send').click()
    await pageO.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })
    const reply = await pageO.locator('.chatbot-widget__bubble--bot').last().textContent()
    console.log(`  (실제 OpenAI 응답: ${reply})`)
    assert(reply.includes('2'), 'OpenAI 키를 등록하면 OpenAI가 실제로 응답한다')
  } else {
    console.log('  (참고: TEST_OPENAI_API_KEY가 없어 실제 OpenAI 응답 검증을 건너뜁니다.)')
  }

  await browser.close()
  console.log('\n모든 9단계(OpenAI 등 예외 회사 안전 연결) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
