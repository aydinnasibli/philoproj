'use server'

import { cookies } from 'next/headers'
import { HERO_COOKIE } from '@/lib/hero'

const SEVEN_DAYS_S = 7 * 24 * 60 * 60

// Only sets the cookie: the hero hides itself in the browser, and later visits read the cookie in the browser
// (HERO_SKIP_SCRIPT, heroSkipped), so the prerendered home page stays the same for everyone.
export async function markHeroSeen() {
  const cookieStore = await cookies()
  cookieStore.set(HERO_COOKIE, '1', {
    maxAge: SEVEN_DAYS_S,
    path: '/',
    // Read by the pre-paint script, so not httpOnly (it only records that the intro was seen).
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
}
