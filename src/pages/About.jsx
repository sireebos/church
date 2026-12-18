import { BookOpen, Compass, Heart, Users } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { useSiteContent } from '../lib/useSiteContent.js';

const BELIEFS = [
  {
    num: '01',
    icon: BookOpen,
    title: 'Scripture-Rooted Teaching',
    description: 'We believe the Bible is God’s trustworthy word, guiding our faith, ethics, and everyday discipleship.',
  },
  {
    num: '02',
    icon: Heart,
    title: 'Grace & Reconciliation',
    description: 'Because we have been freely loved in Christ, we extend patience, forgiveness, and hospitality to all.',
  },
  {
    num: '03',
    icon: Users,
    title: 'Multigenerational Family',
    description: 'Children, students, young professionals, parents, and seniors belong together in one church family.',
  },
  {
    num: '04',
    icon: Compass,
    title: 'Neighborhood Mission',
    description: 'We partner with local schools, shelters, and families for the tangible good of our city.',
  },
];

const LEADERS = [
  {
    name: 'Pastor Daniel Whitfield',
    role: 'Lead Pastor',
    bio: 'Serving since 2014, Daniel loves preaching through books of the Bible, mentoring young leaders, and morning coffee.',
    image: '/images/pastor-portrait.jpg',
  },
  {
    name: 'Elena Morales',
    role: 'Director of Outreach & Care',
    bio: 'Elena coordinates our Saturday Community Pantry, hospital visitation teams, and local school partnerships.',
    image: '/images/outreach-fellowship.jpg',
  },
  {
    name: 'Marcus Chen',
    role: 'Worship & Youth Pastor',
    bio: 'Marcus leads Sunday acoustic worship and mentors our Anchored middle and high school students.',
    image: '/images/community-worship.jpg',
  },
];

export default function About() {
  const { content } = useSiteContent();
  const about = content.about || {};

  return (
    <>
      <Seo
        title="About Us — The Heroes Faith Gospel Church Inc"
        description="Learn about the story, mission, core beliefs, and pastoral leadership of The Heroes Faith Gospel Church Inc."
      />

      <section className="border-b border-[var(--line)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Who We Are</p>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-6xl">
            Our Story, Mission &amp; Beliefs
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-2)] sm:text-base">{about.storyBody}</p>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className=" border border-[var(--line)] bg-[var(--surface)] p-6">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">Our Mission</p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--ink)]">{about.mission}</p>
            </div>
            <div className=" border border-[var(--line)] bg-[var(--surface)] p-6">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">Our Vision</p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--ink)]">{about.vision}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Core Convictions</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink)]">What Shapes Us</h2>
        <div className="mt-6 grid gap-px overflow-hidden  border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
          {BELIEFS.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-[var(--ink)]" />
                  <span className="font-mono text-[11px] text-[var(--ink-2)]">{b.num}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[var(--ink)]">{b.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-2)]">{b.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[var(--raise)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Leadership</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink)]">Pastoral &amp; Staff Team</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {LEADERS.map((leader) => (
              <div
                key={leader.name}
                className="overflow-hidden  border border-[var(--line)] bg-[var(--surface)]"
              >
                <img src={leader.image} alt={leader.name} className="h-60 w-full border-b border-[var(--line)] object-cover" />
                <div className="p-5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">{leader.role}</p>
                  <h3 className="mt-1 text-sm font-semibold text-[var(--ink)]">{leader.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-2)]">{leader.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
