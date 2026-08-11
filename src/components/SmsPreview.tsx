import { useEffect, useRef } from 'react'
import type { Patient } from '../data/types'
import { useT } from '../lang'

interface Props {
  patient: Patient
  /** Already masked upstream when name hiding is on. */
  displayName: string
  onCancel: () => void
  onSend: () => void
}

/**
 * Shows the exact text the patient would receive before anything is sent —
 * the demo should not make the audience imagine the message.
 */
export function SmsPreview({ patient, displayName, onCancel, onSend }: Props) {
  const { t } = useT()
  const sendRef = useRef<HTMLButtonElement>(null)
  useEffect(() => sendRef.current?.focus(), [])

  const ward = patient.ward.split(',').slice(-1)[0].trim()
  const body = t('sms.body', { ward, name: displayName, med: patient.meds[0] })

  return (
    <div
      className="mask"
      role="dialog"
      aria-modal="true"
      aria-label={t('sms.title')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onCancel()
        }
      }}
    >
      <div className="modal modal--sms">
        <h2>{t('sms.title')}</h2>
        <div className="sms__meta">
          <span className="pill">{t('sms.channel')}</span>
          <span>
            {t('sms.to')} <b>{displayName}</b> · <span className="mono">{patient.phone}</span>
          </span>
        </div>
        <div className="sms__bubble">{body}</div>
        <p className="sms__note">ⓘ {t('sms.note')}</p>
        <div className="modal__foot">
          <button className="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button ref={sendRef} className="cta" onClick={onSend}>
            {t('sms.send')}
          </button>
        </div>
      </div>
    </div>
  )
}
