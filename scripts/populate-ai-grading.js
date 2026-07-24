import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const dataUrl =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AH/+P//Z'

async function post(urlPath, body) {
  const res = await fetch(`http://localhost:3001${urlPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`${urlPath} failed (${res.status}): ${data.error || text}`)
  }
  return data
}

async function main() {
  console.log('1) Fetch metadata...')
  const video = await post('/api/youtube/metadata', {
    url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
  })
  console.log('   ', video.title, video.durationSeconds)

  console.log('2) Analyze reactions...')
  const analysis = await post('/api/ai/analyze', {
    video: {
      title: video.title,
      description: video.description,
      transcript: video.transcript,
      durationSeconds: video.durationSeconds,
    },
    images: [
      { dataUrl, timestampSeconds: 2 },
      { dataUrl, timestampSeconds: 8 },
      { dataUrl, timestampSeconds: 15 },
    ],
  })
  console.log('   ', analysis.headline)

  console.log('3) Interview...')
  const start = await post('/api/ai/interview', {
    start: true,
    messages: [],
    video,
    visualEvaluation: analysis,
  })

  const messages = [
    { id: 'a1', role: 'assistant', text: start.reply },
    {
      id: 'u1',
      role: 'user',
      text: 'I liked how short and casual it felt, especially the elephants and the long trunks comment. I disliked that it ended so quickly.',
    },
  ]

  const turn = await post('/api/ai/interview', {
    start: false,
    messages,
    video,
    visualEvaluation: analysis,
  })

  messages.push({ id: 'a2', role: 'assistant', text: turn.reply })
  messages.push({
    id: 'u2',
    role: 'user',
    text: 'Around the trunk moment I smiled. Overall I felt amused and nostalgic.',
  })

  console.log('4) Final report...')
  const report = await post('/api/ai/report', {
    video,
    visualEvaluation: analysis,
    chatHistory: messages,
  })
  console.log('   ', report.overallSentiment?.slice(0, 80))

  const gradingDir = path.join(root, 'ai_grading')
  for (const name of [
    'video_metadata.json',
    'visual_evaluation.txt',
    'final_prompt.txt',
    'final_report.txt',
  ]) {
    const full = path.join(gradingDir, name)
    const exists = fs.existsSync(full)
    const size = exists ? fs.statSync(full).size : 0
    console.log(`${exists ? 'OK' : 'MISSING'} ${name} (${size} bytes)`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
