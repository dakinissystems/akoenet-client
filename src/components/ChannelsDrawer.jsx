import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

export default function ChannelsDrawer({ open, onClose, title, children }) {
  const { t } = useTranslation()
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    function onCancel(event) {
      event.preventDefault()
      onClose?.()
    }
    dialog.addEventListener('cancel', onCancel)
    return () => dialog.removeEventListener('cancel', onCancel)
  }, [onClose])

  if (!open) return null

  return createPortal(
    <dialog
      ref={dialogRef}
      className="channels-drawer channels-drawer-native"
      aria-labelledby="channels-drawer-title"
    >
      <button
        type="button"
        className="channels-drawer-backdrop"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div className="channels-drawer-panel">
        <header className="channels-drawer-header">
          <h2 id="channels-drawer-title" className="channels-drawer-title">
            {title || t('channelList.channelsToolbar')}
          </h2>
          <button type="button" className="btn ghost small" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </header>
        <div className="channels-drawer-body">{children}</div>
      </div>
    </dialog>,
    document.body
  )
}
