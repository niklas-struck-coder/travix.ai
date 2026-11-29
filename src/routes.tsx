import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageTransition } from '@/components/layout/PageTransition'
import { TravixAvatar } from '@/components/chat/TravixAvatar'
import { focusPageHeading } from '@/lib/utils'
import { loadStoredChat } from '@/lib/trip/tripStorage'
import { Home } from '@/pages/Home'
import { KiChat } from '@/pages/KiChat'
import { Flugsuche } from '@/pages/Flugsuche'
import { Hotelsuche } from '@/pages/Hotelsuche'
import { MeineReisen } from '@/pages/MeineReisen'
import { Reiseentwuerfe } from '@/pages/Reiseentwuerfe'
import { Buchung } from '@/pages/Buchung'
import { Urlaubsmodus } from '@/pages/Urlaubsmodus'
import { Favoriten } from '@/pages/Favoriten'
import { Preisalarme } from '@/pages/Preisalarme'
import { Angebote } from '@/pages/Angebote'
import { Aktivitaeten } from '@/pages/Aktivitaeten'
import { Kalender } from '@/pages/Kalender'
import { Warenkorb } from '@/pages/Warenkorb'
import { Profil } from '@/pages/Profil'
import { Einstellungen } from '@/pages/Einstellungen'
import { Hilfe } from '@/pages/Hilfe'
import { ReiseSuche } from '@/pages/ReiseSuche'
import { Dashboard } from '@/pages/Dashboard'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { NichtGefunden } from '@/pages/NichtGefunden'
import { allRoutes } from '@/lib/nav-config'

// Lazy-loaded, not statically imported like the other pages above: this is
// the only page that pulls in Leaflet/React-Leaflet, which alone account for
// a large share of the app's single production bundle (`npm run build` warns
// about chunks over 500 kB) — splitting it into its own chunk keeps that
// weight out of every other route's initial load, since most visits never
// touch the map.
const Kartenansicht = lazy(() =>
  import('@/pages/Kartenansicht').then((module) => ({ default: module.Kartenansicht })),
)

// Shown in place of the map chunk while it loads. Mirrors `PageHeader`'s
// exact title/description so the heading `focusPageHeading` (below) looks
// for is present immediately rather than only once the chunk resolves, and
// reuses the same `role="status"` + `TravixAvatar` "searching" pattern
// already used for in-page loading states (e.g. `FlightResults.tsx`).
function KartenansichtFallback() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kartenansicht" description="Reiseziele auf der Karte" />
      <div role="status" className="flex items-center gap-2">
        <TravixAvatar state="searching" size="sm" />
        <span className="text-sm text-muted-foreground">Karte wird geladen …</span>
      </div>
    </div>
  )
}

const builtRoutes = new Set([
  '/',
  '/ki-chat',
  '/flugsuche',
  '/hotelsuche',
  '/meine-reisen',
  '/buchung',
  '/urlaubsmodus',
  '/entwuerfe',
  '/karte',
  '/favoriten',
  '/preisalarme',
  '/angebote',
  '/aktivitaeten',
  '/kalender',
  '/warenkorb',
  '/profil',
  '/einstellungen',
  '/hilfe',
  '/reise-planen',
  '/dashboard',
])

// The browser tab title was stuck on this one static string from
// index.html on every route — a multi-tab or screen-reader user had no way
// to tell pages apart outside the app itself. Mirrors the same label each
// page already shows as its own <h1> via `PageHeader`/`nav-config.ts`.
const BASE_TITLE = 'Travix – Das intelligenteste digitale Reisebüro'
const NOT_FOUND_TITLE = 'Seite nicht gefunden – Travix'

function getPageTitle(pathname: string): string {
  if (pathname === '/') return BASE_TITLE
  // Buchung.tsx's own <h1> (via PageHeader) shows the trip's destination
  // once one exists, not the generic nav-config label "Reiseplan" — so the
  // tab title has to follow suit, or a user with two trips open in two
  // tabs (or a screen reader announcing the tab) can no longer tell them
  // apart, defeating the exact point of this per-page-title feature.
  if (pathname === '/buchung') {
    const destination = loadStoredChat()?.trip.destination
    if (destination) return `${destination} – Travix`
  }
  const route = allRoutes.find((item) => item.path === pathname)
  if (!route) return NOT_FOUND_TITLE
  return `${route.label} – Travix`
}

export function AppRoutes() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    document.title = getPageTitle(location.pathname)
  }, [location.pathname])

  return (
    <AppShell>
      {/* Screen readers get no "new page" announcement from a client-side
          route change on their own. `onExitComplete` fires once the old
          page has finished exiting and been removed from the DOM, but
          React only mounts the new page in the commit right after that —
          so the new <h1> isn't in the DOM yet when this callback itself
          runs. Deferring one frame lets that mount happen first; firing
          this from the `scrollTo` effect above instead would focus the
          *old*, still-exiting heading, since that effect runs immediately
          on path change. */}
      <AnimatePresence
        mode="wait"
        onExitComplete={() => requestAnimationFrame(focusPageHeading)}
      >
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/ki-chat" element={<PageTransition><KiChat /></PageTransition>} />
          <Route path="/flugsuche" element={<PageTransition><Flugsuche /></PageTransition>} />
          <Route path="/hotelsuche" element={<PageTransition><Hotelsuche /></PageTransition>} />
          <Route path="/meine-reisen" element={<PageTransition><MeineReisen /></PageTransition>} />
          <Route path="/entwuerfe" element={<PageTransition><Reiseentwuerfe /></PageTransition>} />
          <Route path="/buchung" element={<PageTransition><Buchung /></PageTransition>} />
          <Route path="/urlaubsmodus" element={<PageTransition><Urlaubsmodus /></PageTransition>} />
          <Route
            path="/karte"
            element={
              <PageTransition>
                <Suspense fallback={<KartenansichtFallback />}>
                  <Kartenansicht />
                </Suspense>
              </PageTransition>
            }
          />
          <Route path="/favoriten" element={<PageTransition><Favoriten /></PageTransition>} />
          <Route path="/preisalarme" element={<PageTransition><Preisalarme /></PageTransition>} />
          <Route path="/angebote" element={<PageTransition><Angebote /></PageTransition>} />
          <Route path="/aktivitaeten" element={<PageTransition><Aktivitaeten /></PageTransition>} />
          <Route path="/kalender" element={<PageTransition><Kalender /></PageTransition>} />
          <Route path="/warenkorb" element={<PageTransition><Warenkorb /></PageTransition>} />
          <Route path="/profil" element={<PageTransition><Profil /></PageTransition>} />
          <Route path="/einstellungen" element={<PageTransition><Einstellungen /></PageTransition>} />
          <Route path="/hilfe" element={<PageTransition><Hilfe /></PageTransition>} />
          <Route path="/reise-planen" element={<PageTransition><ReiseSuche /></PageTransition>} />
          <Route path="/dashboard" element={<PageTransition><Dashboard /></PageTransition>} />
          {allRoutes
            .filter((item) => !builtRoutes.has(item.path))
            .map((item) => (
              <Route
                key={item.path}
                path={item.path}
                element={
                  <PageTransition>
                    <PlaceholderPage title={item.label} description={item.description} icon={item.icon} />
                  </PageTransition>
                }
              />
            ))}
          <Route path="*" element={<PageTransition><NichtGefunden /></PageTransition>} />
        </Routes>
      </AnimatePresence>
    </AppShell>
  )
}
