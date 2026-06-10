import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://yrobzhqiykfrexoeoizr.supabase.co'
const SUPABASE_KEY = 'sb_publishable_bsfdlvwAcqeMGL-KwdTCig_bF1CrCze'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
