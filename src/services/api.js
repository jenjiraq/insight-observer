async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return data
}

export function fetchVideoMetadata(url) {
  return request('/api/youtube/metadata', {
    method: 'POST',
    body: JSON.stringify({ url }),
  })
}

export function analyzeReactions(payload) {
  return request('/api/ai/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function sendInterviewMessage(payload) {
  return request('/api/ai/interview', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function generateReport(payload) {
  return request('/api/ai/report', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
