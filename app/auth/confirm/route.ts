import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'

import { createClient } from '@/utils/supabase/server'

// Handles the links in Supabase's emails (sign up confirmation, password reset).
// Default email templates send a `code`; custom ones can send a `token_hash`.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null

  const isPasswordReset =
    type === 'recovery' || searchParams.get('next') === '/auth/update-password'

  // Create redirect link without the secret token
  const redirectTo = request.nextUrl.clone()
  redirectTo.search = ''
  redirectTo.pathname = isPasswordReset
    ? '/auth/update-password'
    : '/auth/protected'

  if (code || (token_hash && type)) {
    const supabase = await createClient()

    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ type: type!, token_hash: token_hash! })
    if (!error) {
      return NextResponse.redirect(redirectTo)
    }
  }

  // return the user to an error page with some instructions
  redirectTo.pathname = '/auth/error'
  return NextResponse.redirect(redirectTo)
}
