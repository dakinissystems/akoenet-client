import { useCallback, useState, useSyncExternalStore } from 'react'
import { useDismissiblePopover } from '../hooks/useDismissiblePopover'

const MOBILE_CHAT_MQ = '(max-width: 720px)'

function subscribeMobileChat(cb) {
  const mql = window.matchMedia(MOBILE_CHAT_MQ)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}

function getMobileChatSnapshot() {
  return window.matchMedia(MOBILE_CHAT_MQ).matches
}

export default function ChatHeader({
  serverName,
  channelName,
  isVoice,
  isForum,
  channelId,
  membersCount,
  searchOpen,
  dispatchChannelUi,
  refreshLatestMessages,
  onOpenChannelSettings,
  onOpenMembersPanel,
  onOpenChannelsDrawer,
  onOpenServerSettings,
  t,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const menuRef = useDismissiblePopover(menuOpen, closeMenu)
  const isMobile = useSyncExternalStore(subscribeMobileChat, getMobileChatSnapshot, () => false)
  const useChannelDrawer = isMobile && typeof onOpenChannelsDrawer === 'function'

  const metaParts = []
  if (membersCount > 0) metaParts.push(t('chat.membersCountMeta', { count: membersCount, defaultValue: '{{count}} members' }))
  if (!isVoice) metaParts.push(t('chat.hintLive'))

  return (
    <header className="chat-header chat-header--compact">
      <div className="chat-header-leading">
        {useChannelDrawer ? (
          <button
            type="button"
            className="chat-header-channel-btn"
            onClick={onOpenChannelsDrawer}
            aria-label={t('chat.openChannelsAria', { defaultValue: 'Open channels' })}
          >
            <span className="chat-header-server-line muted small">{serverName || t('channelList.serverFallback')}</span>
            <span className="chat-header-topic-inline">
              <span className="hash" aria-hidden="true">
                {isVoice ? '🔊' : isForum ? '🗂' : '#'}
              </span>
              <span className="chat-title">{channelName || t('chat.channelFallback')}</span>
              <span className="chat-header-chevron" aria-hidden="true">
                ▾
              </span>
            </span>
          </button>
        ) : (
          <div className="chat-header-topic">
            <span className="hash" aria-hidden="true">
              {isVoice ? '🔊' : isForum ? '🗂' : '#'}
            </span>
            <div>
              <span className="chat-title">{channelName || t('chat.channelFallback')}</span>
              {metaParts.length > 0 ? <p className="chat-header-hint">{metaParts.join(' · ')}</p> : null}
            </div>
          </div>
        )}
        {typeof onOpenChannelsDrawer === 'function' && metaParts.length > 0 ? (
          <p className="chat-header-hint chat-header-hint--mobile">{metaParts.join(' · ')}</p>
        ) : null}
      </div>
      <div className="chat-header-actions">
        <button
          type="button"
          className="btn ghost small"
          onClick={() => dispatchChannelUi({ type: 'set-search-open', open: !searchOpen })}
          title={t('chat.searchTitle')}
          aria-expanded={searchOpen}
          aria-label={t('chat.searchTitle')}
        >
          🔎
        </button>
        <div className="chat-header-menu" ref={menuRef}>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title={t('chat.moreActions', { defaultValue: 'More' })}
            aria-label={t('chat.moreActions', { defaultValue: 'More' })}
          >
            ⋯
          </button>
          {menuOpen ? (
            <div className="chat-header-menu-popover" role="menu">
              {channelId && typeof onOpenMembersPanel === 'function' ? (
                <button
                  type="button"
                  className="btn link"
                  role="menuitem"
                  onClick={() => {
                    closeMenu()
                    onOpenMembersPanel()
                  }}
                >
                  {t('chat.membersLabel')}
                  {membersCount > 0 ? ` (${membersCount > 99 ? '99+' : membersCount})` : ''}
                </button>
              ) : null}
              {channelId && typeof onOpenChannelSettings === 'function' ? (
                <button
                  type="button"
                  className="btn link"
                  role="menuitem"
                  onClick={() => {
                    closeMenu()
                    onOpenChannelSettings()
                  }}
                >
                  {t('chat.channelSettingsTitle')}
                </button>
              ) : null}
              {typeof onOpenServerSettings === 'function' ? (
                <button
                  type="button"
                  className="btn link"
                  role="menuitem"
                  onClick={() => {
                    closeMenu()
                    onOpenServerSettings()
                  }}
                >
                  {t('channelList.serverSettings')}
                </button>
              ) : null}
              <button
                type="button"
                className="btn link"
                role="menuitem"
                onClick={() => {
                  closeMenu()
                  refreshLatestMessages?.()
                }}
              >
                {t('common.refresh')}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
