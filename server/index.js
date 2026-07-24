import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import youtubeRoutes from './routes/youtube.js'
import aiRoutes from './routes/ai.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '50mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Insight Observer API is running',
    hasOpenAIKey: Boolean(
      process.env.OPENAI_API_KEY &&
        process.env.OPENAI_API_KEY !== 'your_openai_api_key_here',
    ),
  })
})

app.use('/api/youtube', youtubeRoutes)
app.use('/api/ai', aiRoutes)

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err)
  res.status(500).json({ error: 'Unexpected server error.' })
})

app.listen(PORT, () => {
  console.log(`Insight Observer server listening on http://localhost:${PORT}`)
})
