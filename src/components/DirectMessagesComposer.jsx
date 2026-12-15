import { useCallback, useState } from 'react'
import StandardEmojiPicker from './StandardEmojiPicker'
import { isCapacitorNative } from '../lib/mobile-runtime'
import { useDismissiblePopover } from '../hooks/useDismissiblePopover'

export default function DirectMessagesComposer({
  replyTo,
  dispatchConvUi,
  onFile,
  onPickFromMobileDevice,
  dmComposerInputRef,
  text,
  setText,
  selectedConversationId,
  selectedConversation,
  onComposerChange,
  composerHistoryMatches,
  composerHistorySafeIndex,
  composerHighlightId,
  scrollComposerHighlight,
  sendMessage,
  uploading,
  t,
}) {
  const [attachOpen, setAttachOpen] = useState(false)
  const closeAttach = useCallback(() => setAttachOpen(false), [])
  const attachRef = useDismissiblePopover(attachOpen, closeAttach)
  const native = isCapacitorNative()

  function resizeComposer(el) {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(120, Math.max(40, el.scrollHeight))}px`
  }

  return (
    <footer className="composer composer--unified">
      {replyTo && (
        <div className="reply-context-bar">
          <div className="reply-context-text">
            <span className="reply-context-label">{t('chat.replyingToBar', { name: replyTo.username })}</span>
            {replyTo.snippet ? <p className="reply-context-snippet">{replyTo.snippet}</p> : null}
          </div>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => dispatchConvUi({ type: 'clear-reply' })}
            aria-label={t('chat.cancelReplyAria')}
          >
            ✕
          </button>
        </div>
      )}
      <div className="composer-row">
        <div className="composer-attach" ref={attachRef}>
          <button
            type="button"
            className="btn ghost small composer-plus-btn"
            onClick={() => setAttachOpen((v) => !v)}
            disabled={!selectedConversationId || uploading}
            aria-expanded={attachOpen}
            aria-haspopup="menu"
            title={t('chat.attachMenu', { defaultValue: 'Attach' })}
            aria-label={t('chat.attachMenu', { defaultValue: 'Attach' })}
          >
            +
          </button>
          {attachOpen ? (
            <div className="composer-attach-menu" role="menu">
              <label className="composer-attach-item" role="menuitem">
                <input
                  id="dm-composer-attachment"
                  name="attachment"
                  type="file"
                  accept="image/*"
                  hidden
                  aria-label={t('chat.attachImage', { defaultValue: 'Attach image' })}
                  onChange={(e) => {
                    closeAttach()
                    onFile?.(e)
                  }}
                  disabled={!selectedConversationId || uploading}
                />
                <span aria-hidden="true">📎</span>
                <span>{t('chat.attachImage', { defaultValue: 'Image' })}</span>
              </label>
              {native ? (
                <button
                  type="button"
                  className="composer-attach-item"
                  role="menuitem"
                  onClick={() => {
                    closeAttach()
                    onPickFromMobileDevice?.()
                  }}
                  disabled={!selectedConversationId || uploading}
                >
                  <span aria-hidden="true">📷</span>
                  <span>{t('dm.attachFromDevice', { defaultValue: 'Camera / device' })}</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <StandardEmojiPicker
          inputRef={dmComposerInputRef}
          text={text}
          setText={setText}
          disabled={!selectedConversationId}
          triggerAriaLabel={t('chat.emojiPickerAria', { defaultValue: 'Insert emoji' })}
        />
        <textarea
          ref={(node) => {
            if (typeof dmComposerInputRef === 'function') dmComposerInputRef(node)
            else if (dmComposerInputRef) dmComposerInputRef.current = node
            if (node) resizeComposer(node)
          }}
          id="dm-composer-message"
          name="message"
          className="composer-input composer-input--expandable"
          rows={1}
          aria-label={
            selectedConversation
              ? t('dm.composerPh', { name: selectedConversation.peer_username })
              : t('dm.selectChat')
          }
          placeholder={
            selectedConversation
              ? t('dm.composerPh', { name: selectedConversation.peer_username })
              : t('dm.selectChat')
          }
          value={text}
          onChange={(e) => {
            onComposerChange(e)
            resizeComposer(e.target)
          }}
          onKeyDown={(e) => {
            if (composerHistoryMatches.length > 1 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault()
              const len = composerHistoryMatches.length
              const nextIndex =
                e.key === 'ArrowDown'
                  ? (composerHistorySafeIndex + 1) % len
                  : (composerHistorySafeIndex - 1 + len) % len
              dispatchConvUi({ type: 'set-composer-history-index', index: nextIndex })
              scrollComposerHighlight(composerHistoryMatches[nextIndex]?.id)
              return
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              sendMessage()
            }
          }}
          disabled={!selectedConversationId}
          aria-controls="dm-composer-history-hint"
          aria-activedescendant={composerHighlightId != null ? `dm-hist-msg-${composerHighlightId}` : undefined}
        />
        <button
          type="button"
          className="btn primary chat-send-btn"
          onClick={sendMessage}
          disabled={!selectedConversationId || uploading || !text.trim()}
        >
          {t('chat.send')}
        </button>
      </div>
      {selectedConversationId && text.trim().length > 0 && composerHistoryMatches.length > 0 && (
        <div id="dm-composer-history-hint" className="composer-history-hint" role="status" aria-live="polite">
          <span className="composer-history-hint-label">{t('chat.historyMatch')}</span>
          <span className="composer-history-hint-meta">
            {composerHistorySafeIndex + 1} / {composerHistoryMatches.length}
          </span>
          <span className="composer-history-hint-snippet">
            {composerHistoryMatches[composerHistorySafeIndex]?.username}:{' '}
            {String(composerHistoryMatches[composerHistorySafeIndex]?.content || '').slice(0, 120)}
            {String(composerHistoryMatches[composerHistorySafeIndex]?.content || '').length > 120 ? '…' : ''}
          </span>
          {composerHistoryMatches.length > 1 ? (
            <span className="composer-history-hint-keys muted small">↑ ↓</span>
          ) : null}
        </div>
      )}
    </footer>
  )
}
