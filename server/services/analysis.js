import { formatTimestamp } from '../utils/youtubeUrl.js'
import {
  MODEL,
  getOpenAIClient,
  parseJsonFromText,
  getOpenAIErrorMessage,
} from './openai.js'
import {
  buildFinalSynthesisPrompt,
  saveFinalPromptArtifact,
  saveFinalReportArtifact,
  saveVisualEvaluationArtifact,
} from '../utils/gradingArtifacts.js'

/**
 * Analyze captured webcam reaction frames with video context.
 * @param {{
 *   images: Array<{ dataUrl: string, timestampSeconds: number }>,
 *   video: { title: string, description: string, transcript: string, durationSeconds?: number }
 * }} payload
 */
export async function analyzeReactions(payload) {
  const { images, video } = payload

  if (!Array.isArray(images) || images.length === 0) {
    const err = new Error('No captured images were provided for analysis.')
    err.code = 'NO_IMAGES'
    throw err
  }

  const openai = getOpenAIClient()

  const imageNotes = images
    .map((img, index) => {
      const ts = formatTimestamp(img.timestampSeconds)
      return `Image ${index + 1}: captured at video timestamp ${ts} (${img.timestampSeconds}s)`
    })
    .join('\n')

  const content = [
    {
      type: 'text',
      text: `You are Insight Observer, an expert at reading facial reactions while someone watches a YouTube video.

Analyze the viewer's webcam reaction images. Each image is labeled with the video timestamp when it was captured.

Video title: ${video?.title || 'Unknown'}
Video duration (seconds): ${video?.durationSeconds ?? 'unknown'}
Video description:
${video?.description || 'N/A'}

Transcript (may be incomplete):
${(video?.transcript || 'N/A').slice(0, 8000)}

Captured frames:
${imageNotes}

Return ONLY valid JSON with this shape:
{
  "headline": "short headline",
  "overallImpression": "2-4 sentences",
  "moments": [
    {
      "imageIndex": 0,
      "timestamp": "M:SS",
      "timestampSeconds": 0,
      "observation": "what the face/body language suggests in THIS specific captured image"
    }
  ],
  "likedSignals": "what visual cues suggest enjoyment",
  "dislikedSignals": "what visual cues suggest boredom, confusion, or dislike (or say none observed)",
  "summary": "clear closing summary"
}

Important:
- Create one moments entry for EACH captured image, in order.
- imageIndex must be the 0-based index of the captured image (Image 1 => 0, Image 2 => 1, ...).
- timestamp / timestampSeconds must match that image's capture time from the list above.
- Be specific and readable.`,
    },
  ]

  // Attach up to 20 images (already capped client-side)
  for (const image of images.slice(0, 20)) {
    content.push({
      type: 'image_url',
      image_url: {
        url: image.dataUrl,
        detail: 'low',
      },
    })
  }

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You analyze webcam reaction images for a student research app. Respond with JSON only.',
        },
        { role: 'user', content },
      ],
    })

    const text = completion.choices?.[0]?.message?.content || ''
    const parsed = parseJsonFromText(text)

    const result = {
      headline: parsed.headline || 'Visual reaction analysis',
      overallImpression: parsed.overallImpression || '',
      moments: Array.isArray(parsed.moments) ? parsed.moments : [],
      likedSignals: parsed.likedSignals || '',
      dislikedSignals: parsed.dislikedSignals || '',
      summary: parsed.summary || '',
      rawText: text,
      model: MODEL,
    }

    await saveVisualEvaluationArtifact(result)
    return result
  } catch (error) {
    const err = new Error(getOpenAIErrorMessage(error))
    err.code = 'OPENAI_ERROR'
    throw err
  }
}

/**
 * Interview chatbot turn — asks one question at a time.
 */
export async function interviewChat({
  messages,
  video,
  visualEvaluation,
  start = false,
}) {
  const openai = getOpenAIClient()

  const systemPrompt = `You are Insight Observer's interview chatbot.
Your job is to interview the viewer about the YouTube video they watched.

Rules:
- Ask exactly ONE question at a time.
- Remember and reference the user's previous answers.
- Ask what they liked and disliked about the video over the course of the interview.
- Use the video title, description, transcript, and visual evaluation as context.
- When relevant, refer to visible reactions and timestamps from the visual evaluation.
- Be warm, clear, and concise.
- Do not ask multiple questions in one message.

Video title: ${video?.title || 'Unknown'}
Description: ${(video?.description || 'N/A').slice(0, 2000)}
Transcript excerpt: ${(video?.transcript || 'N/A').slice(0, 4000)}

Visual evaluation JSON:
${JSON.stringify(visualEvaluation || {}, null, 2).slice(0, 6000)}`

  const chatMessages = [{ role: 'system', content: systemPrompt }]

  if (start || !messages?.length) {
    chatMessages.push({
      role: 'user',
      content:
        'Start the interview now. Greet briefly and ask your first single question about their reaction to the video.',
    })
  } else {
    for (const message of messages) {
      if (message.role === 'user' || message.role === 'assistant') {
        chatMessages.push({
          role: message.role,
          content: message.text || message.content || '',
        })
      }
    }
  }

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: chatMessages,
    })

    const reply = completion.choices?.[0]?.message?.content?.trim()
    if (!reply) {
      throw new Error('Empty interview response from OpenAI')
    }

    return { reply, model: MODEL }
  } catch (error) {
    const err = new Error(getOpenAIErrorMessage(error))
    err.code = 'OPENAI_ERROR'
    throw err
  }
}

/**
 * Generate final sentiment report after End Chat.
 */
export async function generateFinalReport({ video, visualEvaluation, chatHistory }) {
  const openai = getOpenAIClient()

  const prompt = buildFinalSynthesisPrompt({
    video,
    visualEvaluation,
    chatHistory,
  })

  // Exact Final Synthesis prompt for ai_grading/
  await saveFinalPromptArtifact(prompt)

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You write clear sentiment reports. Respond with JSON only.',
        },
        { role: 'user', content: prompt },
      ],
    })

    const text = completion.choices?.[0]?.message?.content || ''
    const parsed = parseJsonFromText(text)

    const result = {
      overallSentiment: parsed.overallSentiment || '',
      videoSummary: parsed.videoSummary || '',
      videoKeyFinding: parsed.videoKeyFinding || '',
      visualSummary: parsed.visualSummary || '',
      visualKeyFinding: parsed.visualKeyFinding || '',
      chatSummary: parsed.chatSummary || '',
      chatKeyFinding: parsed.chatKeyFinding || '',
      liked: parsed.liked || '',
      disliked: parsed.disliked || '',
      importantReactionMoments: parsed.importantReactionMoments || '',
      feelingSummary: parsed.feelingSummary || parsed.finalSummary || '',
      feelingKeyFinding: parsed.feelingKeyFinding || '',
      finalSummary: parsed.finalSummary || '',
      recommendation: parsed.recommendation || '',
      recommendationKeyFinding: parsed.recommendationKeyFinding || '',
      strongReactionImageIndexes: Array.isArray(parsed.strongReactionImageIndexes)
        ? parsed.strongReactionImageIndexes
        : [],
      strongReactionNotes: Array.isArray(parsed.strongReactionNotes)
        ? parsed.strongReactionNotes
        : [],
      model: MODEL,
    }

    await saveFinalReportArtifact(result)
    return result
  } catch (error) {
    const err = new Error(getOpenAIErrorMessage(error))
    err.code = 'OPENAI_ERROR'
    throw err
  }
}
