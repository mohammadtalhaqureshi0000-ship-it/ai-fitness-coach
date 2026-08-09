import { createClient } from '@supabase/supabase-js'
const supabaseUrl = 'https://zsjkldglnnqbncjpzfjt.supabase.co'
const supabaseKey = 'sb_publishable_Zi2oT3JrDeO5KYPjMsWmxA_hois_KC7'
export const supabase = createClient(supabaseUrl, supabaseKey)