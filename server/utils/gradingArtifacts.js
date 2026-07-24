import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const AI_GRADING_DIR = path.resolve(__dirname, '../../ai_grading')

/** Exact files required for grading submissions (text/JSON only). */
export const AI_GRADING_FILES = [
  'final_prompt.txt',
  'visual_evaluation.txt',
  'video_metadata.json',
  'final_report.txt',
]

async function ensureDir() {
  await fs.mkdir(AI_GRADING_DIR, { recursive: true })
}

/**
 * Keep ai_grading/ limited to the four required text/JSON artifacts.
 * Removes webcam images and any other non-allowed files.
 */
export async function pruneAiGradingDir() {
  await ensureDir()
  const entries = await fs.readdir(AI_GRADING_DIR, { withFileTypes: true })
  const allowed = new Set(AI_GRADING_FILES)

  await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(AI_GRADING_DIR, entry.name)
      if (entry.isDirectory() || !allowed.has(entry.name)) {
        await fs.rm(fullPath, { recursive: true, force: true })
      }
    }),
  )
}

async function writeFile(filename, contents) {
  if (!AI_GRADING_FILES.includes(filename)) {
    throw new Error(`Refusing to write non-grading file: ${filename}`)
  }

  await ensureDir()
  const filePath = path.join(AI_GRADING_DIR, filename)
  await fs.writeFile(filePath, contents, 'utf8')
  await pruneAiGradingDir()
  return filePath
}

/**
 * Save video_metadata.json with the required grading keys only.
 */
export async function saveVideoMetadataArtifact(video) {
  const payload = {
    title: video?.title || '',
    duration_seconds:
      video?.durationSeconds == null ? null : Number(video.durationSeconds),
    description: video?.description || '',
    transcript: video?.transcript || '',
  }

  await writeFile('video_metadata.json', `${JSON.stringify(payload, null, 2)}\n`)
  return payload
}

/**
 * Save visual_evaluation.txt as readable text from the analysis result.
 */
export async function saveVisualEvaluationArtifact(analysis) {
  const moments = Array.isArray(analysis?.moments)
    ? analysis.moments
        .map((moment, index) => {
          const stamp = moment.timestamp || `${moment.timestampSeconds ?? '?'}s`
          return `${index + 1}. [${stamp}] ${moment.observation || ''}`
        })
        .join('\n')
    : ''

  const text = [
    analysis?.headline || 'Visual Evaluation',
    '',
    analysis?.overallImpression || '',
    '',
    'Reaction moments:',
    moments || '(none)',
    '',
    `Liked signals: ${analysis?.likedSignals || ''}`,
    `Disliked signals: ${analysis?.dislikedSignals || ''}`,
    '',
    'Summary:',
    analysis?.summary || '',
  ]
    .join('\n')
    .trim()

  await writeFile('visual_evaluation.txt', `${text}\n`)
  return text
}

/**
 * Strip non-text/heavy fields before embedding visual evaluation in the final prompt.
 */
export function sanitizeVisualEvaluationForPrompt(visualEvaluation) {
  if (!visualEvaluation || typeof visualEvaluation !== 'object') {
    return {}
  }

  return {
    headline: visualEvaluation.headline || '',
    overallImpression: visualEvaluation.overallImpression || '',
    moments: Array.isArray(visualEvaluation.moments)
      ? visualEvaluation.moments.map((moment) => ({
          imageIndex: moment.imageIndex,
          timestamp: moment.timestamp,
          timestampSeconds: moment.timestampSeconds,
          observation: moment.observation,
        }))
      : [],
    likedSignals: visualEvaluation.likedSignals || '',
    dislikedSignals: visualEvaluation.dislikedSignals || '',
    summary: visualEvaluation.summary || '',
  }
}

/**
 * Build the exact Final Synthesis prompt (metadata + visual evaluation + chat history).
 */
export function buildFinalSynthesisPrompt({ video, visualEvaluation, chatHistory }) {
  const historyText = (chatHistory || [])
    .map(
      (m) =>
        `${m.role === 'assistant' ? 'Interviewer' : 'Viewer'}: ${m.text || m.content || ''}`,
    )
    .join('\n')

  const metadata = {
    title: video?.title || '',
    duration_seconds:
      video?.durationSeconds == null ? null : Number(video.durationSeconds),
    description: video?.description || '',
    transcript: video?.transcript || '',
  }

  const visual = sanitizeVisualEvaluationForPrompt(visualEvaluation)

  return `Create a final sentiment report for a viewer who watched a YouTube video and completed a reaction interview.

YouTube metadata:
${JSON.stringify(metadata, null, 2)}

Visual evaluation:
${JSON.stringify(visual, null, 2)}

Full chat history:
${historyText || '(no chat messages)'}

Return ONLY valid JSON:
{
  "overallSentiment": "one short sentiment line",
  "videoSummary": "1-2 sentence summary of the video",
  "videoKeyFinding": "one highlighted key finding about the video",
  "visualSummary": "1-2 sentence summary of the visual evaluation",
  "visualKeyFinding": "one highlighted visual key finding",
  "chatSummary": "1-2 sentence summary of the interview chat",
  "chatKeyFinding": "one highlighted chat key finding",
  "liked": "...",
  "disliked": "...",
  "importantReactionMoments": "...",
  "feelingSummary": "a warm written summary of how the user felt",
  "feelingKeyFinding": "one highlighted feeling key finding",
  "finalSummary": "short closing recap",
  "recommendation": "one practical friendly recommendation",
  "recommendationKeyFinding": "one highlighted recommendation takeaway",
  "strongReactionImageIndexes": [0, 2],
  "strongReactionNotes": ["why that capture shows a strong reaction", "why the next one matters"]
}

Rules:
- Keep each summary concise and highlight only the most important finding per section.
- strongReactionImageIndexes must reference 0-based indexes from the visual evaluation moments/imageIndex values when available.
- Prefer images with clear smiles, surprise, amusement, dislike, or other strong visible reactions.
- Be specific, readable, and grounded in the provided evidence.`
}

export async function saveFinalPromptArtifact(prompt) {
  await writeFile('final_prompt.txt', `${prompt}\n`)
  return prompt
}

/**
 * Save final_report.txt as the report text displayed in the app after End Chat.
 */
export async function saveFinalReportArtifact(report) {
  const text = [
    'Insight Observer Final Report',
    '',
    'Overall sentiment',
    report?.overallSentiment || '',
    '',
    'Video Metadata',
    'Summary:',
    report?.videoSummary || '',
    'Key finding:',
    report?.videoKeyFinding || '',
    '',
    'Visual Evaluation',
    'Summary:',
    report?.visualSummary || '',
    'Key finding:',
    report?.visualKeyFinding || report?.importantReactionMoments || '',
    '',
    'Chat History',
    'Summary:',
    report?.chatSummary || '',
    'Key finding:',
    report?.chatKeyFinding || '',
    'Liked:',
    report?.liked || '',
    'Disliked:',
    report?.disliked || '',
    '',
    'How the User Felt',
    report?.feelingSummary || report?.finalSummary || '',
    'Key finding:',
    report?.feelingKeyFinding || report?.overallSentiment || '',
    '',
    'Recommendation',
    report?.recommendation || '',
    'Key finding:',
    report?.recommendationKeyFinding || '',
    '',
    'Important reaction moments',
    report?.importantReactionMoments || '',
    '',
    'Final summary',
    report?.finalSummary || '',
  ]
    .join('\n')
    .trim()

  await writeFile('final_report.txt', `${text}\n`)
  return text
}
