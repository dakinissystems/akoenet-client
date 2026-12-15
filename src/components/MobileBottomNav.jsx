import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  )
}

function IconMessages() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 5h16v11H8l-4 3V5z" />
    </svg>
  )
}

function IconMedia() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m10 9 5 3-5 3V9z" />
    </svg>
  )
}

export default function MobileBottomNav({ activeServerId, serverName, onOpenCommunity }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const path = location.pathname || ''

  const items = [
    {
      id: 'home',
      label: t('mobileNav.home', { defaultValue: 'Home' }),
      active: path === '/' || path.startsWith('/dashboard'),
      onClick: () => navigate('/'),
      icon: <span className="mobile-bottom-nav-icon"><IconHome /></span>,
    },
    {
      id: 'messages',
      label: t('mobileNav.messages', { defaultValue: 'Messages' }),
      active: path.startsWith('/messages'),
      onClick: () => navigate('/messages'),
      icon: <span className="mobile-bottom-nav-icon"><IconMessages /></span>,
    },
    {
      id: 'media',
      label: t('mobileNav.media', { defaultValue: 'Media' }),
      active: path.startsWith('/media'),
      onClick: () => navigate('/media'),
      icon: <span className="mobile-bottom-nav-icon"><IconMedia /></span>,
    },
    {
      id: 'community',
      label: serverName || t('mobileNav.community', { defaultValue: 'Community' }),
      active: Boolean(activeServerId) && path.startsWith('/server/'),
      onClick: () => {
        if (typeof onOpenCommunity === 'function') onOpenCommunity()
        else if (activeServerId) navigate(`/server/${activeServerId}`)
        else navigate('/')
      },
      icon: (
        <span className="mobile-bottom-nav-icon mobile-bottom-nav-icon--server" aria-hidden="true">
          {String(serverName || 'A').trim().charAt(0).toUpperCase() || 'A'}
        </span>
      ),
    },
  ]

  return (
    <nav className="mobile-bottom-nav mobile-bottom-nav--4" aria-label={t('mobileNav.aria', { defaultValue: 'Main' })}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`mobile-bottom-nav-item${item.active ? ' active' : ''}`}
          onClick={item.onClick}
          aria-current={item.active ? 'page' : undefined}
        >
          {item.icon}
          <span className="mobile-bottom-nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
