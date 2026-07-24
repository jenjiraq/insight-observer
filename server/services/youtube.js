import { fetchTranscript } from 'youtube-transcript'
import { extractYouTubeVideoId, formatTimestamp } from '../utils/youtubeUrl.js'

/**
 * Fetch title, duration, and description via YouTube Innertube player API.
 * @param {string} videoId
 */
async function fetchVideoDetails(videoId) {
  const response = await fetch(
    'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20240101.00.00',
            hl: 'en',
            gl: 'US',
          },
        },
        videoId,
      }),
    },
  )

  if (!response.ok) {
    throw new Error(`YouTube player API returned ${response.status}`)
  }

  const data = await response.json()
  const details = data?.videoDetails

  if (!details?.title) {
    // Fallback: oEmbed (title only)
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
    )

    if (!oembedRes.ok) {
      throw new Error('Could not retrieve video metadata. Check that the URL is valid and public.')
    }

    const oembed = await oembedRes.json()
    return {
      title: oembed.title || 'Untitled video',
      durationSeconds: null,
      description: 'Description unavailable for this video.',
    }
  }

  return {
    title: details.title,
    durationSeconds: Number(details.lengthSeconds) || null,
    description: details.shortDescription || 'No description provided.',
  }
}

/**
 * Build a readable transcript string with timestamps.
 * @param {string} videoId
 */
async function fetchFormattedTranscript(videoId) {
  try {
    const segments = await fetchTranscript(videoId)

    if (!Array.isArray(segments) || segments.length === 0) {
      return {
        transcript:
          'No transcript/captions are available for this video. You can still observe reactions and continue the interview.',
        transcriptAvailable: false,
      }
    }

    const transcript = segments
      .map((segment) => {
        const offsetSec = Math.floor((Number(segment.offset) || 0) / 1000)
        return `[${formatTimestamp(offsetSec)}] ${segment.text}`
      })
      .join('\n')

    return { transcript, transcriptAvailable: true }
  } catch (error) {
    const message = error?.message || 'Transcript unavailable'
    return {
      transcript: `Transcript could not be loaded: ${message}. You can still continue with observation and analysis.`,
      transcriptAvailable: false,
    }
  }
}

/**
 * Load video metadata + transcript for a YouTube URL or ID.
 * @param {string} urlOrId
 */
export async function getYouTubeVideoData(urlOrId) {
  const videoId = extractYouTubeVideoId(urlOrId)

  if (!videoId) {
    const err = new Error(
      'Invalid YouTube URL. Paste a full youtube.com or youtu.be link (or an 11-character video ID).',
    )
    err.code = 'INVALID_URL'
    throw err
  }

  const [details, transcriptResult] = await Promise.all([
    fetchVideoDetails(videoId),
    fetchFormattedTranscript(videoId),
  ])

  return {
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    title: details.title,
    durationSeconds: details.durationSeconds,
    description: details.description,
    transcript: transcriptResult.transcript,
    transcriptAvailable: transcriptResult.transcriptAvailable,
  }
}
