import { Clapperboard, AlertCircle, Loader2 } from 'lucide-react'
import { formatDurationLabel } from '../utils/youtube'
import './VideoMetadata.css'

function VideoMetadata({ metadata, status, errorMessage }) {
  const isLoading = status === 'loading'
  const hasError = status === 'error'
  const hasData = status === 'ready' && metadata

  return (
    <section className="section-card video-metadata">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <Clapperboard size={18} />
        </span>
        <div>
          <h2 className="section-card__title">Video Metadata</h2>
          <p className="section-card__hint">Title, timing, description, and transcript</p>
        </div>
      </div>

      {isLoading && (
        <div className="video-metadata__state" role="status">
          <Loader2 className="spin" size={22} />
          <p>Fetching video details…</p>
        </div>
      )}

      {hasError && (
        <div className="video-metadata__state video-metadata__state--error" role="alert">
          <AlertCircle size={22} />
          <p>{errorMessage || 'Something went wrong loading metadata.'}</p>
        </div>
      )}

      {!isLoading && !hasError && !hasData && (
        <div className="video-metadata__state">
          <p className="muted">Load a YouTube video to see metadata here.</p>
        </div>
      )}

      {hasData && (
        <div className="video-metadata__grid">
          <div className="video-metadata__item">
            <h3>Title</h3>
            <p>{metadata.title}</p>
          </div>

          <div className="video-metadata__item">
            <h3>Duration</h3>
            <p>
              <strong>{metadata.durationSeconds ?? '—'}</strong> seconds
              <span className="video-metadata__divider">·</span>
              {formatDurationLabel(metadata.durationSeconds)}
            </p>
          </div>

          <div className="video-metadata__item video-metadata__item--wide">
            <h3>Description</h3>
            <p className="video-metadata__scroll">{metadata.description}</p>
          </div>

          <div className="video-metadata__item video-metadata__item--wide">
            <h3>Transcript</h3>
            <p className="video-metadata__scroll video-metadata__transcript">
              {metadata.transcript}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export default VideoMetadata
