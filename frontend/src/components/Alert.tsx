import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icons'

export type AlertTone = 'error' | 'warning' | 'success' | 'info'

interface AlertAction {
  label: string
  onClick: () => void
}

interface AlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
  action?: AlertAction
  onDismiss?: () => void
}

const TONE_ICONS: Record<AlertTone, IconName> = {
  error: 'alert',
  warning: 'warning',
  success: 'checkCircle',
  info: 'info',
}

export function Alert({ tone = 'info', title, children, action, onDismiss }: AlertProps) {
  const isAssertive = tone === 'error' || tone === 'warning'

  return (
    <div
      className={`alert alert--${tone}`}
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
    >
      <span className="alert__icon" aria-hidden="true">
        <Icon name={TONE_ICONS[tone]} size={20} />
      </span>

      <div className="alert__content">
        {title ? <p className="alert__title">{title}</p> : null}
        <div className="alert__body">{children}</div>
        {action ? (
          <button type="button" className="alert__action" onClick={action.onClick}>
            {action.label}
            <Icon name="arrowRight" size={15} />
          </button>
        ) : null}
      </div>

      {onDismiss ? (
        <button
          type="button"
          className="alert__dismiss"
          onClick={onDismiss}
          aria-label="Dismiss alert"
        >
          <Icon name="close" size={18} />
        </button>
      ) : null}
    </div>
  )
}
