import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { Modal } from './ui'

const TYPES = [['medical', 'sosMedical', '✚'], ['fall', 'sosFall', '⬇'], ['fire', 'sosFire', '🔥'], ['missing', 'sosMissing', '?']]

// Preview of the emergency alert feature. It does not contact anyone yet.
export default function Sos() {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const [sent, setSent] = useState(false)
  const close = () => { setOpen(false); setType(''); setWhere(''); setSent(false) }
  return (
    <>
      <button className="sos-btn" onClick={() => setOpen(true)} aria-label={t('sosTitle')}>
        <span className="sos-ring" /><b>{t('sos')}</b>
      </button>
      {open && (
        <Modal title={<>{t('sosTitle')} <span className="pill pill-warn">{t('sosPreview')}</span></>} onClose={close}>
          {sent ? (
            <div className="sos-sent">
              <span className="big-check bad">!</span>
              <h3>{t('sosSentTitle')}</h3>
              <p className="muted">{t(TYPES.find(x => x[0] === type)?.[1])}{where && ` · ${where}`}</p>
              <p>{t('sosSentSub')}</p>
              <button className="btn btn-ghost" onClick={close}>{t('close')}</button>
            </div>
          ) : (
            <form className="stack" onSubmit={e => { e.preventDefault(); setSent(true) }}>
              <p className="field-label">{t('sosType')} <i className="req">*</i></p>
              <div className="sos-types">
                {TYPES.map(([k, l, ic]) => (
                  <label key={k} className={`sos-type ${type === k ? 'on' : ''}`}>
                    <input type="radio" name="sos" value={k} required checked={type === k} onChange={() => setType(k)} />
                    <span className="sos-ic">{ic}</span>{t(l)}
                  </label>
                ))}
              </div>
              <label className="field"><span>{t('sosWhere')} <em>({t('optional')})</em></span>
                <input value={where} onChange={e => setWhere(e.target.value)} placeholder="Room 12, garden…" />
              </label>
              <button className="btn btn-danger btn-lg btn-block">{t('sosSend')}</button>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}
