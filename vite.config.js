import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Vercel에 배포하면 프로젝트 루트의 api/*.js 파일이 자동으로 서버리스 함수가 된다.
// 로컬 개발(vite dev) 환경에서도 배포 때와 동일한 api/*.js 코드를 그대로 실행해서
// 미리 테스트할 수 있도록, Vite 개발 서버에 아주 작은 미들웨어를 추가한다.
function vercelApiDevPlugin() {
  return {
    name: 'vercel-api-dev-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next()
          return
        }

        const routeName = req.url.split('?')[0].replace('/api/', '')
        const apiFilePath = path.resolve(process.cwd(), 'api', `${routeName}.js`)

        if (!fs.existsSync(apiFilePath)) {
          next()
          return
        }

        try {
          // JSON 요청 본문을 직접 읽어서 req.body에 채워준다(Vercel 서버리스 함수와 동일한 방식).
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const rawBody = Buffer.concat(chunks).toString('utf-8')
          req.body = rawBody ? JSON.parse(rawBody) : {}

          // Vercel 서버리스 함수가 제공하는 res.status().json() 헬퍼를 흉내 낸다.
          res.status = (code) => {
            res.statusCode = code
            return res
          }
          res.json = (data) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(data))
          }

          const module = await server.ssrLoadModule(apiFilePath)
          await module.default(req, res)
        } catch (error) {
          console.error(`[api/${routeName}] 처리 중 오류:`, error)
          res.statusCode = 500
          res.end(JSON.stringify({ error: '서버리스 함수 실행 중 오류가 발생했습니다.' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // .env, .env.local 등에 적어둔 값을 읽어와서, api/*.js 서버리스 함수(로컬 개발 중)가
  // Vercel 배포 환경과 동일하게 process.env.GEMINI_API_KEY로 접근할 수 있도록 만든다.
  // (접두사 없이 모두 로드하는 3번째 인자 '' 는 로컬 개발 전용이며, 브라우저로는 전달되지 않는다.)
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY

  return {
    plugins: [react(), vercelApiDevPlugin()],
  }
})
