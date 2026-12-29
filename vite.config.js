import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { onRequest } from './functions/api/inquire.js'

function inquireApi() {
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url || ''
      if (url !== '/api/inquire' && !url.startsWith('/api/inquire?')) return next()

      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const headers = new Headers()
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') headers.set(key, value)
        else if (Array.isArray(value)) headers.set(key, value.join(', '))
      }

      const request = new Request(`http://127.0.0.1${url}`, {
        method: req.method,
        headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
        duplex: 'half',
      })
      const response = await onRequest({ request, env: process.env })
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(Buffer.from(await response.arrayBuffer()))
    })
  }

  return {
    name: 'inquire-api',
    configureServer: attach,
    configurePreviewServer: attach,
  }
}

export default defineConfig({
  plugins: [inquireApi()],
  server: {
    host: '0.0.0.0',
    port: 43123,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 43123,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        models: resolve('models.html'),
        instruments: resolve('instruments.html'),
        about: resolve('about.html'),
        inquire: resolve('inquire.html'),
      },
    },
  },
})
