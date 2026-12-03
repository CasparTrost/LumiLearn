import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useApp } from '../AppContext.jsx'
import { useT, LANGUAGES_OFFERED } from '../i18n.js'
import Button from '../components/Button.jsx'
import { PixelLumi, uiSpr } from '../components/PixelUI.jsx'
import { narrate } from '../narrator.js'
import { line } from '../lib/lumiLines.js'
import { useSideways } from '../components/ParentGate.jsx'
import { openLegal } from '../components/LegalView.jsx'
import ParentInfo from '../components/ParentInfo.jsx'

const HELLO = line('menue/hallo')
const SIDEWAYS = '(orientation: landscape) and (max-height: 640px)'
// small, but a finger still hits it (24 px high at least)
const LEGAL_LINK = { color: 'inherit', display: 'inline-block', padding: '4px 2px', minHeight: 24 }
const LEGAL_TEXT = { fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, color: 'var(--px-ink)' }
const LEGAL_HREF = f => `${import.meta.env.BASE_URL}${f}`

export default function WelcomeScreen() {
  const { dispatch } = useApp()
  const t = useT()
  const [info, setInfo] = useState(false)

  // Most children who start the app can't read: Lumi says what to do.
  // Browsers may hold speech back until the first touch, so tapping Lumi
  // says it (again).
  useEffect(() => {
    const id = setTimeout(() => narrate([HELLO]), 700)
    return () => clearTimeout(id)
  }, [])

  // With only one language offered (English is hidden, i18n.js) the
  // language step is skipped: one decision less, and one a parent makes.
  const start = () => {
    if (LANGUAGES_OFFERED.length > 1) { dispatch({ type: 'NAVIGATE', payload: 'language' }); return }
    dispatch({ type: 'SET_LANGUAGE', payload: LANGUAGES_OFFERED[0] })
    dispatch({ type: 'NAVIGATE', payload: 'profile' })
  }

  // A phone held sideways (844×390, 740×360, 667×375; also a small tablet
  // at 1024×600): one column of title, Tolubi, text and button needs about
  // 610 px, and the button fell below the fold. On a screen lower than that
  // and wider than high, Tolubi stands beside the words and the button, and
  // everything fits without scrolling.
  const low = useSideways(SIDEWAYS)
  // sideways Tolubi grows with the height (150 px on 568×320, 230 on 1024×600)
  const [lowH, setLowH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 400))
  useEffect(() => {
    if (!low) return
    const on = () => setLowH(window.innerHeight)
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [low])
  const lumiSize = low ? Math.round(Math.min(230, Math.max(150, lowH * 0.46))) : 176

  const title = (
    <div className="px-title" style={{
      fontSize: low ? 'clamp(44px, 15vh, 72px)' : 'clamp(48px, 11vw, 88px)', lineHeight: 1, marginBottom: low ? 6 : 10,
      color: 'var(--px-gold)',
      textShadow: '-3px -3px 0 var(--px-ink), 3px -3px 0 var(--px-ink), -3px 3px 0 var(--px-ink), 3px 3px 0 var(--px-ink), 0 8px 0 var(--px-ink)',
    }}>
      Tolubi
    </div>
  )
  const tagline = (
    <div className="px-ribbon" style={{ fontSize: low ? 15 : 'clamp(15px, 3vw, 19px)', marginBottom: low ? 12 : 26, ...(low && { padding: '5px 20px 7px' }) }}>
      {t('welcome.tagline')}
    </div>
  )
  const lumi = (
    <button onClick={() => narrate([HELLO])} aria-label="Tolubi sprechen lassen"
      style={{ padding: 0, background: 'none', border: 'none', flexShrink: 0 }}>
      <PixelLumi size={lumiSize} happy />
    </button>
  )
  const words = (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      style={{ marginTop: low ? 0 : 26, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: low ? 12 : 18 }}
    >
      <div className="px-panel" style={{
        fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: low ? 16 : 'clamp(15px, 3.5vw, 19px)',
        color: 'var(--px-ink)', textAlign: 'center', maxWidth: low ? 340 : 360, padding: low ? '6px 14px' : '10px 18px',
      }}>
        {t('welcome.subtitle')}
      </div>
      <Button size="lg" variant="gold" onClick={start}>
        {t('welcome.cta')}
      </Button>
    </motion.div>
  )

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden', isolation: 'isolate',
      padding: low ? '10px max(16px, env(safe-area-inset-right)) max(4px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left))'
        : '24px 24px max(6px, env(safe-area-inset-bottom))',
    }}>
      {/* Pixel landscape */}
      <div aria-hidden="true" className="px-art" style={{
        position: 'absolute', inset: 0, zIndex: -1,
        backgroundImage: `url(${uiSpr('landscape.png')})`,
        backgroundSize: 'cover', backgroundPosition: 'center 70%', imageRendering: 'pixelated',
      }} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ display: 'flex', flexDirection: low ? 'row' : 'column', alignItems: 'center', gap: low ? 'clamp(16px, 4vw, 40px)' : 0, zIndex: 1, margin: 'auto 0' }}
      >
        {low ? (
          <>
            {lumi}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {title}{tagline}{words}
            </div>
          </>
        ) : (
          <>{title}{tagline}{lumi}{words}</>
        )}
      </motion.div>

      {/* For the parents: small plain text at the bottom, without a gate
          (an Impressum must be reachable at once). The pages open inside
          the app (LegalView); the links stay real links to the pages. In
          the flow below Tolubi, so it never lies over the button.
          "Vertrag widerrufen" (§ 356a BGB: easy to reach, set apart from
          the rest) is a link of its own with a border, on a line of its own
          (sideways, where there is no room below: beside the others). It
          opens the page itself, whose form the browser sends. Plain small
          text for the parents: no picture, no price, nothing about buying.
          On a short upright phone (320×568) the second line has room only
          with less air above: the gap shrinks below 624 px of height. */}
      <nav aria-label="Rechtliches" style={{
        marginTop: low ? 6 : 'clamp(2px, calc((100dvh - 568px) * 0.25 + 2px), 16px)', zIndex: 1,
        display: 'flex', flexDirection: low ? 'row' : 'column',
        flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: low ? '4px 10px' : 4,
      }}>
        <span style={{ ...LEGAL_TEXT, display: 'inline-block', background: 'rgba(255, 245, 223, 0.88)', borderRadius: 8, padding: '2px 10px' }}>
          <a href={LEGAL_HREF('impressum.html')} onClick={openLegal} style={LEGAL_LINK}>Impressum</a>
          {' · '}
          <a href={LEGAL_HREF('datenschutz.html')} onClick={openLegal} style={LEGAL_LINK}>Datenschutz</a>
          {' · '}
          <a href={LEGAL_HREF('agb.html')} onClick={openLegal} style={LEGAL_LINK}>AGB</a>
        </span>
        <a href={LEGAL_HREF('widerruf.html')} data-withdraw style={{
          ...LEGAL_TEXT, display: 'inline-flex', alignItems: 'center', minHeight: 24, padding: '1px 12px',
          background: 'rgba(255, 245, 223, 0.94)', border: '2px solid var(--px-ink)', borderRadius: 8,
        }}>Vertrag widerrufen</a>
      </nav>

      {/* For the parents: a small button top left (the music button is top right), out of the child's way */}
      <button className="px-btn px-btn--parch px-btn--sm" onClick={() => setInfo(true)} data-parent-info-open
        style={{ position: 'absolute', top: 'max(12px, env(safe-area-inset-top))', left: 'max(12px, env(safe-area-inset-left))',
          zIndex: 2, minHeight: 40, fontSize: 14, gap: 6 }}>
        Für Eltern
      </button>
      {info && <ParentInfo onClose={() => setInfo(false)} />}
    </div>
  )
}
