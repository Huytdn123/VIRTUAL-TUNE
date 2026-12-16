import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import HeroShowcaseSection from '../components/home/HeroShowcaseSection';
import CustomizationShowcaseSection from '../components/home/CustomizationShowcaseSection';
import EcosystemWorkflowSection from '../components/home/EcosystemWorkflowSection';
import SharedFooter from '../components/common/SharedFooter';

const PARTNER_BRANDS = [
  'Apex Dynamics',
  'Brembo Tech',
  'KW Suspension',
  'Motul Labs',
  'BBS Motorsport',
];

const TRADITIONAL_WORKFLOW_POINTS = [
  'Static catalog guesswork & physical mockup delays',
  'High component return rates from caliper & offset mismatches',
  'Manual spreadsheets for pricing & shop bay scheduling',
  'Disjointed supplier procurement & multi-day email quotes',
];

const VIRTUAL_TUNE_WORKFLOW_POINTS = [
  'Real-time 3D PBR visual rendering & dynamic lighting preview',
  'Automated millimeter-level PCD, caliper & fender fitment checks',
  'Live BOM quoting synced with verified inventory & labor hours',
  'Instant parts procurement, batch reservation & bay scheduling',
];

/**
 * Landing page composing modular showcase sections, Light/Dark theme parity,
 * and IntersectionObserver scroll reveals.
 */
export default function HomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll('.reveal-on-scroll'));
    if (!targets.length) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);

  const handleLaunchConfigurator = (slug) => {
    void navigate(slug ? `/configurator?car=${slug}` : '/configurator');
  };

  return (
    <div className="min-h-screen bg-[#ECEFF6] text-[#111319] dark:bg-[#0B0D13] dark:text-[#F4F5F8] transition-colors">
      {/* 1. 3D Showroom Hero */}
      <HeroShowcaseSection onLaunchConfigurator={handleLaunchConfigurator} />

      {/* 2. Trusted Partners Strip */}
      <section className="w-full py-10 border-y border-black/10 dark:border-white/10 bg-[#E5E8F0] dark:bg-[#0D1017] transition-colors">
        <div className="mx-auto max-w-[1440px] px-4 md:px-10">
          <p className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#4C556A] dark:text-[#8E96A8] mb-6">
            Trusted by Top Performance Garages &amp; Automotive Studios
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
            {PARTNER_BRANDS.map((brand) => (
              <span
                key={brand}
                className="text-sm font-bold tracking-widest uppercase text-[#3A4254] dark:text-[#A3ACC2]"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Modular 3D Customization Pillars */}
      <CustomizationShowcaseSection />

      {/* 4. Operational Comparison */}
      <section
        id="fitment-engine"
        className="w-full py-20 lg:py-28 bg-[#E5E8F0] dark:bg-[#0E1118] border-y border-black/10 dark:border-white/10 transition-colors"
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-10">
          <div className="max-w-2xl mb-14 reveal-on-scroll">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#0213B2] dark:text-[#6B8BFF]">
              Operational Comparison
            </span>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold tracking-tight text-[#111319] dark:text-white leading-tight">
              From scattered fitment spreadsheets to instant 3D confidence
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div
              data-preserve-white="true"
              className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#131722] p-8 lg:p-10 shadow-sm reveal-on-scroll"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#ECEFF6] dark:bg-[#1B2030] border border-black/10 dark:border-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4C556A] dark:text-[#9CA3B8]">
                Traditional Offline Build
              </div>
              <h3 className="mt-5 text-xl font-bold text-[#111319] dark:text-white">
                Manual Catalog Guessing &amp; Delays
              </h3>
              <ul className="mt-6 space-y-4">
                {TRADITIONAL_WORKFLOW_POINTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm text-[#4C556A] dark:text-[#A3ACC2]"
                  >
                    <svg
                      className="w-4 h-4 text-[#B42318] dark:text-[#F97066] shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="m15 9-6 6" />
                      <path d="m9 9 6 6" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-preserve-white="true"
              className="rounded-3xl border-2 border-[#0213B2]/35 dark:border-[#3B5BDB]/50 bg-white dark:bg-[#131722] p-8 lg:p-10 shadow-md relative overflow-hidden reveal-on-scroll"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0213B2]/10 dark:bg-[#3B5BDB]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0213B2] dark:text-[#7FA1FF]">
                VirtualTune Ecosystem
              </div>
              <h3 className="mt-5 text-xl font-bold text-[#111319] dark:text-white">
                Automated 3D Fitment &amp; Procurement
              </h3>
              <ul className="mt-6 space-y-4">
                {VIRTUAL_TUNE_WORKFLOW_POINTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm font-medium text-[#111319] dark:text-[#E5E8F0]"
                  >
                    <svg
                      className="w-4 h-4 text-[#0213B2] dark:text-[#7FA1FF] shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Workflow & Ecosystem */}
      <EcosystemWorkflowSection />

      {/* 7. Bottom CTA */}
      <section
        id="demo"
        className="w-full py-20 lg:py-24 bg-[#ECEFF6] dark:bg-[#0B0D13] transition-colors"
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-10">
          <div
            data-preserve-white="true"
            className="rounded-3xl bg-white dark:bg-[#131722] border border-black/10 dark:border-white/10 p-10 md:p-16 text-center text-[#111319] dark:text-white relative overflow-hidden shadow-xl transition-colors"
          >
            <div className="relative z-10 max-w-2xl mx-auto">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#0213B2] dark:text-[#7FA1FF]">
                Enterprise Rollout
              </span>
              <h2 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight text-[#111319] dark:text-white leading-tight">
                Upgrade your tuning business to real-time 3D commerce
              </h2>
              <p className="mt-4 text-base text-[#4C556A] dark:text-white/75 leading-relaxed">
                Start configuring any vehicle in our 3D studio, validate wheel and caliper clearances, and export verified build specifications in minutes.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/configurator"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#0213B2] px-8 text-sm font-semibold text-white hover:bg-[#0319DF] transition-colors"
                >
                  Launch 3D Studio
                </Link>
                <Link
                  to="/cars"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-black/15 dark:border-white/25 px-8 text-sm font-semibold text-[#111319] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  Browse 3D Fleet
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Unified Footer */}
      <SharedFooter />
    </div>
  );
}
