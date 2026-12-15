import { useCallback, useState } from 'react'
import StandardEmojiPicker from './StandardEmojiPicker'
import { resolveImageUrl } from '../lib/resolveImageUrl'
import { isCapacitorNative } from '../lib/mobile-runtime'
import { useDismissiblePopover } from '../hooks/useDismissiblePopover'

export default function ChatComposer({
  replyTo,
  dispatchChannelUi,
  onFile,
  onPickFromMobileDevice,
  composerInputRef,
  text,
  setText,
  channelId,
  emojis,
  emojiPickerWrapRef,
  pickerOpen,
  setPickerOpen,
  insertEmojiShortcode,
  isVoice,
  isForum,
  channelName,
  handleComposerChange,
  composerHistoryMatches,
  composerHistorySafeIndex,
  composerHighlightId,
  scrollComposerHighlight,
  send,
  uploading,
  t,
}) {
  const [attachOpen, setAttachOpen] = useState(false)
  const closeAttach = useCallback(() => setAttachOpen(false), [])
  const attachRef = useDismissiblePopover(attachOpen, closeAttach)
  const native = isCapacitorNative()
  const hasServerEmojis = Array.isArray(emojis) && emojis.length > 0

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
            onClick={() => dispatchChannelUi({ type: 'clear-reply' })}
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
            disabled={!channelId || uploading}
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
                  id="chat-composer-attachment"
                  name="attachment"
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    closeAttach()
                    onFile?.(e)
                  }}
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
                >
                  <span aria-hidden="true">📷</span>
                  <span>{t('chat.attachFromDevice', { defaultValue: 'Camera / device' })}</span>
                </button>
              ) : null}
              {hasServerEmojis ? (
                <button
                  type="button"
                  className="composer-attach-item"
                  role="menuitem"
                  onClick={() => {
                    closeAttach()
                    setPickerOpen((prev) => !prev)
                  }}
                >
                  <span aria-hidden="true">😀</span>
                  <span>{t('chat.serverEmojisTitle')}</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <StandardEmojiPicker inputRef={composerInputRef} text={text} setText={setText} disabled={!channelId} />

        {hasServerEmojis ? (
          <div className="emoji-picker-wrap composer-server-emoji" ref={emojiPickerWrapRef}>
            {pickerOpen && (
              <div className="emoji-picker-panel">
                {emojis.map((emoji) => (
                  <button
                    key={emoji.id}
                    type="button"
                    className="emoji-picker-item"
                    onClick={() => insertEmojiShortcode(emoji.name)}
                    title={`:${emoji.name}:`}
                  >
                    <img src={resolveImageUrl(emoji.image_url)} alt={emoji.name} />
                    <span>:{emoji.name}:</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <textarea
          ref={(node) => {
            if (typeof composerInputRef === 'function') composerInputRef(node)
            else if (composerInputRef) composerInputRef.current = node
            if (node) resizeComposer(node)
          }}
          id="chat-composer-message"
          name="message"
          className="composer-input composer-input--expandable"
          rows={1}
          aria-label={
            isVoice
              ? t('chat.phVoice')
              : isForum
                ? t('chat.phForum')
                : channelName
                  ? t('chat.phChannel', { name: channelName })
                  : t('chat.phDefault')
          }
          placeholder={
            isVoice
              ? t('chat.phVoice')
              : isForum
                ? t('chat.phForum')
                : channelName
                  ? t('chat.phChannel', { name: channelName })
                  : t('chat.phDefault')
          }
          value={text}
          onChange={(e) => {
            handleComposerChange(e)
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
              dispatchChannelUi({ type: 'set-composer-history-index', index: nextIndex })
              scrollComposerHighlight(composerHistoryMatches[nextIndex]?.id)
              return
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          aria-autocomplete="list"
          aria-controls="chat-composer-history-hint"
          aria-activedescendant={composerHighlightId != null ? `hist-msg-${composerHighlightId}` : undefined}
        />
        <button type="button" className="btn primary chat-send-btn" onClick={send} disabled={uploading || !text.trim()}>
          {isForum ? t('chat.post') : t('chat.send')}
        </button>
      </div>
      {text.trim().length > 0 && composerHistoryMatches.length > 0 && (
        <div id="chat-composer-history-hint" className="composer-history-hint" role="status" aria-live="polite">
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
