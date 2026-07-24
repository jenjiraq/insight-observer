import { MessageCircleHeart, Send, Square, Loader2, AlertCircle } from 'lucide-react'
import './Interview.css'

function Interview({
  messages,
  draft,
  onDraftChange,
  onSend,
  onEnd,
  isActive,
  isSending,
  error,
  canStart,
}) {
  return (
    <section className="section-card interview">
      <div className="section-card__header">
        <span className="section-card__icon" aria-hidden="true">
          <MessageCircleHeart size={18} />
        </span>
        <div>
          <h2 className="section-card__title">Interview</h2>
          <p className="section-card__hint">
            AI asks one question at a time about likes, dislikes, and visible reactions
          </p>
        </div>
      </div>

      {!canStart && !isActive && messages.length === 0 ? (
        <p className="muted">Complete the visual evaluation first, then click Start Interview.</p>
      ) : null}

      <div className="interview__toolbar">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onEnd}
          disabled={!isActive || isSending}
        >
          <Square size={15} />
          End Chat
        </button>
      </div>

      <div className="interview__history" role="log" aria-live="polite">
        {messages.length === 0 && (
          <p className="muted interview__empty">
            Chat history will appear here after you start the interview.
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`interview__bubble interview__bubble--${message.role}`}
          >
            <span className="interview__role">
              {message.role === 'assistant' ? 'Interviewer' : 'You'}
            </span>
            <p>{message.text}</p>
          </div>
        ))}
        {isSending && (
          <div className="interview__typing">
            <Loader2 size={16} className="spin" />
            Thinking…
          </div>
        )}
      </div>

      {error ? (
        <div className="interview__error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      ) : null}

      <form
        className="interview__composer"
        onSubmit={(event) => {
          event.preventDefault()
          onSend()
        }}
      >
        <label className="field">
          <span className="field__label">Your message</span>
          <input
            className="field__input"
            type="text"
            placeholder={isActive ? 'Answer the question…' : 'Interview is not active'}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            disabled={!isActive || isSending}
          />
        </label>
        <button
          type="submit"
          className="btn btn--primary interview__send"
          disabled={!isActive || isSending || !draft.trim()}
        >
          {isSending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
          Send
        </button>
      </form>
    </section>
  )
}

export default Interview
