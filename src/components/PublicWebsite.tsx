import React, { useMemo, useState } from 'react';
import {
  BUDGET_RANGES,
  BudgetRange,
  COMPANY_NAME,
  CONFIGURATIONS,
  Configuration,
  MICRO_MARKETS,
  POPULAR_PROJECTS,
} from '../types/crm';
import { submitWebsiteInquiry } from '../services/firestoreService';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  X,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';

interface PublicWebsiteProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  onOpenCrm: () => void;
  onOpenAdminInquiries?: () => void;
}

type ProjectCategory = 'all' | 'mid' | 'luxury' | 'commercial';

interface FeaturedProject {
  id: string;
  name: string;
  microMarket: string;
  configurationsLabel: string;
  defaultConfiguration: Configuration;
  budgetRange: BudgetRange;
  possession: string;
  reraId: string;
  summary: string;
  category: Exclude<ProjectCategory, 'all'>;
  image: string;
  imageAlt: string;
}

const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    id: 'kohinoor-westview',
    name: 'Kohinoor Westview Reserve',
    microMarket: 'Baner',
    configurationsLabel: '3 BHK & 4 BHK',
    defaultConfiguration: '3 BHK',
    budgetRange: '₹1.2Cr - ₹2Cr',
    possession: 'Dec 2027',
    reraId: 'P52100049821',
    summary:
      'Corner ventilation residences off Baner High Street with direct access to Mumbai-Bengaluru Highway.',
    category: 'luxury',
    image: '/src/assets/images/project_baner_luxury_1795632668611.jpg',
    imageAlt: 'Kohinoor Westview Reserve luxury high-rise residential towers in Baner Pune',
  },
  {
    id: 'godrej-hillside',
    name: 'Godrej Hillside Park',
    microMarket: 'Mahalunge',
    configurationsLabel: '2 BHK & 3 BHK',
    defaultConfiguration: '2 BHK',
    budgetRange: '₹80L - ₹1.2Cr',
    possession: 'Mar 2027',
    reraId: 'P52100034218',
    summary:
      'Integrated township overlooking Baner-Mahalunge greens with 3-hectare central park and clubhouse.',
    category: 'mid',
    image: '/src/assets/images/project_mahalunge_township_1795632669868.jpg',
    imageAlt: 'Godrej Hillside Park integrated township in Mahalunge Pune',
  },
  {
    id: 'lodha-panache-commercial',
    name: 'Lodha Panache Suites & Plaza',
    microMarket: 'Hinjewadi',
    configurationsLabel: 'Commercial & 3 BHK',
    defaultConfiguration: 'Commercial',
    budgetRange: '₹1.2Cr - ₹2Cr',
    possession: 'Sep 2027',
    reraId: 'P52100051104',
    summary:
      'Grade-A high-street retail and boutique office suites at Hinjewadi Phase 1 IT corridor.',
    category: 'commercial',
    image: '/src/assets/images/project_hinjewadi_commercial_1795632675898.jpg',
    imageAlt: 'Lodha Panache commercial and mixed-use glass facade plaza in Hinjewadi Pune',
  },
  {
    id: 'supreme-estia',
    name: 'Supreme Estia Sky Residences',
    microMarket: 'Baner',
    configurationsLabel: '4 BHK & Duplex',
    defaultConfiguration: '4 BHK',
    budgetRange: '₹2Cr+',
    possession: 'Jun 2028',
    reraId: 'P52100046790',
    summary:
      'Low-density private-elevator residences designed for families seeking expansive decks in Baner.',
    category: 'luxury',
    image: '/src/assets/images/hero_xenith_residences_1795632666858.jpg',
    imageAlt: 'Supreme Estia Sky Residences twilight architecture in Baner Pune',
  },
];

const MICRO_MARKET_GUIDE = [
  {
    name: 'Baner',
    band: '₹1.2Cr - ₹2Cr',
    config: '3 BHK' as Configuration,
    note: 'High Street dining, expressway access, strong end-user appreciation.',
  },
  {
    name: 'Mahalunge',
    band: '₹80L - ₹1.2Cr',
    config: '2 BHK' as Configuration,
    note: 'PMRDA hi-tech city corridor with integrated Grade-A townships.',
  },
  {
    name: 'Hinjewadi',
    band: '₹80L - ₹1.2Cr',
    config: '2 BHK' as Configuration,
    note: 'Pune IT hub with consistent rental yield and Metro Line 3 connectivity.',
  },
  {
    name: 'Balewadi',
    band: '₹1.2Cr - ₹2Cr',
    config: '3 BHK' as Configuration,
    note: 'Premium residential pockets near Balewadi High Street and sports complex.',
  },
  {
    name: 'Wakad',
    band: '₹80L - ₹1.2Cr',
    config: '2 BHK' as Configuration,
    note: 'Established social infrastructure connecting PCMC and Pune West.',
  },
  {
    name: 'Ravet',
    band: '₹60L - ₹80L',
    config: '2 BHK' as Configuration,
    note: 'Expressway gateway corridor with spacious value-segment family homes.',
  },
];

const ADVISORY_STEPS = [
  {
    step: '01.',
    title: 'Requirement & Budget Audit',
    detail:
      'We benchmark carpet area, floor-rise, stamp duty, and possession timelines before shortlisting any project.',
  },
  {
    step: '02.',
    title: 'RERA & Title Verification',
    detail:
      'Every recommended project is checked for MahaRERA registration, developer delivery track record, and sanctioned plans.',
  },
  {
    step: '03.',
    title: 'Curated Site Visits',
    detail:
      'Compare 3–4 shortlisted properties in a single structured itinerary with transparent side-by-side cost sheets.',
  },
  {
    step: '04.',
    title: 'Rate Negotiation & Closing',
    detail:
      'Direct developer desk coordination for inventory preference, payment schedule optimization, and home loan execution.',
  },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  isAuthenticated,
  isAdmin,
  onOpenCrm,
  onOpenAdminInquiries,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [category, setCategory] = useState<ProjectCategory>('all');

  // Inquiry form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [configuration, setConfiguration] = useState<Configuration>('3 BHK');
  const [budgetRange, setBudgetRange] = useState<BudgetRange>('₹1.2Cr - ₹2Cr');
  const [targetLocation, setTargetLocation] = useState<string>('Baner');
  const [projectInterest, setProjectInterest] = useState<string>(
    'Kohinoor Westview Reserve (Baner)'
  );
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    id: string;
    name: string;
    project: string;
    location: string;
  } | null>(null);

  const visibleProjects = useMemo(() => {
    if (category === 'all') return FEATURED_PROJECTS;
    return FEATURED_PROJECTS.filter((p) => p.category === category);
  }, [category]);

  const scrollToInquiry = (prefill?: {
    project?: string;
    location?: string;
    config?: Configuration;
    budget?: BudgetRange;
  }) => {
    if (prefill?.project) setProjectInterest(prefill.project);
    if (prefill?.location) setTargetLocation(prefill.location);
    if (prefill?.config) setConfiguration(prefill.config);
    if (prefill?.budget) setBudgetRange(prefill.budget);
    setSubmittedRef(null);
    setSubmitError(null);
    const el = document.getElementById('book-visit');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const digits = mobileNumber.replace(/\D/g, '');
    if (!firstName.trim() || !lastName.trim()) {
      setSubmitError('Please enter both your first name and last name.');
      return;
    }
    if (digits.length < 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitWebsiteInquiry({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        configuration,
        budgetRange,
        targetLocation,
        projectInterest: projectInterest.trim(),
        notes: notes.trim(),
      });
      setSubmittedRef({
        id,
        name: `${firstName.trim()} ${lastName.trim()}`,
        project: projectInterest.trim() || `${configuration} in ${targetLocation}`,
        location: targetLocation,
      });
      setFirstName('');
      setLastName('');
      setMobileNumber('');
      setEmail('');
      setNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? 'Could not submit your inquiry right now. Please try again in a moment.'
          : 'Submission failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand (Single clean element, no subtitle or badge) */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-slate-900 font-bold text-base tracking-tight whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </span>
            <span>{COMPANY_NAME}</span>
          </a>

          {/* Zone 2: Nav Links */}
          <nav
            aria-label="Primary website navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#projects"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Projects
            </a>
            <a
              href="#micro-markets"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Micro-Markets
            </a>
            <a
              href="#advisory"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Advisory
            </a>
            <a
              href="#book-visit"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Book Visit
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCrm}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open CRM' : 'Team CRM Login'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-2">
            {[
              { href: '#projects', label: 'Projects' },
              { href: '#micro-markets', label: 'Micro-Markets' },
              { href: '#advisory', label: 'Advisory' },
              { href: '#book-visit', label: 'Book Visit' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section: 2-Column items-stretch Architectural Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                Pune Real Estate Channel Partner &amp; Advisory
              </p>
              <h1
                className="font-bold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Curated residences and commercial assets across Pune West.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {COMPANY_NAME} advises homebuyers and investors on RERA-registered Grade-A launches
                across Baner, Balewadi, Mahalunge, Hinjewadi, and Wakad—with transparent cost
                sheets, escorted site visits, and zero buyer brokerage on primary inventory.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToInquiry()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Schedule a Site Visit
                </button>
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
                >
                  Explore Featured Projects
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-slate-800" />
                  MahaRERA Verified Inventory
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-800" />
                  Baner High Street Advisory Desk
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
                <img
                  src="/src/assets/images/hero_xenith_residences_1795632666858.jpg"
                  alt="Luxury contemporary residential towers curated by Xenith Property Advisory in Pune West"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5 sm:p-6">
                  <p className="text-xs font-medium text-slate-200">
                    Baner · Balewadi · Mahalunge · Hinjewadi
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    Direct Developer Inventory &amp; Verified Floor Plans
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-12 lg:mt-16 border-y border-slate-200 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                25+
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Grade-A developer mandates across Pune
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                ₹480 Cr+
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Residential &amp; commercial advisory volume
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                9
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                High-growth Pune micro-markets tracked
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                0%
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Buyer brokerage on primary developer launches
              </p>
            </div>
          </div>
        </section>

        {/* Featured Projects Section */}
        <section id="projects" className="bg-white border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                  Featured Portfolio
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Handpicked projects with verified possession timelines
                </h2>
              </div>

              {/* Clean Segmented Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 border border-slate-200 bg-stone-50 p-1 rounded-lg self-start md:self-auto">
                {[
                  { id: 'all', label: 'All Projects' },
                  { id: 'mid', label: '2 & 3 BHK' },
                  { id: 'luxury', label: '4 BHK & Luxury' },
                  { id: 'commercial', label: 'Commercial' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id as ProjectCategory)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      category === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {visibleProjects.map((project) => (
                <article
                  key={project.id}
                  className="bg-stone-50/70 rounded-xl border border-slate-200 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-slate-900 overflow-hidden border-b border-slate-200">
                    <img
                      src={project.image}
                      alt={project.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-slate-600">
                        {project.microMarket} · {project.configurationsLabel} ·{' '}
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {project.budgetRange}
                        </span>
                      </p>
                      <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                        {project.name}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{project.summary}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Possession {project.possession} · RERA {project.reraId}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          scrollToInquiry({
                            project: `${project.name} (${project.microMarket})`,
                            location: project.microMarket,
                            config: project.defaultConfiguration,
                            budget: project.budgetRange,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Book Site Visit
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Asymmetric Micro-Markets & Numbered Advisory Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Micro-Markets Directory */}
            <div id="micro-markets" className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                  Micro-Market Intelligence
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Pune corridors we actively cover
                </h2>
                <p className="text-sm text-slate-600">
                  Select a corridor below to request current availability, carpet-area comparisons,
                  and developer pricing sheets.
                </p>
              </div>

              <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl px-5">
                {MICRO_MARKET_GUIDE.map((market) => (
                  <button
                    key={market.name}
                    type="button"
                    onClick={() =>
                      scrollToInquiry({
                        location: market.name,
                        config: market.config,
                        budget: market.band as BudgetRange,
                        project: `${market.name} Curated Shortlist`,
                      })
                    }
                    className="w-full py-4 text-left flex items-start justify-between gap-4 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                          {market.name}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                          {market.band}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{market.note}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5 transition-colors" />
                  </button>
                ))}
              </div>
            </div>

            {/* Numbered Advisory Workflow */}
            <div id="advisory" className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                  How We Work
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Structured buying advisory from shortlist to registration
                </h2>
                <p className="text-sm text-slate-600">
                  Every client inquiry flows directly into our {COMPANY_NAME} CRM so a dedicated
                  senior advisor tracks follow-ups, site visits, and developer negotiations.
                </p>
              </div>

              <div className="space-y-6 pt-2">
                {ADVISORY_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="grid grid-cols-12 gap-4 pb-6 border-b border-slate-200 last:border-b-0"
                  >
                    <div className="col-span-2 font-mono text-lg font-bold text-blue-700 tabular-nums">
                      {item.step}
                    </div>
                    <div className="col-span-10 space-y-1">
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Firestore Property Inquiry & Site Visit Form */}
        <section id="book-visit" className="bg-slate-900 text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Advisory Desk Context */}
              <div className="lg:col-span-5 space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-400">
                  Book a Private Consultation
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                  Request floor plans, cost sheets, or a weekend site visit
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Submit your requirement below. Your inquiry is logged live into our{' '}
                  {COMPANY_NAME} advisory desk and assigned immediately to a micro-market
                  specialist.
                </p>

                <div className="pt-4 border-t border-slate-800 space-y-4 text-sm text-slate-300">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">Baner High Street Advisory Office</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Level 4, Amar Business Zone, Baner Road, Pune 411045 · Open 9:30 AM – 8:00
                        PM IST
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                    <a
                      href="tel:+919822014500"
                      className="font-mono text-sm text-white hover:text-blue-300 transition-colors"
                    >
                      +91 98220 14500
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                    <a
                      href="https://wa.me/919822014500?text=Hello%20Xenith%20Property%20Advisory%2C%20I%20would%20like%20to%20schedule%20a%20site%20visit%20in%20Pune%20West."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-emerald-300 hover:text-emerald-200 transition-colors"
                    >
                      Message Advisory Desk on WhatsApp
                    </a>
                  </div>
                </div>
              </div>

              {/* Right Live Form Card */}
              <div className="lg:col-span-7 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 sm:p-8">
                {submittedRef ? (
                  <div className="py-6 space-y-5">
                    <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-mono text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                        Reference #{submittedRef.id.slice(0, 8).toUpperCase()}
                      </p>
                      <h3 className="text-xl font-bold text-slate-900">
                        Site visit request received, {submittedRef.name}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Your inquiry for{' '}
                        <span className="font-semibold text-slate-900">{submittedRef.project}</span>{' '}
                        ({submittedRef.location}) has been logged into the {COMPANY_NAME} CRM desk.
                        An advisor will reach out shortly with updated availability and cost sheets.
                      </p>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setSubmittedRef(null)}
                        className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors"
                      >
                        Submit Another Inquiry
                      </button>
                      {isAdmin && onOpenAdminInquiries && (
                        <button
                          type="button"
                          onClick={onOpenAdminInquiries}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
                        >
                          Open Website Inquiries in CRM
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitInquiry} className="space-y-4">
                    <div className="pb-2 border-b border-slate-100">
                      <h3 className="text-lg font-bold text-slate-900">
                        Property &amp; Site Visit Inquiry
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        All fields marked * are required. Your details are kept strictly
                        confidential.
                      </p>
                    </div>

                    {submitError && (
                      <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          First Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g., Siddharth"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="e.g., Kulkarni"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={20}
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          placeholder="+91 98XXX XXXXX"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          maxLength={160}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Configuration
                        </label>
                        <select
                          value={configuration}
                          onChange={(e) => setConfiguration(e.target.value as Configuration)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        >
                          {CONFIGURATIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Budget Range
                        </label>
                        <select
                          value={budgetRange}
                          onChange={(e) => setBudgetRange(e.target.value as BudgetRange)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        >
                          {BUDGET_RANGES.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Preferred Micro-Market
                        </label>
                        <select
                          value={targetLocation}
                          onChange={(e) => setTargetLocation(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                        >
                          {MICRO_MARKETS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Project of Interest
                      </label>
                      <input
                        type="text"
                        list="xenith-project-options"
                        maxLength={140}
                        value={projectInterest}
                        onChange={(e) => setProjectInterest(e.target.value)}
                        placeholder="Select or type a project name"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      />
                      <datalist id="xenith-project-options">
                        {POPULAR_PROJECTS.map((proj) => (
                          <option key={proj} value={proj} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Preferred Visit Timing or Requirements
                      </label>
                      <textarea
                        rows={3}
                        maxLength={600}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g., Looking for ready-to-move or 2027 possession, available Saturday 11 AM for site visit."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                    >
                      {submitting
                        ? 'Submitting Inquiry to Advisory Desk...'
                        : 'Request Site Visit & Cost Sheet'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Architectural Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">{COMPANY_NAME}</p>
            <p className="text-xs text-slate-500">
              Authorized Real Estate Channel Partner · Baner Road, Pune 411045
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
            <a href="#projects" className="hover:text-slate-900">
              Featured Projects
            </a>
            <a href="#micro-markets" className="hover:text-slate-900">
              Micro-Markets
            </a>
            <a href="#book-visit" className="hover:text-slate-900">
              Book Site Visit
            </a>
            <PWAInstallButton variant="light" />
            <button
              type="button"
              onClick={onOpenCrm}
              className="text-blue-700 hover:text-blue-900 font-semibold"
            >
              {isAuthenticated ? 'Return to CRM Workspace' : 'Team CRM Portal'}
            </button>
          </div>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
};
