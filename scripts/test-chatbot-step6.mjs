import { chromium } from 'playwright'

const BASE_URL = 'https://smart-campus-planner-six.vercel.app'

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  // 네트워크 응답 전체를 수집해서, 응답 본문 어디에도 API 키 값이 노출되지 않는지 확인한다.
  const responseBodies = []
  page.on('response', async (response) => {
    try {
      const url = response.url()
      if (url.startsWith(BASE_URL)) {
        const body = await response.text().catch(() => '')
        responseBodies.push({ url, body })
      }
    } catch (e) {
      // 일부 응답(이미지 등)은 text()로 읽을 수 없으므로 무시한다.
    }
  })

  // 1) 배포된 웹 주소로 접속해서 회원가입/로그인이 실제로 동작하는가
  const email = `deploy_check_${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' })
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('배포테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(600)

  const homeTitle = await page.locator('.page__title').first().textContent()
  assert(homeTitle.includes('홈'), '회원가입 후 홈 화면으로 정상 이동한다')

  // 2) 배포된 웹 주소에서 챗봇이 실제로 동작하는가
  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(200)
  await page.locator('.chatbot-widget__input').fill('안녕! 배포된 서버에서도 잘 대답해줘?')
  await page.locator('.chatbot-widget__send').click()
  await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })

  const botReply = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  console.log(`  (배포 환경 Gemini 응답: ${botReply})`)
  assert(
    Boolean(botReply && botReply.trim().length > 0) && !botReply.includes('가져올 수 없어요'),
    '배포된 웹 주소에서 챗봇이 실제로 동작하고 응답을 준다',
  )

  // 3) 브라우저에서 확인했을 때 API 키 값이 어디에도 노출되지 않는가
  //   - 페이지 HTML/스크립트 소스에 노출되지 않는지
  const pageContent = await page.content()
  const scripts = await page.evaluate(() =>
    Array.from(document.scripts)
      .map((s) => s.src)
      .filter(Boolean),
  )
  let scriptSources = ''
  for (const src of scripts) {
    try {
      const res = await page.request.get(src)
      scriptSources += await res.text()
    } catch (e) {
      // ignore
    }
  }

  const keyPattern = /AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_.-]{20,}/
  assert(!keyPattern.test(pageContent), '페이지 HTML 소스에 API 키 형태의 문자열이 노출되지 않는다')
  assert(!keyPattern.test(scriptSources), '번들된 JS 스크립트 소스에 API 키 형태의 문자열이 노출되지 않는다')

  //   - 네트워크 응답 본문(예: /api/chat 응답)에 키가 노출되지 않는지
  const leaked = responseBodies.filter((r) => keyPattern.test(r.body))
  assert(
    leaked.length === 0,
    `네트워크 응답 본문 어디에도 API 키 형태의 문자열이 노출되지 않는다 (검사한 응답 수: ${responseBodies.length})`,
  )

  //   - /api/chat 요청 자체에 키가 쿼리스트링 등으로 노출되지 않는지(요청 URL 검사)
  const apiRequests = []
  page.removeAllListeners('response')
  page.on('request', (req) => {
    if (req.url().includes('/api/chat')) apiRequests.push(req.url())
  })
  await page.locator('.chatbot-widget__input').fill('키 노출 재확인용 메시지')
  await page.locator('.chatbot-widget__send').click()
  await page.waitForTimeout(2000)
  assert(
    apiRequests.every((url) => !keyPattern.test(url)),
    '/api/chat 요청 URL 자체에도 API 키가 노출되지 않는다(요청 본문으로만 전달됨)',
  )

  await browser.close()
  console.log('\n모든 6단계(실제 배포 및 안전성 확인) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
