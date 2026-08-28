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

  const email = `chatbot_step4_${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('챗봇4단계테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)

  // 1) 챗봇에게 실제로 질문을 하면 Gemini가 실제로 이해한 답변을 주는가
  await page.locator('.chatbot-widget__input').fill('1+1은 얼마야? 숫자로만 대답해줘')

  // 2) 답변을 기다리는 동안 로딩 표시(전송 중)가 나타나는가
  await page.locator('.chatbot-widget__send').click()
  const loadingButtonText = await page.locator('.chatbot-widget__send').textContent()
  assert(loadingButtonText.includes('전송 중'), '답변을 기다리는 동안 전송 버튼에 로딩 표시가 나타난다')

  await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })
  await page.waitForFunction(
    () => {
      const btn = document.querySelector('.chatbot-widget__send')
      return btn && !btn.disabled
    },
    { timeout: 20000 },
  )

  const botBubbleText = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  console.log(`  (Gemini 실제 응답: ${botBubbleText})`)
  assert(
    Boolean(botBubbleText) &&
      !botBubbleText.includes('서버 연결 테스트 성공') &&
      !botBubbleText.includes('지금은 답변을 가져올 수 없어요'),
    'Gemini가 실제로 이해한 답변(고정 테스트 문구나 오류 문구가 아님)을 준다',
  )
  assert(botBubbleText.includes('2'), 'Gemini의 답변 내용에 정답(2)이 포함되어 있다')

  await browser.close()
  console.log('\n모든 4단계(기본 무료 AI 실제 연결) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
