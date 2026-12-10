'use server'

import { cookies } from 'next/headers'
import { HERO_COOKIE } from '@/lib/hero'

const SEVEN_DAYS_S = 7 * 24 * 60 * 60

// Only sets the cookie: the hero hides itself in the browser, and HeroGate reads the cookie per request,
// so purging the cached home page for every visitor (revalidatePath) isn't needed.
export async function markHeroSeen() {
  const cookieStore = await cookies()
  cookieStore.set(HERO_COOKIE, '1', {
    maxAge: SEVEN_DAYS_S,
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
}
