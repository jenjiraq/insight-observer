import OpenAI from 'openai'

export const MODEL = 'gpt-5.6-luna'

let client = null

export function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey || apiKey === 'your_openai_api_key_here') {
    const err = new Error(
      'OPENAI_API_KEY is missing. Add it to your .env file (see .env.example).',
    )
    err.code = 'MISSING_API_KEY'
    throw err
  }

  if (!client) {
    client = new OpenAI({ apiKey })
  }

  return client
}

/**
 * Extract JSON object from a model response that may include markdown fences.
 * @param {string} text
 */
export function parseJsonFromText(text) {
  if (!text) {
    throw new Error('Empty response from OpenAI')
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : text.trim()

  try {
    return JSON.parse(candidate)
  } catch {
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1))
    }
    throw new Error('Could not parse JSON from OpenAI response')
  }
}

/**
 * Normalize OpenAI / network errors into a safe client message.
 * @param {unknown} error
 */
export function getOpenAIErrorMessage(error) {
  if (!error) return 'OpenAI request failed.'

  if (error.code === 'MISSING_API_KEY') {
    return error.message
  }

  const status = error.status || error.response?.status
  const apiMessage =
    error.error?.message || error.message || 'OpenAI request failed.'

  if (status === 401) {
    return 'OpenAI authentication failed. Check that OPENAI_API_KEY is valid.'
  }

  if (status === 429) {
    return 'OpenAI rate limit reached. Please wait a moment and try again.'
  }

  if (status === 404 || /model/i.test(apiMessage)) {
    return `OpenAI model error (${MODEL}): ${apiMessage}`
  }

  return apiMessage
}
