import { useEffect, useLayoutEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AppProvider, useApp } from './AppContext.jsx'
import MusicButton, { MusicProvider } from './components/MusicControls.jsx'
import WelcomeScreen from './screens/WelcomeScreen.jsx'
import ProfileScreen from './screens/ProfileScreen.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import GameScreen from './screens/GameScreen.jsx'
import ResultsScreen from './screens/ResultsScreen.jsx'
import MoveBreakScreen from './screens/MoveBreakScreen.jsx'
import AlbumScreen from './screens/AlbumScreen.jsx'
import WardrobeScreen from './screens/WardrobeScreen.jsx'
import ShapesScreen from './screens/ShapesScreen.jsx'
import { LegalHost } from './components/LegalView.jsx'
import CheckoutReturn from './components/CheckoutReturn.jsx'

const slideVariants = {
  initial: { opacity: 0, y: 40, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
  exit:    { opacity: 0, y: -20, scale: 0.97, transition: { duration: 0.25, ease: 'easeIn' } },
}

// Screens that sit "above" the home screen. The system back button used to
// leave the whole app (the app never added a history entry); now it leads
// back to the home screen, and in a game it first asks (GameScreen listens
// for "lumi:back").
const DEEP = new Set(['game', 'results', 'move', 'album', 'wardrobe', 'shapes'])
// Screens with a HUD bar carry the music switch in it
const HAS_HUD = new Set(['home', 'game', 'move', 'album', 'wardrobe', 'shapes'])

function useBackButton() {
  const { state, dispatch } = useApp()
  const screenRef = useRef(state.screen)
  screenRef.current = state.screen
  const ignorePop = useRef(false)

  useEffect(() => {
    const deep = DEEP.has(state.screen)
    if (deep && !window.history.state?.lumi) window.history.pushState({ lumi: true }, '')
    else if (!deep && window.history.state?.lumi) { ignorePop.current = true; window.history.back() }
  }, [state.screen])

  useEffect(() => {
    const onPop = () => {
      if (ignorePop.current) { ignorePop.current = false; return }
      if (screenRef.current === 'game') {
        window.history.pushState({ lumi: true }, '')
        window.dispatchEvent(new Event('lumi:back'))
      } else if (DEEP.has(screenRef.current)) {
        dispatch({ type: 'NAVIGATE', payload: 'home' })
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [dispatch])
}

// Every screen begins at its top: the window kept the scroll of the screen
// before, and the album opened at its last, empty pages.
function FromTop({ children }) {
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [])
  return children
}

function Router() {
  const { state } = useApp()
  useBackButton()

  const screens = {
    welcome:  <WelcomeScreen />,
    profile:  <ProfileScreen />,
    home:     <HomeScreen />,
    game:     <GameScreen />,
    results:  <ResultsScreen />,
    move:     <MoveBreakScreen />,
    album:    <AlbumScreen />,
    wardrobe: <WardrobeScreen />,
    shapes:   <ShapesScreen />,
  }

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={state.screen}
          variants={slideVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ minHeight: '100dvh', width: '100%' }}
        >
          <FromTop>{screens[state.screen] ?? <WelcomeScreen />}</FromTop>
        </motion.div>
      </AnimatePresence>
      {!HAS_HUD.has(state.screen) && (
        <MusicButton style={{ position: 'fixed', top: 12, right: 12, zIndex: 50 }} />
      )}
      <LegalHost />
      {/* back from the checkout (?kauf=…): nothing without that parameter */}
      <CheckoutReturn />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <MusicProvider>
        <Router />
      </MusicProvider>
    </AppProvider>
  )
}
