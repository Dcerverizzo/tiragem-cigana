import { WebSocket } from 'ws'
globalThis.WebSocket = WebSocket

import express from 'express'
import cors from 'cors'
import { config } from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import interpretRouter from './routes/interpret.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
config({ path: join(__dirname, '../../.env') })

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:4173'],
  methods: ['GET', 'POST'],
}))
app.use(express.json())

app.use('/api', interpretRouter)

app.listen(PORT, () => {
  console.log(`🔮 Tiragem Cigana backend rodando na porta ${PORT}`)
})
