import { LegalPage, type LegalSection, AFFILIATION_NOTICE } from '@/components/layout/LegalPage'

const sections: LegalSection[] = [
    {
        id: 'what-opentube-is',
        title: 'What OpenTube is',
        content: (
            <p>OpenTube is a free, open-source Android client application, licensed under GPL-3.0, that interfaces with YouTube&apos;s public API endpoints. OpenTube does not host, upload, or redistribute copyright-protected media. All streams are delivered directly from YouTube content servers to the client device.</p>
        ),
    },
    {
        id: 'content-on-youtube',
        title: 'Content on YouTube',
        content: (
            <>
                <p>If a video or audio track infringes upon your copyright, the proper venue is YouTube itself. Please follow <a href="https://support.google.com/youtube/answer/2807622" target="_blank" rel="noopener noreferrer">YouTube&apos;s DMCA removal process</a>.</p>
                <p>Once YouTube removes or restricts content from their servers, it becomes unavailable within OpenTube automatically.</p>
            </>
        ),
    },
    {
        id: 'source-code',
        title: 'OpenTube Source Code',
        content: (
            <p>OpenTube source code is published openly on <a href="https://github.com/Masthan008/OpenTube" target="_blank" rel="noopener noreferrer">GitHub</a> under GPL-3.0. If you believe any source material violates your rights, please submit an inquiry or issue on GitHub.</p>
        ),
    },
    {
        id: 'trademarks',
        title: 'Trademarks',
        content: (
            <p>{AFFILIATION_NOTICE} All other trademarks and logos belong to their respective proprietors.</p>
        ),
    },
    {
        id: 'contact',
        title: 'Contact',
        content: (
            <p>Please submit inquiries or notices through the official repository at <a href="https://github.com/Masthan008/OpenTube/issues" target="_blank" rel="noopener noreferrer">github.com/Masthan008/OpenTube/issues</a>.</p>
        ),
    },
]

export function DMCA() {
    return (
        <LegalPage
            kicker="Copyright &amp; DMCA"
            title="Nothing hosted,"
            accent="nothing to take down."
            updated="21 November 2026"
            intro={<p>OpenTube is an open-source client application. It renders publicly available streams directly from YouTube and does not host media files. Review this guidance regarding copyright claims.</p>}
            sections={sections}
        />
    )
}

export default DMCA
