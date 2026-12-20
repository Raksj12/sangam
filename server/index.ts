import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import express from 'express'
import { createApp } from './app.ts'
import { openDatabase } from './db.ts'

const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001)

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT or API_PORT must be an integer between 1 and 65535')
}

const isProduction = process.env.NODE_ENV === 'production'
const host = process.env.API_HOST ?? (isProduction ? '0.0.0.0' : '127.0.0.1')
const defaultDataDirectory =
  process.platform === 'win32'
    ? resolve(process.env.LOCALAPPDATA ?? homedir(), 'Sangam')
    : resolve(
        process.env.XDG_DATA_HOME ?? resolve(homedir(), '.local', 'share'),
        'sangam',
      )
const dataDirectory = resolve(process.env.SANGAM_DATA_DIR ?? defaultDataDirectory)
mkdirSync(dataDirectory, { recursive: true })
const database = openDatabase(resolve(dataDirectory, 'sangam.sqlite'))
const app = createApp(database)

if (isProduction) {
  const webDirectory = resolve(process.cwd(), 'dist')
  const indexFile = resolve(webDirectory, 'index.html')
  if (!existsSync(indexFile)) {
    throw new Error(`Production web build not found at ${indexFile}`)
  }

  app.use(express.static(webDirectory, { index: false }))
  app.use((request, response, next) => {
    if (request.method !== 'GET' || request.path.startsWith('/api/')) {
      next()
      return
    }

    response.sendFile(indexFile)
  })
}

app.listen(port, host, () => {
  console.info(`Sangam API listening on http://${host}:${port}`)
})
