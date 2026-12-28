import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Globe,
  Menu,
  X,
  ArrowRight,
  AlertTriangle,
  Truck,
  Compass,
  Languages,
  BarChart3,
  TrendingUp,
  Calculator,
  Handshake,
  CheckCircle2,
  Sparkles,
  CloudSun,
  PieChart,
  Bot,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { FloatingAssistant } from '../components/FloatingAssistant';

const problemIcons = [AlertTriangle, Truck, Compass, Languages];
const solutionIcons = [BarChart3, TrendingUp, Calculator, Languages, Handshake, CloudSun];

export function Home() {
  const { t, lang, toggleLanguage } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState({ crops: 0, markets: 0 });
  const h = t.home;

  useEffect(() => {
    Promise.all([
      apiClient.get('/mandi/crops', { skipAuth: true }),
      apiClient.get('/mandi/markets', { skipAuth: true }),
    ])
      .then(([cRes, mRes]) => {
        setStats({
          crops: cRes.crops?.length || 0,
          markets: mRes.markets?.length || 0,
        });
      })
      .catch(() => {
        // Non-blocking landing page summary metrics
      });
  }, []);

  const moduleCards = [
    {
      to: '/smart-farming',
      icon: Sprout,
      title: t.nav.smartFarming,
      desc:
        lang === 'ta'
          ? 'பயிர் சாகுபடி அட்டவணை & மண் சரிபார்ப்பு'
          : 'Crop calendars, soil checklist & disease UI preview',
    },
    {
      to: '/weather',
      icon: CloudSun,
      title: t.nav.weather,
      desc:
        lang === 'ta'
          ? 'மாவட்ட நேரடி வானிலை & 7-நாள் கணிப்பு'
          : 'Live Open-Meteo district weather & field advisories',
    },
    {
      to: '/mandi',
      icon: BarChart3,
      title: t.nav.smartMandi,
      desc:
        lang === 'ta'
          ? 'மண்டிகளின் நேரடி & வரலாற்று விலை ஒப்பீடு'
          : 'Compare regional mandi rates with source dates',
    },
    {
      to: '/forecast',
      icon: TrendingUp,
      title: t.nav.forecast,
      desc:
        lang === 'ta'
          ? 'Scikit-learn அடிப்படையிலான விலை கணிப்பு'
          : 'Statistical 7–30 day crop price forecasts',
    },
    {
      to: '/net-return',
      icon: Calculator,
      title: t.nav.netReturn,
      desc:
        lang === 'ta'
          ? 'போக்குவரத்து செலவுகளுக்குப் பிறகான நிகர லாபம்'
          : 'Expense-aware market ranking for highest profit',
    },
    {
      to: '/analytics',
      icon: PieChart,
      title: t.nav.analytics,
      desc:
        lang === 'ta'
          ? 'பயிர் விலை இடைவெளி & வரலாற்று வரைபடங்கள்'
          : 'Interactive min/modal/max spreads and trends',
    },
    {
      to: '/marketplace',
      icon: Handshake,
      title: t.nav.marketplace,
      desc:
        lang === 'ta'
          ? 'விவசாயிகள் மற்றும் வாங்குபவர்களின் நேரடி வர்த்தகம்'
          : 'Direct produce listings & verified buyer enquiries',
    },
    {
      to: '/assistant',
      icon: Bot,
      title: t.nav.assistant,
      desc:
        lang === 'ta'
          ? 'தமிழ் & ஆங்கில குரல் + உரை AI உதவியாளர்'
          : 'Bilingual assistant backed by mandi & NetReturn APIs',
    },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-agri-600 text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-stone-900">
              {t.brand}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
            <a href="#top" className="hover:text-agri-700 transition-colors">
              {h.nav.home}
            </a>
            <a href="#features" className="hover:text-agri-700 transition-colors">
              {h.nav.features}
            </a>
            <a href="#modules" className="hover:text-agri-700 transition-colors">
              {h.nav.ecosystem}
            </a>
            <a href="#how-it-works" className="hover:text-agri-700 transition-colors">
              {h.nav.howItWorks}
            </a>
            <a href="#about" className="hover:text-agri-700 transition-colors">
              {h.nav.about}
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Button variant="outline" size="sm" onClick={toggleLanguage}>
              <Globe className="h-4 w-4 text-agri-600" />
              <span>{t.nav.language}</span>
            </Button>
            <Link to="/login">
              <Button variant="ghost" size="sm">
                {t.nav.login}
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                {h.nav.getStarted}
              </Button>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium text-stone-700">
              <a href="#top" onClick={() => setMobileMenuOpen(false)}>
                {h.nav.home}
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                {h.nav.features}
              </a>
              <a href="#modules" onClick={() => setMobileMenuOpen(false)}>
                {h.nav.ecosystem}
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                {h.nav.howItWorks}
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>
                {h.nav.about}
              </a>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={toggleLanguage}>
                  <Globe className="h-4 w-4 text-agri-600" />
                  <span>{t.nav.language}</span>
                </Button>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    {h.nav.getStarted}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section
        id="top"
        className="border-b border-stone-200 bg-gradient-to-br from-agri-50 via-white to-stone-50"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-6">
            <Badge variant="green" className="px-3 py-1 text-xs">
              {h.heroBadge}
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
              {h.heroTitle}
            </h1>
            <p className="text-base leading-relaxed text-stone-600 sm:text-lg">
              {h.heroSubtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/mandi">
                <Button variant="primary" size="lg">
                  <span>{h.exploreMarkets}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="lg">
                  {h.getStarted}
                </Button>
              </Link>
            </div>

            {stats.markets > 0 && (
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-stone-600">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 border border-stone-200 shadow-2xs">
                  <span className="h-2 w-2 rounded-full bg-agri-500" />
                  {stats.crops} {lang === 'ta' ? 'பயிர்கள்' : 'Tracked Crops'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 border border-stone-200 shadow-2xs">
                  <span className="h-2 w-2 rounded-full bg-agri-500" />
                  {stats.markets} {h.liveSnapshotLabel}
                </span>
              </div>
            )}
          </div>

          {/* Agricultural Visual Card */}
          <div className="relative">
            <div className="rounded-2xl border border-agri-200 bg-white p-6 shadow-lg transition-transform duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-agri-100 p-2 text-agri-700">
                    <Sprout className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {lang === 'ta' ? 'நெல் (ADT-43) • 50 குவிண்டால்' : 'Paddy (ADT-43) • 50 Quintals'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {lang === 'ta' ? 'தஞ்சாவூர் பகுதி (மாதிரி முன்னோட்டம்)' : 'Thanjavur Region (Sample Preview)'}
                    </p>
                  </div>
                </div>
                <Badge variant="green">NetReturn AI</Badge>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-agri-200 bg-agri-50/70 p-3.5">
                  <div>
                    <p className="text-sm font-semibold text-agri-900">
                      {lang === 'ta' ? 'தஞ்சாவூர் மண்டி (பரிந்துரைக்கப்பட்டது)' : 'Thanjavur Mandi (Recommended)'}
                    </p>
                    <p className="text-xs text-agri-700">
                      {lang === 'ta' ? 'விலை: ₹2,320/குவி • போக்குவரத்து: ₹4,200' : 'Selling: ₹2,320/qtl • Transport: ₹4,200'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-agri-800">₹1,11,800</p>
                    <p className="text-[11px] font-medium text-agri-700">
                      {lang === 'ta' ? 'நிகர லாபம்' : 'Est. Net Return'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  <div>
                    <p className="text-sm font-medium text-stone-800">
                      {lang === 'ta' ? 'திருச்சி மண்டி' : 'Trichy Mandi'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {lang === 'ta' ? 'விலை: ₹2,360/குவி • போக்குவரத்து: ₹9,500' : 'Selling: ₹2,360/qtl • Transport: ₹9,500'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-semibold text-stone-700">₹1,08,500</p>
                    <p className="text-[11px] text-stone-500">
                      {lang === 'ta' ? 'குறைந்த நிகர லாபம்' : 'Lower Net Return'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Problem Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-stone-900 sm:text-3xl">
            {h.problemsTitle}
          </h2>
          <p className="mt-2 text-sm text-stone-600 sm:text-base">
            {h.problemsSubtitle}
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {h.problems.map((item, idx) => {
            const Icon = problemIcons[idx];
            return (
              <Card
                key={item.title}
                className="p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="mb-3 inline-flex rounded-lg bg-amber-50 p-2.5 text-amber-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Solution Section */}
      <section id="features" className="border-y border-stone-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-stone-900 sm:text-3xl">
              {h.solutionsTitle}
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              {h.solutionsSubtitle}
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {h.solutions.map((item, idx) => {
              const Icon = solutionIcons[idx] || Sprout;
              return (
                <Card
                  key={item.title}
                  className="border-agri-100 bg-agri-50/30 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-agri-300 hover:shadow-md"
                >
                  <div className="mb-3 inline-flex rounded-lg bg-agri-100 p-2.5 text-agri-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-stone-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Module Directory */}
      <section id="modules" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-stone-900 sm:text-3xl">
            {h.modulesTitle}
          </h2>
          <p className="mt-2 text-sm text-stone-600 sm:text-base">
            {h.modulesSubtitle}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moduleCards.map(({ to, icon: Icon, title, desc }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-agri-400 hover:shadow-md"
            >
              <div className="mb-3 inline-flex rounded-lg bg-agri-50 p-2.5 text-agri-700 group-hover:bg-agri-600 group-hover:text-white transition-colors">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-stone-900 group-hover:text-agri-800">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="border-t border-stone-200 bg-white mx-auto px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-stone-900 sm:text-3xl">
              {h.howItWorksTitle}
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              {h.howItWorksSubtitle}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {h.steps.map((step, index) => (
              <div
                key={step}
                className="flex flex-col items-start rounded-xl border border-stone-200 bg-stone-50/60 p-5 shadow-xs"
              >
                <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-agri-600 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <p className="text-sm font-semibold text-stone-900">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. NetReturn AI Highlight */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-agri-800 p-8 text-white shadow-lg sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-agri-700 px-3 py-1 text-xs font-medium text-agri-100">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{h.netReturnBadge}</span>
              </div>
              <h2 className="text-2xl font-bold sm:text-3xl">{h.netReturnTitle}</h2>
              <p className="text-sm leading-relaxed text-agri-100 sm:text-base">
                {h.netReturnDesc}
              </p>
            </div>
            <Link to="/net-return" className="shrink-0">
              <Button
                variant="secondary"
                size="lg"
                className="bg-white text-agri-900 hover:bg-agri-50"
              >
                <CheckCircle2 className="h-4 w-4 text-agri-600" />
                <span>{h.netReturnCta}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="border-t border-stone-200 bg-white py-12">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">
            {h.aboutTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base">
            {h.aboutDesc}
          </p>
        </div>
      </section>

      {/* 7. Footer */}
      <footer className="border-t border-stone-200 bg-stone-50 py-8 text-sm text-stone-600">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-stone-900">
            <Sprout className="h-4 w-4 text-agri-600" />
            <span>{t.brand}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-5 text-xs sm:text-sm">
            <a href="#about" className="hover:text-agri-700">
              {h.footerLinks.about}
            </a>
            <Link to="/register" className="hover:text-agri-700">
              {h.footerLinks.contact}
            </Link>
            <a href="#features" className="hover:text-agri-700">
              {h.footerLinks.features}
            </a>
            <a href="#about" className="hover:text-agri-700">
              {h.footerLinks.privacy}
            </a>
            <a href="#how-it-works" className="hover:text-agri-700">
              {h.footerLinks.help}
            </a>
          </div>
          <p className="text-xs text-stone-500">{t.footer.rights}</p>
        </div>
      </footer>
      <FloatingAssistant />
    </div>
  );
}
