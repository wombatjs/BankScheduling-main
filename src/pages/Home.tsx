import { ArrowRight, Building2, CalendarClock, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { button, card, heroPanel, page, sectionText, sectionTitle } from '../styles/shared';

const heroGrid = "grid items-stretch gap-6 lg:grid-cols-[1.25fr_0.95fr]";

const heroEyebrow = "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/90";

const heroTitle = "mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl";

const heroBody = "mt-5 max-w-2xl text-base leading-8 text-white/82 sm:text-lg";

const heroActions = "mt-8 flex flex-wrap gap-3";

const heroSupport = "rounded-[30px] border border-[var(--line)] bg-[rgba(255,255,255,0.84)] p-6 shadow-[var(--shadow-card)]";

const statGrid = "mt-5 grid gap-4 sm:grid-cols-3";

const statTile = "rounded-[22px] border border-white/12 bg-white/10 p-4";

const flowGrid = "mt-8 grid gap-5 md:grid-cols-3";

const flowNumber = "inline-flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(0,102,60,0.12)] text-sm font-bold text-[var(--brand-strong)]";

function Home() {
  return (
    <div className={page}>
      <section className={heroGrid}>
        <div className={heroPanel}>
          <div className={heroEyebrow}>
            <CalendarClock size={16} />
            Bank appointments made simple
          </div>

          <h1 className={heroTitle}>
            Reserve a banker appointment in minutes with live branch and time availability.
          </h1>

          <p className={heroBody}>
            Pick a topic, see which branches support it, choose from open 30-minute slots, and
            confirm your visit with a clean, guided flow.
          </p>

          <div className={heroActions}>
            <Link to="/appointments/create" className={button}>
              Start Booking
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className={statGrid}>
            <div className={statTile}>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/68">Topics</p>
              <p className="mt-3 text-2xl font-bold">Database-driven</p>
            </div>
            <div className={statTile}>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/68">Branch Match</p>
              <p className="mt-3 text-2xl font-bold">Filtered instantly</p>
            </div>
            <div className={statTile}>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/68">Availability</p>
              <p className="mt-3 text-2xl font-bold">30-minute slots</p>
            </div>
          </div>
        </div>

        <aside className={heroSupport}>
          <div className="flex items-center gap-3 text-[var(--brand-strong)]">
            <Building2 size={20} />
            <span className="text-sm font-semibold uppercase tracking-[0.16em]">Booking flow</span>
          </div>

          <h2 className="mt-5 text-2xl font-bold tracking-tight text-[var(--ink-strong)]">
            Everything needed to reserve an in-branch meeting.
          </h2>

          <div className="mt-6 space-y-4">
            {[
              'Choose a banking topic from the available appointment reasons.',
              'See only the branches that support that topic.',
              'Select a live 30-minute time that has not already been reserved.',
              'Submit your details and land on a confirmation page immediately.'
            ].map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-[22px] border border-[var(--line)] bg-white/80 p-4">
                <CheckCircle2 size={18} className="mt-1 text-[var(--brand)]" />
                <p className="text-sm leading-7 text-[var(--ink-soft)]">{item}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="mt-10">
        <h2 className={sectionTitle}>How booking works</h2>
        <p className={sectionText + " mt-3 max-w-2xl"}>
          The experience stays intentionally simple so customers can move from selecting a topic to
          locking in a confirmed appointment without guesswork.
        </p>

        <div className={flowGrid}>
          {[
            {
              step: '01',
              title: 'Start with your topic',
              body: 'Customers first choose what they need help with, like home loans or everyday banking.'
            },
            {
              step: '02',
              title: 'Pick a supporting branch',
              body: 'Branch options are filtered so only locations that handle that topic remain selectable.'
            },
            {
              step: '03',
              title: 'Claim an open slot',
              body: 'Available 30-minute times are loaded live, then the customer confirms the appointment details.'
            }
          ].map((item) => (
            <div key={item.step} className={card}>
              <div className={flowNumber}>{item.step}</div>
              <h3 className="mt-5 text-xl font-bold text-[var(--ink-strong)]">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;
