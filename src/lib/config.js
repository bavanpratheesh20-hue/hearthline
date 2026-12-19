// Backend webhooks (SNS Agent Workbench). These are public endpoints.
// Never put the Supabase key in this app.
export const MAIN_URL = import.meta.env.VITE_MAIN_URL || 'https://api.agents.snsihub.ai/webhook/careflow-main'
export const LOGIN_URL = import.meta.env.VITE_LOGIN_URL || 'https://api.agents.snsihub.ai/webhook/3a13b72b-0a8f-4656-adbc-01a60324fd2b'

export const LISTS_URL = import.meta.env.VITE_LISTS_URL || 'https://api.agents.snsihub.ai/webhook/hearthline-lists'

// Fallback list, replaced at sign-in by the real staff list from the backend.
// The backend had no "list staff" route yet, so staff are listed here.
export const STAFF = [
  { id: 'WRK-001', name: 'Anita' },
  { id: 'WRK-002', name: 'Staff WRK-002' },
  { id: 'WRK-003', name: 'Staff WRK-003' },
]

export const SOS_URL = import.meta.env.VITE_SOS_URL || 'https://api.agents.snsihub.ai/webhook/hearthline-sos'
export const SHIFTS_URL = import.meta.env.VITE_SHIFTS_URL || 'https://api.agents.snsihub.ai/webhook/hearthline-shifts'
