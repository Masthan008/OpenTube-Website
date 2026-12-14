import { useEffect, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { Home } from '@/pages/Home'
import { ChangelogPage } from '@/pages/Changelog'
import { NotFound } from '@/pages/NotFound'

import { PrivacyPolicy } from '@/pages/PrivacyPolicy'
import { DMCA } from '@/pages/DMCA'
import { About } from '@/pages/About'
import { HowItWorks } from '@/pages/HowItWorks'
import { Download } from '@/pages/Download'
import { WebApp } from '@/pages/WebApp'
import { ScrollToTop } from '@/components/ScrollToTop'
import { DoomsdaySplash, shouldPlayDoomsdaySplash } from '@/components/DoomsdaySplash'
import { isDoomsdayActive, isOfficialWebsiteRoute } from '@/lib/doomsdayEvent'

function App() {
    const location = useLocation()
    const doomActive = isDoomsdayActive() && isOfficialWebsiteRoute(location.pathname)
    const [showSplash, setShowSplash] = useState(
        () => doomActive && shouldPlayDoomsdaySplash()
    )

    useEffect(() => {
        document.documentElement.classList.toggle('theme-doomsday', doomActive)
        const iconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
        if (iconEl) {
            iconEl.href = doomActive ? '/opentube-doomsday-icon.png' : '/opentube-icon.svg'
            iconEl.type = doomActive ? 'image/png' : 'image/svg+xml'
        }
    }, [doomActive])

    return (
        <>
            {showSplash && doomActive && <DoomsdaySplash onComplete={() => setShowSplash(false)} />}
            <ScrollToTop />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/app" element={<WebApp />} />
                <Route path="/web" element={<WebApp />} />
                <Route path="/player" element={<WebApp />} />
                <Route path="/changelog" element={<ChangelogPage />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/dmca" element={<DMCA />} />
                <Route path="/about" element={<About />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/download" element={<Download />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </>
    )
}

export default App
