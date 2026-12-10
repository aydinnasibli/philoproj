/** Set once the first-visit title screen has been left. Readable from the page (not httpOnly) so the
 *  pre-paint script below and HeroOverlayClient can decide without a request-time server render. */
export const HERO_COOKIE = 'manuscript_hero_seen'

/** True when the title screen should not open: it was already left, or the visit arrives from a thinker
 *  page (/?focus=<slug>), which goes straight to that thinker on the map. Browser only. */
export function heroSkipped(): boolean {
  return (
    document.cookie.split('; ').some((c) => c.startsWith(`${HERO_COOKIE}=`)) ||
    new URLSearchParams(window.location.search).has('focus')
  )
}

/** Inline in <head>: hides the prerendered title screen before the first paint when heroSkipped() would
 *  be true (see globals.css), so returning visitors never see it flash. Mirrors heroSkipped(). */
export const HERO_SKIP_SCRIPT = `(function(){try{if(document.cookie.split('; ').some(function(c){return c.indexOf('${HERO_COOKIE}=')===0})||(location.pathname==='/'&&new URLSearchParams(location.search).has('focus')))document.documentElement.setAttribute('data-hero-skip','')}catch(e){}})()`
