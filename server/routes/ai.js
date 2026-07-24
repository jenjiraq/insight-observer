import { Router } from 'express'
import {
  analyzeReactions,
  interviewChat,
  generateFinalReport,
} from '../services/analysis.js'

const router = Router()

router.post('/analyze', async (req, res) => {
  try {
    const { images, video } = req.body || {}
    const result = await analyzeReactions({ images, video })
    return res.json(result)
  } catch (error) {
    const status =
      error.code === 'NO_IMAGES' || error.code === 'MISSING_API_KEY' ? 400 : 502
    return res.status(status).json({
      error: error.message || 'Visual analysis failed.',
    })
  }
})

router.post('/interview', async (req, res) => {
  try {
    const { messages, video, visualEvaluation, start } = req.body || {}
    const result = await interviewChat({
      messages,
      video,
      visualEvaluation,
      start: Boolean(start),
    })
    return res.json(result)
  } catch (error) {
    const status = error.code === 'MISSING_API_KEY' ? 400 : 502
    return res.status(status).json({
      error: error.message || 'Interview request failed.',
    })
  }
})

router.post('/report', async (req, res) => {
  try {
    const { video, visualEvaluation, chatHistory } = req.body || {}
    const result = await generateFinalReport({
      video,
      visualEvaluation,
      chatHistory,
    })
    return res.json(result)
  } catch (error) {
    const status = error.code === 'MISSING_API_KEY' ? 400 : 502
    return res.status(status).json({
      error: error.message || 'Final report generation failed.',
    })
  }
})

export default router
