import { Link2, Loader2 } from 'lucide-react'
import './YouTubeSetup.css'

function YouTubeSetup({
  youtubeUrl,
  onUrlChange,
  onLoadVideo,
  validationMessage,
  isLoading,
}) {
  return (
    <section className="section-card youtube-setup">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <Link2 size={18} />
        </span>
        <div>
          <h2 className="section-card__title">YouTube Setup</h2>
          <p className="section-card__hint">Paste a YouTube link to begin analysis</p>
        </div>
      </div>

      <div className="youtube-setup__row">
        <label className="field">
          <span className="field__label">YouTube URL</span>
          <input
            className="field__input"
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            value={youtubeUrl}
            onChange={(event) => onUrlChange(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn btn--primary youtube-setup__button"
          onClick={onLoadVideo}
          disabled={isLoading}
        >
          {isLoading ? <Loader2 size={18} className="spin" /> : null}
          Load Video
        </button>
      </div>

      <div
        className={`youtube-setup__validation ${validationMessage ? 'is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {validationMessage || 'Validation messages will appear here.'}
      </div>
    </section>
  )
}

export default YouTubeSetup
