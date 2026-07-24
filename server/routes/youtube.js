import { Router } from 'express'
import { getYouTubeVideoData } from '../services/youtube.js'
import { saveVideoMetadataArtifact } from '../utils/gradingArtifacts.js'

const router = Router()

router.post('/metadata', async (req, res) => {
  try {
    const { url } = req.body || {}

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Please provide a YouTube URL.' })
    }

    const data = await getYouTubeVideoData(url)
    await saveVideoMetadataArtifact(data)
    return res.json(data)
  } catch (error) {
    const status = error.code === 'INVALID_URL' ? 400 : 502
    return res.status(status).json({
      error: error.message || 'Failed to load YouTube video data.',
    })
  }
})

export default router
