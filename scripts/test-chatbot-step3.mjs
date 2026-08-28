import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE_URL = 'http://localhost:5173'

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`)
  }
  console.log(`PASS: ${message}`)
}

async function run() {
  // 1) api 폴더에 서버리스 함수 파일이 만들어졌는가
  const apiFilePath = path.resolve(process.cwd(), 'api', 'chat.js')
  assert(fs.existsSync(apiFilePath), 'api/chat.js 서버리스 함수 파일이 존재한다')

  const browser = await chromium.launch()
  const page = await browser.newPage()

  // 네트워크 요청이 실제로 /api/chat 으로 나가는지 함께 확인
  let apiRequestSeen = false
  page.on('request', (request) => {
    if (request.url().includes('/api/chat')) {
      apiRequestSeen = true
    }
  })

  const email = `chatbot_step3_${Date.now()}@school.ac.kr`
  const password = 'password123'
  await page.goto(`${BASE_URL}/login`)
  await page.getByText('계정이 없나요? 회원가입').click()
  await page.getByPlaceholder('홍길동').fill('챗봇3단계테스트')
  await page.getByPlaceholder('example@school.ac.kr').fill(email)
  await page.getByPlaceholder('비밀번호').fill(password)
  await page.getByRole('button', { name: '회원가입' }).click()
  await page.waitForTimeout(400)

  await page.locator('.chatbot-widget__toggle').click()
  await page.waitForTimeout(150)
  await page.locator('.chatbot-widget__input').fill('서버리스 함수 테스트 메시지')
  await page.locator('.chatbot-widget__send').click()

  // 2) 챗봇 위젯에서 메시지를 보내면 서버리스 함수를 거쳐서 응답 문구가 돌아오는가
  await page.waitForSelector('.chatbot-widget__bubble--bot', { timeout: 20000 })
  await page.waitForTimeout(200)

  assert(apiRequestSeen, '메시지를 보내면 실제로 /api/chat 서버리스 함수로 네트워크 요청이 나간다')

  const botBubbleText = await page.locator('.chatbot-widget__bubble--bot').last().textContent()
  // 4단계 이후로는 api/chat.js가 실제 Gemini 응답을 돌려주므로, 응답 자체가
  // 비어있지 않은지(=서버리스 함수를 거쳐 정상적으로 무언가를 돌려받았는지)를 확인한다.
  assert(
    Boolean(botBubbleText && botBubbleText.trim().length > 0),
    `서버리스 함수를 거쳐 응답을 받아온다 (실제: ${botBubbleText})`,
  )

  await browser.close()
  console.log('\n모든 3단계(무료 배포 환경의 기본 골격 준비) 검증 항목을 통과했습니다.')
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
