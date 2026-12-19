// Backend webhooks (SNS Agent Workbench). These are public endpoints.
// Never put the Supabase key in this app.
export const MAIN_URL = import.meta.env.VITE_MAIN_URL || 'https://api.agents.snsihub.ai/webhook/careflow-main'
// Sign-in now goes straight to Supabase Auth (no SNS workflow).
// The anon / publishable key is PUBLIC and safe in the browser. Never put the service_role key here.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://bzndvcbywxykgoyhsiiv.supabase.co'
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6bmR2Y2J5d3h5a2dveWhzaWl2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2MjQwNTQsImV4cCI6MjExMjIwMDA1NH0.EOge2VgJUui5MDtzvqV087bvuelNFNDLnkQfsUk4tuE'
// Old SNS login workflow, only used while SUPABASE_ANON_KEY is empty. Remove once Supabase login works.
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

// ===== Credit saver (SNS credits are limited) =====
// Set SAVER_MODE to false before the presentation to go back to full speed.
export const SAVER_MODE = true
// How often screens check for new SOS alerts.
export const SOS_POLL_MS = SAVER_MODE ? 0 : 4000 // 0 = no automatic checks
export const SOS_FAST_MS = 4000
// How long list data (residents, tasks, lists, shifts, report) is reused before asking the backend again.
export const CACHE_MS = SAVER_MODE ? 5 * 60 * 1000 : 0
