import {
  FileHeart,
  Loader2,
  AlertCircle,
  Clapperboard,
  Sparkles,
  MessagesSquare,
  HeartHandshake,
  Lightbulb,
  Quote,
  Star,
  Camera,
} from 'lucide-react'
import { formatDurationLabel } from '../utils/youtube'
import {
  getStrongReactionFrames,
  summarizeText,
} from '../utils/reportHighlights'
import './FinalReport.css'

function KeyFinding({ children }) {
  if (!children) return null
  return (
    <div className="final-report__key-finding">
      <Star size={14} />
      <div>
        <span>Key finding</span>
        <p>{children}</p>
      </div>
    </div>
  )
}

function FinalReport({
  report,
  video,
  analysis,
  captures = [],
  chatHistory = [],
  isGenerating,
  error,
}) {
  const hasReport = Boolean(report)
  const strongFrames = getStrongReactionFrames({
    captures,
    analysis,
    report,
    max: 4,
  })

  const videoSummary =
    report?.videoSummary ||
    summarizeText(
      `${video?.title || 'This video'}${
        video?.durationSeconds != null ? ` (${video.durationSeconds}s)` : ''
      }: ${video?.description || ''}`,
      180,
    )

  const visualSummary =
    report?.visualSummary ||
    summarizeText(
      analysis?.summary || analysis?.overallImpression || analysis?.headline || '',
      180,
    )

  const chatSummary =
    report?.chatSummary ||
    summarizeText(
      [
        report?.liked ? `Liked: ${report.liked}` : '',
        report?.disliked ? `Disliked: ${report.disliked}` : '',
      ]
        .filter(Boolean)
        .join(' '),
      180,
    )

  const feelingSummary =
    report?.feelingSummary || report?.finalSummary || ''

  return (
    <section className="section-card final-report">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <FileHeart size={18} />
        </span>
        <div>
          <h2 className="section-card__title">Final Report</h2>
          <p className="section-card__hint">
            Summarized highlights, key findings, and strongest reaction captures
          </p>
        </div>
      </div>

      {isGenerating && (
        <div className="final-report__loading" role="status">
          <Loader2 size={22} className="spin" />
          <p>Spinning up your sparkly final report…</p>
        </div>
      )}

      {!isGenerating && error && (
        <div className="final-report__error" role="alert">
          <AlertCircle size={18} />
          <p>{error}</p>
        </div>
      )}

      {!isGenerating && !error && !hasReport && (
        <p className="muted">
          End the interview chat to unlock this fun full-session report.
        </p>
      )}

      {!isGenerating && hasReport && (
        <article className="final-report__story">
          <header className="final-report__hero">
            <p className="final-report__kicker">Insight Observer Recap</p>
            <h3>{video?.title || 'Session Report'}</h3>
            <p className="final-report__hero-text">
              {report.overallSentiment || 'A cozy look at how this video landed.'}
            </p>
          </header>

          <section className="final-report__panel final-report__panel--metadata">
            <div className="final-report__panel-title">
              <Clapperboard size={18} />
              <h4>Video Metadata</h4>
            </div>
            <p className="final-report__section-summary">{videoSummary}</p>
            <KeyFinding>
              {report.videoKeyFinding ||
                `${video?.title || 'Video'} · ${
                  video?.durationSeconds ?? '—'
                }s · ${formatDurationLabel(video?.durationSeconds)}`}
            </KeyFinding>
            <div className="final-report__meta-pills">
              <span>{video?.title || 'Untitled'}</span>
              <span>
                {video?.durationSeconds ?? '—'} sec
                {video?.durationSeconds != null
                  ? ` · ${formatDurationLabel(video.durationSeconds)}`
                  : ''}
              </span>
              <span>
                {video?.transcriptAvailable === false
                  ? 'Transcript unavailable'
                  : 'Transcript ready'}
              </span>
            </div>
          </section>

          <section className="final-report__panel final-report__panel--visual">
            <div className="final-report__panel-title">
              <Sparkles size={18} />
              <h4>Visual Evaluation</h4>
            </div>
            <p className="final-report__section-summary">
              {visualSummary || 'No visual evaluation summary available.'}
            </p>
            <KeyFinding>
              {report.visualKeyFinding ||
                report.importantReactionMoments ||
                analysis?.headline ||
                'No standout visual finding recorded.'}
            </KeyFinding>

            <div className="final-report__panel-title final-report__panel-title--sub">
              <Camera size={16} />
              <h4>Strong Reaction Captures</h4>
            </div>

            {strongFrames.length === 0 ? (
              <p className="muted">No captured reaction images available.</p>
            ) : (
              <div className="final-report__strong-grid">
                {strongFrames.map((frame) => (
                  <figure key={frame.key} className="final-report__strong-card">
                    <div className="final-report__strong-media">
                      <img
                        src={frame.capture.dataUrl}
                        alt={`Strong reaction at ${frame.timestamp}`}
                      />
                      <span className="final-report__strong-badge">
                        {frame.strengthLabel}
                      </span>
                    </div>
                    <figcaption>
                      <strong>
                        Capture {frame.index + 1} · {frame.timestamp}
                      </strong>
                      <span>{frame.note}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section className="final-report__panel final-report__panel--chat">
            <div className="final-report__panel-title">
              <MessagesSquare size={18} />
              <h4>Chat History</h4>
            </div>
            <p className="final-report__section-summary">
              {chatSummary ||
                (chatHistory.length
                  ? `Interview covered ${chatHistory.length} messages about likes, dislikes, and reactions.`
                  : 'No interview messages were recorded.')}
            </p>
            <KeyFinding>
              {report.chatKeyFinding ||
                report.liked ||
                'Viewer answers highlighted personal likes and dislikes.'}
            </KeyFinding>

            {chatHistory.length > 0 ? (
              <div className="final-report__chat final-report__chat--compact">
                {chatHistory.slice(-6).map((message) => (
                  <div
                    key={message.id || `${message.role}-${message.text?.slice(0, 12)}`}
                    className={`final-report__chat-bubble final-report__chat-bubble--${message.role}`}
                  >
                    <span>
                      {message.role === 'assistant' ? 'Interviewer' : 'You'}
                    </span>
                    <p>{summarizeText(message.text, 140)}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {(report.liked || report.disliked) && (
              <div className="final-report__like-dislike">
                {report.liked ? (
                  <div>
                    <strong>Liked</strong>
                    <p>{report.liked}</p>
                  </div>
                ) : null}
                {report.disliked ? (
                  <div>
                    <strong>Disliked</strong>
                    <p>{report.disliked}</p>
                  </div>
                ) : null}
              </div>
            )}
          </section>

          <section className="final-report__panel final-report__panel--feeling">
            <div className="final-report__panel-title">
              <HeartHandshake size={18} />
              <h4>How the User Felt</h4>
            </div>
            <div className="final-report__quote">
              <Quote size={22} className="final-report__quote-icon" />
              <p>
                {feelingSummary || 'The session did not produce a feeling summary.'}
              </p>
            </div>
            <KeyFinding>
              {report.feelingKeyFinding ||
                report.overallSentiment ||
                'Feeling tone captured in the summary above.'}
            </KeyFinding>
          </section>

          <section className="final-report__panel final-report__panel--recommendation">
            <div className="final-report__panel-title">
              <Lightbulb size={18} />
              <h4>Recommendation</h4>
            </div>
            <p className="final-report__recommendation">
              {report.recommendation ||
                'Keep exploring short, emotionally clear videos and notice which moments make you light up.'}
            </p>
            <KeyFinding>
              {report.recommendationKeyFinding ||
                'Use the strongest reaction moments as clues for future video choices.'}
            </KeyFinding>
          </section>
        </article>
      )}
    </section>
  )
}

export default FinalReport
