import { ArrowRight } from 'lucide-react'
import { Section } from '@/components/layout/Section'
import { FadeIn } from '@/components/ui/TextReveal'
import { Button } from '@/components/ui/Button'

const points = [
    {
        title: 'Learns from how you watch',
        description: 'A complete view teaches it far more than a clickbait tap. Videos you finish boost related recommendations, while quick skips lower relevance.',
    },
    {
        title: 'Builds a feed that does not loop',
        description: 'Your subscriptions, related topics, and niche interests form a dynamic rotation. Completed videos cycle out so you never see the same stale feed twice.',
    },
    {
        title: 'Complete on-device transparency',
        description: 'The Your Taste screen exposes your profile maturity, top channels, and learned topics. You can boost, mute, or wipe everything with a single tap.',
    },
]

export function NeuroEngine() {
    return (
        <Section id="neuro-engine" fullHeight={false} className="bg-bg-secondary border-b border-border-subtle py-24 md:py-32">
            <div className="max-w-7xl mx-auto px-4 md:px-8">
                <FadeIn>
                    <div className="mb-16 md:mb-20 max-w-3xl">
                        <p className="kicker mb-4">03 &middot; The Engine</p>
                        <h2 className="text-4xl md:text-5xl font-semibold tracking-[-0.035em] leading-[1.02] text-text-primary mb-6">
                            It learns what you like.{' '}
                            <span className="whitespace-nowrap font-serif italic font-normal tracking-[-0.01em] text-text-muted">It tells no one.</span>
                        </h2>
                        <p className="text-lg text-text-secondary leading-relaxed">
                            OpenTube builds your personal feed entirely on-device from your playback habits.
                            Everything is computed locally on your phone hardware and never uploaded to any remote server.
                        </p>
                    </div>
                </FadeIn>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
                    <div className="lg:col-span-7">
                        {points.map((point, i) => (
                            <FadeIn key={point.title} delay={i * 0.08}>
                                <div className={`py-7 ${i > 0 ? 'border-t border-border-subtle' : 'pt-0'}`}>
                                    <h3 className="text-xl md:text-2xl font-semibold tracking-[-0.02em] text-text-primary mb-2">{point.title}</h3>
                                    <p className="text-text-secondary leading-relaxed max-w-xl">{point.description}</p>
                                </div>
                            </FadeIn>
                        ))}
                        <FadeIn delay={0.25}>
                            <Button to="/how-it-works" variant="primary" size="md" className="mt-6" icon={<ArrowRight className="w-4 h-4" />}>
                                How OpenTube recommends content
                            </Button>
                        </FadeIn>
                    </div>

                    <FadeIn delay={0.15} className="lg:col-span-5 flex justify-center">
                        <figure className="w-[min(72vw,300px)]">
                            <div className="rounded-[36px] bg-[#1a1716] p-[7px] border border-border-subtle shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)]">
                                <img
                                    src="/screenshots/YourTaste.webp"
                                    alt="The Your taste screen in OpenTube: Profile maturity, taste shape, and interest topics"
                                    width={575}
                                    height={1237}
                                    loading="lazy"
                                    className="block w-full h-auto rounded-[29px]"
                                />
                            </div>
                            <figcaption className="kicker mt-4 text-center">Settings &rsaquo; Your taste</figcaption>
                        </figure>
                    </FadeIn>
                </div>
            </div>
        </Section>
    )
}

export default NeuroEngine
