import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'
import { Section } from '@/components/layout/Section'
import { FadeIn } from '@/components/ui/TextReveal'
import { cn } from '@/lib/utils'

const linkClass = 'font-semibold text-text-primary underline underline-offset-4 decoration-text-muted hover:decoration-text-primary'

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{children}</a>
}

function Page({ to, children }: { to: string; children: React.ReactNode }) {
    return <Link to={to} className={linkClass}>{children}</Link>
}

interface Question {
    id: string
    question: string
    answer: React.ReactNode
}

const groups: { label: string; questions: Question[] }[] = [
    {
        label: 'Getting OpenTube',
        questions: [
            {
                id: 'faq-cost',
                question: 'What does OpenTube cost?',
                answer: <>Nothing. Zero ads, no subscription, and no paywalled features. OpenTube is 100% free and open-source under the GPL-3.0 license.</>,
            },
            {
                id: 'faq-install',
                question: 'How do I install OpenTube?',
                answer: <>Visit our <Page to="/download">Download page</Page> to download the release APK for your device architecture (ARM64, Universal, or FOSS). Open the APK on your Android device (Android 8.0+ supported) and confirm installation.</>,
            },
            {
                id: 'faq-updates',
                question: 'How do I get updates?',
                answer: <>The GitHub release build includes a built-in update checker in Settings that notifies you whenever a new release is published. You can also follow our <Ext href="https://github.com/Masthan008/OpenTube/releases">GitHub Releases page</Ext>.</>,
            },
            {
                id: 'faq-import',
                question: 'Can I import my subscriptions and playlists?',
                answer: <>Yes! OpenTube supports importing subscriptions, watch history, and playlists from Google Takeout ZIP files, NewPipe exports, and LibreTube backups. You can also export your OpenTube library anytime.</>,
            },
        ],
    },
    {
        label: 'Share Together & Features',
        questions: [
            {
                id: 'faq-share-together',
                question: 'How does Share Together connect users across different cities?',
                answer: <>Share Together uses a decentralized pool of public Nostr relays with end-to-end PBKDF2/AES-GCM encryption and BIP-340 Schnorr signatures. You don't need to be on the same Wi-Fi. If you are in Hyderabad and your friend is in Chennai, you simply share your 8-character room code (e.g. OT-ABCD-EFGH), and your playback, chat, and reactions sync automatically in real time.</>,
            },
            {
                id: 'faq-origin-island',
                question: 'What is Origin Island?',
                answer: <>Origin Island is a non-intrusive playback pill capsule at the top of the interface inspired by Vivo OriginOS and Oppo Island. It displays active track titles, audio progress waveforms, and quick media controls without obscuring your view.</>,
            },
            {
                id: 'faq-open-animation',
                question: 'What is OpenAnimation?',
                answer: <>OpenAnimation is our fluid choreography system built on Jetpack Compose Material 3 spring curves, providing silky smooth 120Hz transitions when expanding players and opening cards.</>,
            },
        ],
    },
    {
        label: 'Privacy & The Project',
        questions: [
            {
                id: 'faq-account',
                question: 'Do I need a Google account?',
                answer: <>No. OpenTube works completely without Google services or login. Your subscriptions, playlists, and history are kept safely on your device.</>,
            },
            {
                id: 'faq-privacy',
                question: 'Does OpenTube track or collect user data?',
                answer: <>Zero tracking, zero analytics, zero telemetry. All recommendations and history are stored locally in Room databases on your phone hardware. Review our <Page to="/privacy">Privacy Policy</Page> for details.</>,
            },
            {
                id: 'faq-github',
                question: 'Where can I find the source code or report issues?',
                answer: <>The complete source code is hosted on GitHub at <Ext href="https://github.com/Masthan008/OpenTube">Masthan008/OpenTube</Ext>. Feel free to star the repo, open issues, and contribute improvements!</>,
            },
        ],
    },
]

const allIds = groups.flatMap(g => g.questions.map(q => q.id))

export function FAQ() {
    const [open, setOpen] = useState<Set<string>>(() => new Set([allIds[0]]))

    useEffect(() => {
        const openFromHash = () => {
            const id = window.location.hash.slice(1)
            if (!allIds.includes(id)) return
            setOpen(prev => new Set(prev).add(id))
            window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
        }
        openFromHash()
        window.addEventListener('hashchange', openFromHash)
        return () => window.removeEventListener('hashchange', openFromHash)
    }, [])

    const toggle = (id: string) => {
        setOpen(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    return (
        <Section id="faq" fullHeight={false} className="bg-bg-primary border-b border-border-subtle py-24 md:py-32">
            <div className="max-w-7xl mx-auto px-4 md:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
                    <FadeIn className="lg:col-span-4">
                        <div className="lg:sticky lg:top-32">
                            <p className="kicker mb-4">04 &middot; FAQ</p>
                            <h2 className="text-4xl md:text-5xl font-semibold tracking-[-0.035em] leading-[1.02] text-text-primary mb-5">
                                Common{' '}
                                <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">questions.</span>
                            </h2>
                            <p className="text-text-secondary leading-relaxed">
                                Have another question or need assistance? Open a discussion on{' '}
                                <Ext href="https://github.com/Masthan008/OpenTube/issues">GitHub Issues</Ext>.
                            </p>
                        </div>
                    </FadeIn>

                    <div className="lg:col-span-8 space-y-10">
                        {groups.map(group => (
                            <div key={group.label}>
                                <h3 className="kicker mb-4 text-text-primary">{group.label}</h3>
                                <div className="divide-y divide-border-subtle border-y border-border-subtle">
                                    {group.questions.map(q => {
                                        const isOpen = open.has(q.id)
                                        return (
                                            <div key={q.id} id={q.id} className="py-5 scroll-mt-24">
                                                <button
                                                    type="button"
                                                    onClick={() => toggle(q.id)}
                                                    aria-expanded={isOpen}
                                                    aria-controls={`answer-${q.id}`}
                                                    className="w-full flex items-center justify-between text-left gap-4 group"
                                                >
                                                    <span className="font-display text-lg md:text-xl font-semibold tracking-[-0.01em] text-text-primary group-hover:text-accent-primary transition-colors">
                                                        {q.question}
                                                    </span>
                                                    <span className={cn(
                                                        'w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center shrink-0 transition-transform duration-200',
                                                        isOpen && 'rotate-45'
                                                    )}>
                                                        <Plus className="w-4 h-4 text-text-secondary" />
                                                    </span>
                                                </button>

                                                <AnimatePresence initial={false}>
                                                    {isOpen && (
                                                        <motion.div
                                                            id={`answer-${q.id}`}
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="pt-3 text-text-secondary leading-relaxed text-[15px]">
                                                                {q.answer}
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Section>
    )
}

export default FAQ
