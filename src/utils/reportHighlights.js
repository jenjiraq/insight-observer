/**
 * Helpers for pairing captures with strong reaction moments in the final report.
 */
import { formatTimestamp } from './youtube'

const STRONG_REACTION_PATTERN =
  /\b(smile|smiling|laugh|grin|surprise|surprised|shock|delight|delightful|excited|excitement|joy|happy|amused|amusement|tear|cry|frown|disgust|anger|wow|lean|wide.?eye|raised brow|eyebrow|intense|strong|peak|emotional|nostalg)/i

const WEAK_REACTION_PATTERN =
  /\b(no visible|not visible|cannot|can't|insufficient|neutral|blank|none observed|no discernible|unavailable|unclear)\b/i

function findCaptureForMoment(moment, captures, fallbackIndex) {
  const caps = Array.isArray(captures) ? captures : []
  if (!caps.length) return { capture: null, index: -1 }

  if (
    Number.isInteger(moment?.imageIndex) &&
    moment.imageIndex >= 0 &&
    moment.imageIndex < caps.length
  ) {
    return { capture: caps[moment.imageIndex], index: moment.imageIndex }
  }

  if (typeof moment?.timestampSeconds === 'number') {
    let bestIndex = 0
    let bestDiff = Number.POSITIVE_INFINITY
    caps.forEach((cap, index) => {
      const diff = Math.abs((cap.timestampSeconds || 0) - moment.timestampSeconds)
      if (diff < bestDiff) {
        bestDiff = diff
        bestIndex = index
      }
    })
    return { capture: caps[bestIndex], index: bestIndex }
  }

  if (fallbackIndex >= 0 && fallbackIndex < caps.length) {
    return { capture: caps[fallbackIndex], index: fallbackIndex }
  }

  return { capture: null, index: -1 }
}

function scoreMoment(moment) {
  const text = `${moment?.observation || ''} ${moment?.strength || ''}`
  if (WEAK_REACTION_PATTERN.test(text)) return 0
  if (STRONG_REACTION_PATTERN.test(text)) return 3
  if (/reaction|expression|engaged|curious|interest/i.test(text)) return 1
  return 0.5
}

/**
 * Pick the strongest reaction captures to feature in the final report.
 */
export function getStrongReactionFrames({
  captures = [],
  analysis,
  report,
  max = 4,
}) {
  const caps = Array.isArray(captures) ? captures : []
  if (!caps.length) return []

  const preferredIndexes = Array.isArray(report?.strongReactionImageIndexes)
    ? report.strongReactionImageIndexes.filter(
        (index) => Number.isInteger(index) && index >= 0 && index < caps.length,
      )
    : []

  if (preferredIndexes.length > 0) {
    return preferredIndexes.slice(0, max).map((index, order) => {
      const moment =
        analysis?.moments?.find((item) => item.imageIndex === index) ||
        analysis?.moments?.[index] ||
        null
      return {
        key: `strong-${index}`,
        index,
        capture: caps[index],
        timestamp: formatTimestamp(caps[index].timestampSeconds),
        note:
          report?.strongReactionNotes?.[order] ||
          moment?.observation ||
          'Marked as a strong reaction moment.',
        strengthLabel: 'Strong reaction',
      }
    })
  }

  const moments = Array.isArray(analysis?.moments) ? analysis.moments : []
  const ranked = moments
    .map((moment, momentIndex) => {
      const { capture, index } = findCaptureForMoment(moment, caps, momentIndex)
      return {
        moment,
        capture,
        index,
        score: scoreMoment(moment),
      }
    })
    .filter((row) => row.capture && row.score > 0)
    .sort((a, b) => b.score - a.score)

  const unique = []
  const seen = new Set()
  for (const row of ranked) {
    if (seen.has(row.index)) continue
    seen.add(row.index)
    unique.push({
      key: `strong-${row.index}`,
      index: row.index,
      capture: row.capture,
      timestamp:
        row.moment?.timestamp || formatTimestamp(row.capture.timestampSeconds),
      note: row.moment?.observation || 'Notable reaction capture.',
      strengthLabel: row.score >= 3 ? 'Strong reaction' : 'Notable reaction',
    })
    if (unique.length >= max) break
  }

  // Fallback: if scoring found nothing useful, show first few captures
  if (unique.length === 0) {
    return caps.slice(0, Math.min(max, caps.length)).map((capture, index) => ({
      key: `fallback-${index}`,
      index,
      capture,
      timestamp: formatTimestamp(capture.timestampSeconds),
      note: 'Captured during observation.',
      strengthLabel: 'Capture',
    }))
  }

  return unique
}

export function summarizeText(text, maxLength = 160) {
  if (!text) return ''
  const cleaned = String(text).replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLength) return cleaned
  return `${cleaned.slice(0, maxLength - 1).trim()}…`
}
