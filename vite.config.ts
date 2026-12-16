import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// 開発サーバーは public/lp/index.html を /lp と /lp/ で返さないため、そこへ向け直す
const serveLandingPage: Plugin = {
  name: 'serve-landing-page',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      const [pathname, query] = (request.url ?? '').split('?')
      if (pathname === '/lp' || pathname === '/lp/') {
        request.url = query ? `/lp/index.html?${query}` : '/lp/index.html'
      }
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), serveLandingPage],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000', // RailsサーバーのURL
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
