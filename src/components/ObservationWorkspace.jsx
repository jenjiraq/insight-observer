import YouTube from 'react-youtube'
import { Camera, Play, Square, Video, Eye } from 'lucide-react'
import './ObservationWorkspace.css'

const WEBCAM_LABELS = {
  idle: { label: 'Not requested', tone: 'idle' },
  granted: { label: 'Granted', tone: 'ok' },
  denied: { label: 'Denied', tone: 'error' },
}

function ObservationWorkspace({
  videoId,
  onPlayerReady,
  onPlayerStateChange,
  webcamVideoRef,
  isObserving,
  webcamPermission,
  webcamError,
  capturedCount,
  maxCaptures = 20,
  onStart,
  onStop,
  statusMessage,
}) {
  const webcamStatus = WEBCAM_LABELS[webcamPermission] || WEBCAM_LABELS.idle

  return (
    <section className="section-card observation-workspace">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <Eye size={18} />
        </span>
        <div>
          <h2 className="section-card__title">Observation Workspace</h2>
          <p className="section-card__hint">
            Start observation, watch the video, and capture up to {maxCaptures} reaction images
          </p>
        </div>
      </div>

      <div className="observation-workspace__media">
        <div className="observation-workspace__panel">
          <div className="observation-workspace__panel-label">
            <Video size={16} />
            YouTube Player
          </div>
          {videoId ? (
            <div className="observation-workspace__player">
              <YouTube
                videoId={videoId}
                opts={{
                  width: '100%',
                  height: '100%',
                  playerVars: {
                    autoplay: 0,
                    rel: 0,
                    modestbranding: 1,
                  },
                }}
                onReady={onPlayerReady}
                onStateChange={onPlayerStateChange}
                className="observation-workspace__youtube"
                iframeClassName="observation-workspace__iframe"
              />
            </div>
          ) : (
            <div className="placeholder-box">
              <p className="placeholder-box__title">Player Preview</p>
              <p className="muted">Load a YouTube video to embed the player here.</p>
            </div>
          )}
        </div>

        <div className="observation-workspace__panel">
          <div className="observation-workspace__panel-label">
            <Camera size={16} />
            Webcam Preview
          </div>
          <div className="observation-workspace__webcam">
            <video
              ref={webcamVideoRef}
              className="observation-workspace__webcam-video"
              playsInline
              muted
              autoPlay
            />
            {webcamPermission !== 'granted' && (
              <div className="observation-workspace__webcam-overlay">
                <p className="placeholder-box__title">Camera Feed</p>
                <p className="muted">
                  {webcamError ||
                    'Click Start Observation to request webcam permission.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="observation-workspace__controls">
        <div className="observation-workspace__status">
          <span className="muted">Webcam permission</span>
          <span className={`status-pill status-pill--${webcamStatus.tone}`}>
            {webcamStatus.label}
          </span>
        </div>

        <div className="observation-workspace__counter" aria-live="polite">
          <span className="observation-workspace__counter-label">Captured images</span>
          <strong>
            {capturedCount} / {maxCaptures}
          </strong>
        </div>

        <div className="observation-workspace__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={onStart}
            disabled={isObserving || !videoId}
          >
            <Play size={16} />
            Start Observation
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onStop}
            disabled={!isObserving}
          >
            <Square size={16} />
            Stop Observation
          </button>
        </div>
      </div>

      {statusMessage ? (
        <p className="observation-workspace__message" role="status">
          {statusMessage}
        </p>
      ) : null}
    </section>
  )
}

export default ObservationWorkspace
