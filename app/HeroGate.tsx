import { connection } from 'next/server'
import { getHeroVisible } from '@/lib/hero'
import HeroOverlayClient from '@/components/network/HeroOverlayClient'
import type { HeroStarter } from '@/components/network/HeroOverlay'

export default async function HeroGate({
  thinkerCount,
  eraCount,
  starters,
  searchParams,
}: {
  thinkerCount: number
  eraCount: number
  starters: HeroStarter[]
  searchParams: Promise<{ focus?: string | string[] }>
}) {
  await connection()
  // Arriving from a thinker page (/?focus=<slug>) goes straight to that thinker on the map, not the intro.
  const { focus } = await searchParams
  if (focus) return null
  const heroVisible = await getHeroVisible()
  if (!heroVisible) return null
  return <HeroOverlayClient thinkerCount={thinkerCount} eraCount={eraCount} starters={starters} />
}
