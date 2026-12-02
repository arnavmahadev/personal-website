import SectionWrapper from './ui/SectionWrapper'
import SectionHeading from './ui/SectionHeading'
import GitHubCalendar from './ui/GitHubCalendar'
import { ArrowUpRight } from 'lucide-react'
import { SOCIALS } from '@/content'

const linkClass =
  'text-foreground underline decoration-border underline-offset-4 hover:decoration-primary transition-colors'

export default function About() {
  return (
    <SectionWrapper id="about">
      <div>
        <SectionHeading title="About" />

        <div className="space-y-4 text-muted-foreground text-base leading-relaxed">
          <p>
            I&apos;m an undergraduate at UC Berkeley studying{' '}
            <a href="#coursework" className={linkClass}>Electrical Engineering &amp; Computer Science</a>.
            I&apos;m interested in software engineering and backend systems.
          </p>
          <p>
            I enjoy building systems that are technically sound but also helpful
            for people. Most of my <a href="#projects" className={linkClass}>projects</a> involve some mix of full-stack
            development, data organization, and clean system design.
          </p>
          <p>
            Currently, I&apos;m a{' '}
            <a href="#experience" className={linkClass}>Software Engineering Intern at LG NOVA</a>, where I work across a
            Flask/PostgreSQL backend and a React/TypeScript frontend. In summer 2027, I&apos;ll be joining
            Wealthfront as a Software Engineering Intern.
          </p>
          <p>
            I previously interned at iPick.ai, where I built an LLM-based portfolio optimizer, a
            reinforcement learning pipeline of trading agents, and a graph-based platform that visualizes
            relationships between thousands of companies. I also built a custom ACH payment system and
            Shopify integrations at Maadhev LLC, and worked on Claythis&apos;s AI-driven 3D model
            generation technology.
          </p>
          <p>
            Away from the keyboard, I&apos;m usually doing something active or yapping with my friends
            about nothing in particular. I&apos;ve played soccer since I was 4 and still jump into pickup
            and intramural games whenever I can, and I&apos;ve been a Barça fan for just as long, for
            better or worse. I also lift regularly. When I&apos;m not doing any of that, I&apos;m probably
            playing video games with the same friends, or planning the next{' '}
            <a href="#adventures" className={linkClass}>trip</a>. The most recent big one was summiting
            Kilimanjaro.
          </p>
        </div>

        {/* The whole card links to GitHub. Wrapping it (rather than an overlay) keeps the cell tooltips working. */}
        <a
          href={SOCIALS.github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Arnav's GitHub profile"
          className="group/github block mt-6 p-5 rounded-xl bg-card border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p className="flex items-center gap-1 text-base font-mono text-muted-foreground uppercase tracking-widest mb-4 group-hover/github:text-foreground transition-colors">
            GitHub Activity
            <ArrowUpRight size={16} aria-hidden className="sm:opacity-0 sm:group-hover/github:opacity-100 transition-opacity" />
          </p>
          <GitHubCalendar />
        </a>
      </div>
    </SectionWrapper>
  )
}
