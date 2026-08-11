export type DecisionCode = 'call' | 'reminder' | 'schedule' | 'dismiss'

export interface Decision {
  patientId: string
  name: string
  code: DecisionCode
  /** i18n key of the override reason, only for dismissals. */
  reasonKey?: string
  at: string
}

export const DISMISS_REASONS = [
  'dismiss.reason.contacted',
  'dismiss.reason.device',
  'dismiss.reason.specialist',
  'dismiss.reason.clinical',
] as const
