import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useApp } from '../AppContext.jsx'
import { useT } from '../i18n.js'
import { tr, page, switchLanguage } from '../lib/lang.js'
import Button from '../components/Button.jsx'
import { PixelLumi } from '../components/PixelUI.jsx'
import { narrate } from '../narrator.js'
import { line } from '../lib/lumiLines.js'
import { useSideways } from '../components/ParentGate.jsx'
import { openLegal } from '../components/LegalView.jsx'
import ParentInfo from '../components/ParentInfo.jsx'
import { asset } from '../lib/assets.js'
import { isNativeApp } from '../lib/platform.js'

const HELLO = line('menue/hallo')
const SIDEWAYS = '(orientation: landscape) and (max-height: 640px)'
// small, but a finger still hits it (24 px high at least)
const LEGAL_LINK = { color: 'inherit', display: 'inline-block', padding: '4px 2px', minHeight: 24 }
const LEGAL_TEXT = { fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 12, color: '#fff', textShadow: '0 1px 2px rgba(20, 30, 50, 0.6)' }
const LEGAL_HREF = f => `${import.meta.env.BASE_URL}${page(f)}`

// T-o-l-u-b-i in the colours of Tolubi (gold) and the friends (dragon, dino, unicorn, robot), each a little tilted
const TITLE_LETTERS = [
  { ch: 'T', color: '#ffd23f', tilt: -6 },
  { ch: 'o', color: '#ff8a3d', tilt: 4 },
  { ch: 'l', color: '#7ed957', tilt: -3 },
  { ch: 'u', color: '#ff7eb6', tilt: 5 },
  { ch: 'b', color: '#5ab8ff', tilt: -4 },
  { ch: 'i', color: '#ffd23f', tilt: 6 },
]
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function WelcomeScreen() {
  const { dispatch } = useApp()
  const t = useT()
  const [calm] = useState(reduceMotion)
  const [info, setInfo] = useState(false)

  // Most children who start the app can't read: Lumi says what to do.
  // Browsers may hold speech back until the first touch, so tapping Lumi
  // says it (again).
  useEffect(() => {
    const id = setTimeout(() => narrate([HELLO]), 700)
    return () => clearTimeout(id)
  }, [])

  // No question about the language: the app starts in the device's own
  // (lib/lang.js), and a parent can change it with the small button above.
  const start = () => dispatch({ type: 'NAVIGATE', payload: 'profile' })

  // A phone held sideways (844×390, 740×360, 667×375; also a small tablet
  // at 1024×600): one column of title, Tolubi, text and button needs about
  // 610 px, and the button fell below the fold. On a screen lower than that
  // and wider than high, Tolubi stands beside the words and the button, and
  // everything fits without scrolling.
  const low = useSideways(SIDEWAYS)
  // sideways Tolubi grows with the height (150 px on 568×320, 230 on 1024×600)
  const [lowH, setLowH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 400))
  const [winW, setWinW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 400))
  useEffect(() => {
    const on = () => { setLowH(window.innerHeight); setWinW(window.innerWidth) }
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [low])
  // upright Tolubi grows on tall screens too (about 210 px on a phone, up to 330 on a tablet or a big window)
  const lumiSize = low ? Math.round(Math.min(250, Math.max(160, lowH * 0.5))) : Math.round(Math.max(200, Math.min(330, (lowH - 600) * 0.55 + 210, winW * 0.58, lowH * (winW < lowH ? 0.27 : 0.38))))

  // The word mark: every letter in a colour of Tolubi and the friends, thick ink outline,
  // a little tilted. The letters drop in one after another, then sway gently.
  // i18n-ok: the name is the same in both languages
  const title = (
    <h1 aria-label="Tolubi" style={{
      margin: 0, display: 'flex', gap: '0.02em', lineHeight: 1,
      fontFamily: 'var(--font-heading)', fontWeight: 700,
      fontSize: low ? 'clamp(52px, 17vh, 84px)' : 'clamp(72px, 19vw, 140px)',
    }}>
      {TITLE_LETTERS.map((l, i) => (
        <motion.span key={i} aria-hidden="true" style={{ display: 'inline-block' }}
          initial={calm ? false : { y: -140, opacity: 0, rotate: l.tilt * 3 }}
          animate={{ y: 0, opacity: 1, rotate: l.tilt }}
          transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 + i * 0.09 }}>
          <motion.span style={{
            display: 'inline-block', color: l.color,
            WebkitTextStroke: '0.06em var(--px-ink)', paintOrder: 'stroke fill',
            textShadow: '0 0.07em 0 var(--px-ink)',
          }}
            animate={calm ? undefined : { y: [0, -6, 0] }}
            transition={calm ? undefined : { duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 1.2 + i * 0.18 }}>
            {l.ch}
          </motion.span>
        </motion.span>
      ))}
    </h1>
  )
  const slogan = (
    <motion.div initial={calm ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.85 }}
      style={{
        marginTop: low ? 2 : 6, fontFamily: 'var(--font-heading)', fontWeight: 700, color: '#fff',
        fontSize: low ? 'clamp(18px, 5.5vh, 26px)' : 'clamp(22px, 5.5vw, 36px)',
        WebkitTextStroke: '0.14em var(--px-ink)', paintOrder: 'stroke fill', letterSpacing: '0.02em',
      }}>
      {t('welcome.tagline')}
    </motion.div>
  )
  const lumi = (
    <button onClick={() => narrate([HELLO])} aria-label={tr('Tolubi sprechen lassen', 'Make Tolubi talk')}
      style={{ padding: 0, background: 'none', border: 'none', flexShrink: 0 }}>
      <motion.div initial={calm ? false : { scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.55 }}>
        <motion.div animate={calm ? undefined : { y: [0, -12, 0], rotate: [0, 2, 0, -2, 0] }}
          transition={calm ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}>
          <PixelLumi size={lumiSize} happy />
        </motion.div>
      </motion.div>
    </button>
  )
  // Only the title, Tolubi and one button: the child can't read yet (Tolubi says what to do),
  // and what the parents want to know is behind "Für Eltern" (ParentInfo).
  const words = (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: calm ? 0 : 1.1 }}
      style={{ marginTop: low ? 0 : 22, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: low ? 12 : 18 }}
    >
      <motion.div animate={calm ? undefined : { scale: [1, 1.06, 1] }}
        transition={calm ? undefined : { duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: 2 }}>
        {/* the one thing a child taps here: big, a finger can't miss it */}
        <Button size="lg" variant="gold" onClick={start} style={{
          fontSize: low ? 'clamp(26px, 8vh, 34px)' : 'clamp(30px, 8vw, 44px)',
          padding: low ? '14px 44px' : '18px clamp(48px, 12vw, 72px)',
          minHeight: low ? 68 : 'clamp(84px, 11vw, 104px)', minWidth: low ? 220 : 'clamp(240px, 62vw, 340px)',
        }}>
          {t('welcome.cta')}
        </Button>
      </motion.div>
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
      {/* Tolubi's world with the four friends on the meadow (painted in Tripo Studio, Dec 2026):
          upright screens get the upright picture, wide ones the wide one. The friends stand at the
          bottom, so the picture is anchored there; the sky behind the title may be cut instead. */}
      <picture aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1 }}>
        <source media="(min-aspect-ratio: 1/1)" srcSet={asset('images/welcome/wiese-quer.webp')} />
        <motion.img src={asset('images/welcome/wiese-hoch.webp')} alt="" draggable="false" data-welcome-bg
          initial={calm ? false : { scale: 1.12 }} animate={calm ? undefined : { scale: [1.12, 1, 1.05] }}
          transition={calm ? undefined : { duration: 24, times: [0, 0.25, 1], repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center bottom', display: 'block', transformOrigin: '50% 100%' }} />
      </picture>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ display: 'flex', flexDirection: low ? 'row' : 'column', alignItems: 'center', gap: low ? 'clamp(16px, 4vw, 40px)' : 0, zIndex: 1,
          // upright: title, Tolubi and button sit high, so the friends on the meadow below stay free
          margin: low ? 'auto 0' : '0 0 auto', paddingTop: low ? 0 : 'clamp(56px, 7dvh, 96px)' }}
      >
        {low ? (
          <>
            {lumi}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {title}{slogan}{words}
            </div>
          </>
        ) : (
          <>{title}{slogan}{lumi}{words}</>
        )}
      </motion.div>

      {/* For the parents: small plain text at the bottom, without a gate
          (an Impressum must be reachable at once). The pages open inside
          the app (LegalView); the links stay real links to the pages. In
          the flow below Tolubi, so it never lies over the button.
          "Vertrag widerrufen" (§ 356a BGB: easy to reach, set apart from
          the rest) is a link of its own with a border, on a line of its own
          (sideways, where there is no room below: beside the others). It
          opens the page itself, whose form the browser sends. Not in the
          Android app: purchases there are Google Play's, and the way out to
          tolubi.com is behind the gate (ParentScreen).  Plain small
          text for the parents: no picture, no price, nothing about buying.
          On a short upright phone (320×568) the second line has room only
          with less air above: the gap shrinks below 624 px of height. */}
      <nav aria-label={tr('Rechtliches', 'Legal')} style={{
        marginTop: low ? 6 : 'clamp(2px, calc((100dvh - 568px) * 0.25 + 2px), 16px)', zIndex: 1,
        display: 'flex', flexDirection: 'row',
        flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '4px 8px',
      }}>
        <span style={{ ...LEGAL_TEXT, display: 'inline-block', background: 'rgba(30, 40, 70, 0.32)', borderRadius: 999, padding: '0 12px' }}>
          <a href={LEGAL_HREF('impressum.html')} onClick={openLegal} style={LEGAL_LINK}>{tr('Impressum', 'Legal notice')}</a>
          {' · '}
          <a href={LEGAL_HREF('datenschutz.html')} onClick={openLegal} style={LEGAL_LINK}>{tr('Datenschutz', 'Privacy')}</a>
          {' · '}
          <a href={LEGAL_HREF('agb.html')} onClick={openLegal} style={LEGAL_LINK}>{tr('AGB', 'Terms')}</a>
        </span>
        {!isNativeApp() && <a href={LEGAL_HREF('widerruf.html')} data-withdraw style={{
          ...LEGAL_TEXT, display: 'inline-flex', alignItems: 'center', minHeight: 24, padding: '0 12px',
          background: 'rgba(30, 40, 70, 0.32)', border: '2px solid rgba(255, 255, 255, 0.75)', borderRadius: 999,
        }}>{tr('Vertrag widerrufen', 'Withdraw from contract')}</a>}
      </nav>

      {/* For the parents: a small button top left (the music button is top right), out of the child's way */}
      <div style={{ position: 'absolute', top: 'max(12px, env(safe-area-inset-top))', left: 'max(12px, env(safe-area-inset-left))',
        zIndex: 2, display: 'flex', gap: 8 }}>
        <button className="px-btn px-btn--parch px-btn--sm" onClick={() => setInfo(true)} data-parent-info-open style={{ minHeight: 40, fontSize: 14 }}>
          {tr('Für Eltern', 'For parents')}
        </button>
        {/* the other language, in that language */}
        <button className="px-btn px-btn--parch px-btn--sm" onClick={() => switchLanguage(tr('en', 'de'))} lang={tr('en', 'de')} data-language
          style={{ minHeight: 40, fontSize: 14 }}>
          {tr('English', 'Deutsch')}
        </button>
      </div>
      {info && <ParentInfo onClose={() => setInfo(false)} />}
    </div>
  )
}
