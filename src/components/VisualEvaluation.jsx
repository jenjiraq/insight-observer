import { formatTimestamp } from '../utils/youtube'
import { Sparkles, Loader2, AlertCircle } from 'lucide-react'
import './VisualEvaluation.css'

/**
 * Pair each AI moment with the best matching capture image.
 */
function buildMomentRows(moments, captures) {
  const list = Array.isArray(moments) ? moments : []
  const caps = Array.isArray(captures) ? captures : []

  if (list.length === 0 && caps.length > 0) {
    return caps.map((capture, index) => ({
      key: `capture-${index}`,
      index,
      capture,
      moment: {
        timestamp: formatTimestamp(capture.timestampSeconds),
        timestampSeconds: capture.timestampSeconds,
        observation: 'Waiting for analysis for this capture…',
      },
    }))
  }

  return list.map((moment, index) => {
    let capture = null

    if (
      Number.isInteger(moment.imageIndex) &&
      moment.imageIndex >= 0 &&
      moment.imageIndex < caps.length
    ) {
      capture = caps[moment.imageIndex]
    } else if (typeof moment.timestampSeconds === 'number' && caps.length > 0) {
      capture = caps.reduce((best, candidate) => {
        if (!best) return candidate
        const bestDiff = Math.abs(best.timestampSeconds - moment.timestampSeconds)
        const nextDiff = Math.abs(candidate.timestampSeconds - moment.timestampSeconds)
        return nextDiff < bestDiff ? candidate : best
      }, null)
    } else if (caps[index]) {
      capture = caps[index]
    }

    return {
      key: `moment-${index}-${moment.timestampSeconds ?? moment.timestamp ?? index}`,
      index,
      capture,
      moment,
    }
  })
}

function VisualEvaluation({
  analysis,
  captures = [],
  isAnalyzing,
  error,
  onAnalyze,
  canAnalyze,
  showStartInterview,
  onStartInterview,
  interviewDisabled,
}) {
  const rows = buildMomentRows(analysis?.moments, captures)

  return (
    <section className="section-card visual-evaluation">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <Sparkles size={18} />
        </span>
        <div>
          <h2 className="section-card__title">Visual Evaluation</h2>
          <p className="section-card__hint">
            Captured reaction images matched with AI analysis at each timestamp
          </p>
        </div>
      </div>

      <div className="visual-evaluation__actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={onAnalyze}
          disabled={isAnalyzing || !canAnalyze}
        >
          {isAnalyzing ? <Loader2 size={18} className="spin" /> : <Sparkles size={16} />}
          Analyze Reactions
        </button>

        {showStartInterview ? (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onStartInterview}
            disabled={interviewDisabled}
          >
            Start Interview
          </button>
        ) : null}
      </div>

      {captures.length > 0 && !analysis && !isAnalyzing && !error ? (
        <div className="visual-evaluation__capture-strip" aria-label="Captured observation images">
          <h4>Captured images ({captures.length})</h4>
          <div className="visual-evaluation__thumbs">
            {captures.map((capture, index) => (
              <figure key={`thumb-${index}`} className="visual-evaluation__thumb">
                <img
                  src={capture.dataUrl}
                  alt={`Capture ${index + 1} at ${formatTimestamp(capture.timestampSeconds)}`}
                />
                <figcaption>{formatTimestamp(capture.timestampSeconds)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : null}

      <div className="visual-evaluation__output" aria-live="polite">
        {isAnalyzing && (
          <div className="visual-evaluation__loading">
            <Loader2 size={22} className="spin" />
            <p>Sending captured reactions to OpenAI…</p>
          </div>
        )}

        {!isAnalyzing && error && (
          <div className="visual-evaluation__error" role="alert">
            <AlertCircle size={18} />
            <p>{error}</p>
          </div>
        )}

        {!isAnalyzing && !error && !analysis && captures.length === 0 && (
          <p className="muted">
            Capture reactions while watching. When the video ends, analysis starts automatically.
            You can also click Analyze Reactions manually.
          </p>
        )}

        {!isAnalyzing && analysis && (
          <article className="visual-evaluation__result">
            <h3>{analysis.headline}</h3>
            {analysis.overallImpression ? <p>{analysis.overallImpression}</p> : null}

            <div className="visual-evaluation__moments">
              <h4>Reaction moments</h4>
              {rows.length === 0 ? (
                <p className="muted">No reaction moments were returned.</p>
              ) : (
                <ul className="visual-evaluation__moment-list">
                  {rows.map(({ key, index, capture, moment }) => {
                    const stamp =
                      moment.timestamp ||
                      (typeof moment.timestampSeconds === 'number'
                        ? formatTimestamp(moment.timestampSeconds)
                        : capture
                          ? formatTimestamp(capture.timestampSeconds)
                          : '—')

                    return (
                      <li key={key} className="visual-evaluation__moment-card">
                        <div className="visual-evaluation__moment-media">
                          {capture?.dataUrl ? (
                            <img
                              src={capture.dataUrl}
                              alt={`Observation capture ${index + 1} at ${stamp}`}
                            />
                          ) : (
                            <div className="visual-evaluation__moment-missing">
                              No matching capture
                            </div>
                          )}
                        </div>
                        <div className="visual-evaluation__moment-copy">
                          <div className="visual-evaluation__moment-meta">
                            <span className="visual-evaluation__moment-badge">
                              Capture {index + 1}
                            </span>
                            <strong>{stamp}</strong>
                          </div>
                          <p>{moment.observation}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {analysis.likedSignals ? (
              <p>
                <strong>Liked signals:</strong> {analysis.likedSignals}
              </p>
            ) : null}

            {analysis.dislikedSignals ? (
              <p>
                <strong>Disliked signals:</strong> {analysis.dislikedSignals}
              </p>
            ) : null}

            {analysis.summary ? (
              <p className="visual-evaluation__summary">{analysis.summary}</p>
            ) : null}
          </article>
        )}
      </div>
    </section>
  )
}

export default VisualEvaluation
