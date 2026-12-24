import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Globe2,
  Images,
  Layers,
  Lock,
  Mail,
  MapPin,
  Menu,
  Pause,
  Phone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CompanyProfile, VaultUserAccount } from '../../types';
import {
  MARKET_INSPIRATIONS,
  PORTAL_FEATURE_PREVIEWS,
  PRODUCT_CATEGORIES,
  ProductCategorySpec,
  SERVICE_OFFERINGS,
  SUSTAINABILITY_PILLARS,
} from '../../data/websiteCatalogData';
import {
  inquiryService,
  SourcingBriefPayload,
  SourcingBriefSubmission,
} from '../../services/inquiryService';
import { ProductCategoryModal } from './ProductCategoryModal';
import { ProductAlbumModal } from './ProductAlbumModal';
import { PUBLIC_OFFICES, MERCHANDISING_EMAIL } from '../../data/publicCompanyContacts';
import { PublicSocialLinks } from './PublicSocialLinks';
import { HomepagePresentationShowcase } from './HomepagePresentationShowcase';

interface ArinaPublicWebsiteProps {
  company: CompanyProfile;
  currentUser: VaultUserAccount | null;
  onEnterPortal: () => void;
  onEnterAdminAlbums?: () => void;
  onManageWebsitePresentations?: () => void;
  onQuickDemoPortal: () => void;
}

const INITIAL_BRIEF_FORM: SourcingBriefPayload = {
  contactName: '',
  companyName: '',
  email: '',
  phone: '',
  targetMarket: 'UK Fashion (London)',
  productCategory: 'Jersey & knits',
  requestType: 'FOB Quotation',
  estimatedQuantity: '1,000 – 3,000 pcs',
  targetSeason: 'SS28',
  targetFob: '',
  notes: '',
};

export const ArinaPublicWebsite: React.FC<ArinaPublicWebsiteProps> = ({
  company,
  currentUser,
  onEnterPortal,
  onEnterAdminAlbums,
  onManageWebsitePresentations,
  onQuickDemoPortal,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileDialogRef = useRef<HTMLDialogElement | null>(null);
  const [profilePreviewOpen, setProfilePreviewOpen] = useState(false);
  const openCompanyProfile = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // Keep normal new-tab behavior for modified clicks and unsupported browsers.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const dialog = profileDialogRef.current;
    if (!dialog || typeof dialog.showModal !== 'function') return;
    try {
      if (!dialog.open) dialog.showModal();
      event.preventDefault();
      setProfilePreviewOpen(true);
    } catch {
      // The link still opens the public PDF in a separate tab.
    }
  };

  // Market Carousel State
  const [marketIdx, setMarketIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  // Modals & Interactive Showcase State
  const [publishedCovers, setPublishedCovers] = useState<Record<string,string>>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/product-albums', {signal:controller.signal, cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
      const next: Record<string,string> = {};
      for (const id of ['denim','lifestyle-essentials']) {
        const slot = data?.albums?.[id]?.find((s: {slotNumber:string;imageUrl?:string})=>s.slotNumber==='01');
        if (typeof slot?.imageUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(slot.imageUrl)) next[id]=slot.imageUrl;
      }
      if(!controller.signal.aborted)setPublishedCovers(next);
    }).catch(()=>{});
    return ()=>controller.abort();
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategorySpec | null>(null);
  const [albumCategory, setAlbumCategory] = useState<ProductCategorySpec | null>(null);
  const [activePortalTab, setActivePortalTab] = useState<string>(PORTAL_FEATURE_PREVIEWS[0].id);

  // Sourcing Brief Form & Submitted History State
  const [briefForm, setBriefForm] = useState<SourcingBriefPayload>(INITIAL_BRIEF_FORM);
  const [isSubmittingBrief, setIsSubmittingBrief] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [latestSubmittedBrief, setLatestSubmittedBrief] =
    useState<SourcingBriefSubmission | null>(null);
  const [submittedBriefs, setSubmittedBriefs] = useState<SourcingBriefSubmission[]>([]);
  const contactNameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (currentUser?.role !== 'Administrator') { setSubmittedBriefs([]); return; }
    let active = true;
    inquiryService.listBriefs().then(items => { if(active) setSubmittedBriefs(items); }).catch(() => {});
    return () => { active = false; };
  }, [currentUser?.role]);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || id === 'portal') return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (carouselPaused) return;
    const timer = window.setInterval(() => {
      setMarketIdx((prev) => (prev + 1) % MARKET_INSPIRATIONS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const currentMarket = MARKET_INSPIRATIONS[marketIdx];
  const activePreview =
    PORTAL_FEATURE_PREVIEWS.find((p) => p.id === activePortalTab) || PORTAL_FEATURE_PREVIEWS[0];

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePrefillQuote = (categoryTitle: string, prefillNote?: string) => {
    setSelectedCategory(null);
    setBriefForm((prev) => ({
      ...prev,
      productCategory: categoryTitle,
      requestType: prefillNote ? 'Sample Development & Quote' : 'FOB Quotation',
      notes: prefillNote
        ? prev.notes
          ? `${prefillNote}\n${prev.notes}`
          : prefillNote
        : prev.notes,
    }));
    setLatestSubmittedBrief(null);
    setBriefError(null);
    scrollToSection('contact');
    window.setTimeout(() => {
      contactNameInputRef.current?.focus();
    }, 450);
  };

  const handleSubmitBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setBriefError(null);

    if (!briefForm.contactName.trim() || !briefForm.companyName.trim() || !briefForm.email.includes('@')) {
      setBriefError('Please enter your name, brand/company name, and a valid work email.');
      return;
    }

    setIsSubmittingBrief(true);
    try {
      const utm = new URLSearchParams(window.location.search).get('utm_source');
      const source = utm && /^[a-z0-9_-]{1,40}$/i.test(utm) ? 'Social: '+utm : 'Arina Public Website';
      const { brief } = await inquiryService.submitBrief({...briefForm,source});
      setLatestSubmittedBrief(brief);
      setSubmittedBriefs((prev) => [brief, ...prev.filter((b) => b.id !== brief.id)]);
      setBriefForm((prev) => ({
        ...INITIAL_BRIEF_FORM,
        targetMarket: prev.targetMarket,
        productCategory: prev.productCategory,
      }));
    } catch (err: any) {
      setBriefError(err?.message || 'Unable to submit brief right now. Please try again.');
    } finally {
      setIsSubmittingBrief(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f1] text-[#17231f] font-sans antialiased selection:bg-[#c7ed45] selection:text-[#163b30]">
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#163b30]/12 bg-[#f6f7f1]/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))] items-center justify-between gap-4">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="flex min-w-0 items-center gap-2 shrink-0"
          >
            <img
              src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
              alt="Arina Global Sourcing Co. Logo"
              className="h-12 w-auto max-w-[82px] shrink-0 rounded-xl border border-[#163b30]/15 bg-white object-contain px-1.5 py-0.5 shadow-2xs"
            />
            <span className="min-w-0">
              <span className="hidden sm:block text-[10px] 2xl:text-xs font-extrabold tracking-[0.08em] text-[#163b30] uppercase">
                Arina Global Sourcing Co.
              </span>
              <small className="mt-0.5 hidden sm:block text-[9px] font-semibold tracking-[0.10em] text-[#65736c] uppercase">
                Apparel sourcing · Dublin &amp; Dhaka
              </small>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden xl:flex items-center gap-3 2xl:gap-5 text-xs font-semibold text-[#17231f]"
          >
            {[
              { id: 'home', label: 'Home' },
              { id: 'about', label: 'About us' },
              { id: 'products', label: 'Products' },
              { id: 'services', label: 'Services' },
              { id: 'sustainability', label: 'Sustainability' },
              { id: 'merchandising-ai', label: 'GarmentFlow AI' },
              { id: 'contact', label: 'Contact Us' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="whitespace-nowrap transition-colors hover:text-[#558038]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" onClick={openCompanyProfile} className="hidden 2xl:inline-flex items-center gap-1.5 rounded-full border border-[#aebbb1] bg-white/70 px-3.5 py-2 text-[11px] font-bold text-[#163b30] transition-colors hover:bg-[#e8ede3]">
              <Download className="h-3.5 w-3.5" />
              <span>Company Profile</span>
            </a>

            {currentUser && onEnterAdminAlbums && (
              <button
                type="button"
                onClick={onEnterAdminAlbums}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#163b30]/25 bg-[#c7ed45] px-3.5 py-2 text-[11px] font-extrabold text-[#163b30] shadow-xs transition-colors hover:bg-[#d8f370]"
              >
                <Images className="h-3.5 w-3.5" />
                <span>Admin Album Panel</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEnterPortal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#163b30] px-4 py-2.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-[#224d3e]"
            >
              <Lock className="h-3.5 w-3.5 text-[#c7ed45]" />
              <span>{currentUser ? 'Open Workspace' : 'Merchandising Portal'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#cdd7cc] bg-white text-[#163b30] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Visible on the first screen, even before social profile URLs are configured. */}
        <PublicSocialLinks compact />

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-[#dce3db] bg-[#f6f7f1] px-5 py-4 xl:hidden">
            <div className="flex flex-col gap-3 text-sm font-semibold text-[#17231f]">
              {[
                { id: 'home', label: 'Home' },
                { id: 'about', label: 'About us' },
                { id: 'products', label: 'Products & Lookbook' },
                { id: 'services', label: 'Services' },
                { id: 'sustainability', label: 'Sustainability' },
                { id: 'merchandising-ai', label: 'GarmentFlow AI' },
                { id: 'contact', label: 'Contact & Sourcing Brief' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="text-left py-1 hover:text-[#163b30]"
                >
                  {item.label}
                </button>
              ))}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-[#dce3db] pt-3">
                <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" onClick={openCompanyProfile} className="inline-flex items-center gap-1.5 rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30]">
                  <Download className="h-3.5 w-3.5" />
                  <span>Company Profile</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* HERO SECTION */}
        <section id="home" className="scroll-mt-20 pt-10 pb-14 sm:pt-14 sm:pb-16">
          <div className="mx-auto w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))]">
            <div className="mb-9 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <p className="mb-3.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#668046]">
                  For fashion brands and retailers
                </p>
                <h1 className="font-serif text-[clamp(42px,6vw,78px)] font-normal leading-[0.99] tracking-[-0.03em] text-[#17231f]">
                  Apparel sourcing from first sample to{' '}
                  <em className="italic text-[#67864c]">final shipment.</em>
                </h1>
                <p className="mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-[#52615a]">Our Dublin and Dhaka teams help you choose fabrics, compare costs and coordinate production in Bangladesh. Share a design or a product idea to get started.</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection('contact')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#163b30] px-5 py-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#224d3e]"
                  >
                    <span>Start a sourcing brief</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('products')}
                    className="inline-flex items-center justify-center rounded-full border border-[#aebbb1] bg-transparent px-5 py-3 text-xs font-bold text-[#163b30] transition-colors hover:bg-[#e8ede3]"
                  >
                    Explore product categories
                  </button>
                  <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" onClick={openCompanyProfile} className="inline-flex items-center gap-1.5 rounded-full border border-[#d0d8ce] bg-white/80 px-4 py-3 text-xs font-bold text-[#163b30] transition-colors hover:bg-white">
                    <Download className="h-3.5 w-3.5 text-[#668046]" />
                    <span>Capabilities PDF</span>
                  </a>
                </div>
                <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6a776f]">
                  Jersey, knitwear, woven apparel, outerwear, tailoring, gymwear, denim and lifestyle essentials.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-5 lg:pb-2">
                <HomepagePresentationShowcase onManage={currentUser?.role === 'Administrator' ? onManageWebsitePresentations : undefined} />
                <p className="max-w-md text-[15px] leading-relaxed text-[#52615a]">
                  Arina Global Sourcing Co. supports apparel brands with product development,
                  garment sourcing, merchandising, costing, and production follow-up—keeping product
                  details and timelines clear from concept to delivery.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#163b30]">
                  <span className="rounded-full bg-[#e8ede3] px-3 py-1">Dublin · Dhaka</span>
                  <span className="rounded-full bg-[#e8ede3] px-3 py-1">UK · Ireland · EU · USA · Japan · South Korea</span>
                </div>
              </div>
            </div>

            <section aria-label="Our sourcing capabilities" className="mb-8 grid gap-3 sm:grid-cols-3">
              {[{title:'Buyer-led product development',body:'Original apparel concepts, fabric selection and seasonal collection presentations.'},{title:'Commercial sourcing & costing',body:'Knit, woven and sweater sourcing, consumption planning and FOB quotations.'},{title:'Production coordination',body:'Sample approvals, time and action planning, inspection follow-up and shipment coordination.'}].map((item,i) => <article key={item.title} className="rounded-2xl border border-[#d0d8ce] bg-white/70 p-5"><span className="text-[10px] font-bold tracking-widest text-[#668046]">0{i+1} / SOURCING</span><h2 className="mt-2 font-serif text-xl text-[#163b30]">{item.title}</h2><p className="mt-2 text-xs leading-relaxed text-[#52615a]">{item.body}</p></article>)}
            </section>

            {/* Interactive Market Inspiration Carousel */}
            <div
              className="relative min-h-[360px] sm:min-h-[460px] overflow-hidden rounded-[22px] bg-[#d8dfd0] shadow-[0_18px_55px_rgba(26,52,39,0.13)]"
              role="region"
              aria-roledescription="carousel"
              aria-label="Fashion market inspiration"
            >
              <img
                fetchPriority={marketIdx === 0 ? "high" : "auto"}
                key={currentMarket.src}
                src={currentMarket.src}
                alt={currentMarket.alt}
                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(6,23,16,0.08) 0%, rgba(6,23,16,0.18) 45%, rgba(6,23,16,0.78) 100%)',
                }}
              />

              {/* Controls */}
              <div className="absolute top-4 right-4 z-10 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMarketIdx(
                      (prev) => (prev - 1 + MARKET_INSPIRATIONS.length) % MARKET_INSPIRATIONS.length
                    )
                  }
                  aria-label="Previous fashion market"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/55 bg-[#0d2a1e]/50 text-white backdrop-blur-md transition-colors hover:bg-[#163b30]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCarouselPaused((p) => !p)}
                  aria-label={carouselPaused ? 'Play slides' : 'Pause slides'}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/55 bg-[#0d2a1e]/50 text-white backdrop-blur-md transition-colors hover:bg-[#163b30]"
                >
                  {carouselPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMarketIdx((prev) => (prev + 1) % MARKET_INSPIRATIONS.length)
                  }
                  aria-label="Next fashion market"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/55 bg-[#0d2a1e]/50 text-white backdrop-blur-md transition-colors hover:bg-[#163b30]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Market Meta */}
              <div className="absolute right-6 bottom-6 left-6 z-10 flex flex-col justify-between gap-4 text-white sm:flex-row sm:items-end">
                <div className="max-w-xl">
                  <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-none">
                    {currentMarket.title}
                  </h2>
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90">
                    {currentMarket.caption}
                  </p>
                  <p className="mt-2 hidden text-xs leading-relaxed text-white/85 sm:block">
                    {currentMarket.description}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span className="font-mono text-xs tracking-[0.14em] text-white/90">
                    {String(marketIdx + 1).padStart(2, '0')} /{' '}
                    {String(MARKET_INSPIRATIONS.length).padStart(2, '0')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {currentMarket.focusCategories.map((catName) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => {
                          const match = PRODUCT_CATEGORIES.find((c) => c.title === catName);
                          if (match) setSelectedCategory(match);
                        }}
                        className="rounded-full border border-white/35 bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#c7ed45] hover:text-[#163b30] hover:border-[#c7ed45]"
                      >
                        {catName}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Carousel Dots & Region Pills */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2" aria-label="Choose fashion market">
                {MARKET_INSPIRATIONS.map((item, idx) => {
                  const isActive = idx === marketIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Show ${item.title}`}
                      aria-current={isActive ? 'true' : 'false'}
                      onClick={() => setMarketIdx(idx)}
                      className={`h-1 rounded-full transition-all ${
                        isActive ? 'w-12 bg-[#163b30]' : 'w-7 bg-[#bac6bb] hover:bg-[#8da08f]'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MARKET_INSPIRATIONS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMarketIdx(idx)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      idx === marketIdx
                        ? 'bg-[#163b30] text-white'
                        : 'text-[#65736c] hover:bg-[#e8ede3] hover:text-[#163b30]'
                    }`}
                  >
                    {item.region}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PROOF BAR */}
        <div className="border-y border-[#dce3db] py-5 text-[#53625a]">
          <div className="mx-auto flex w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))] flex-wrap items-center justify-between gap-4 text-[11px]">
            <span>
              <strong className="font-bold text-[#163b30]">APPAREL PRODUCT DEVELOPMENT</strong>
            </span>
            <span>Consider every detail</span>
            <span>
              <strong className="font-bold text-[#163b30]">GARMENT SOURCING</strong>
            </span>
            <span>From brief to delivery</span>
            <span>
              <strong className="font-bold text-[#163b30]">PRODUCTION FOLLOW-UP</strong>
            </span>
          </div>
        </div>

        {/* ABOUT US */}
        <section id="about" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto grid w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))] grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 pt-2">
              <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#6f874d]">
                About Arina Global Sourcing
              </p>
              <blockquote className="font-serif text-3xl sm:text-[34px] leading-[1.15] text-[#163b30]">
                What do you want to make, and when do you need it?
              </blockquote>
              <span className="mt-6 inline-block rounded-full border border-[#c0cabb] px-3.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#163b30]">
                Dublin &amp; Dhaka
              </span>
              <div className="mt-6 space-y-2 text-xs text-[#58675f]">
                {PUBLIC_OFFICES.map(office => <address key={office.city} className="flex items-start gap-2 not-italic"><Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#163b30]" /><span><strong className="block text-[#163b30]">{office.name}</strong>{office.address}</span></address>)}

              </div>
            </div>

            <div className="lg:col-span-7 rounded-[20px] bg-[#e8ede3] p-7 sm:p-10 space-y-4">
              <h3 className="font-serif text-3xl sm:text-[36px] leading-[1.1] text-[#17231f]">
                One sourcing team in Ireland and Bangladesh.
              </h3>
              <p className="text-sm leading-relaxed text-[#58675f]">
                We coordinate apparel product development, sourcing, merchandising, and production
                follow-up so buying teams can make informed decisions at each stage.
              </p>
              <h4 className="pt-2 font-serif text-2xl sm:text-[30px] leading-[1.12] text-[#17231f]">
                See how fabric, fit and timing affect your order.
              </h4>
              <p className="text-sm leading-relaxed text-[#58675f]">
                Arina Global Sourcing Co. helps apparel brands and retailers coordinate the details
                behind a collection: product specifications, fabric and trim options, costing,
                supplier communication, samples, and production timelines.
              </p>
              <p className="text-sm leading-relaxed text-[#58675f]">
                Our Bangladesh-based sourcing perspective is informed by fashion-market references
                from the UK, Ireland, USA, Germany, France, Japan, and South Korea. We keep communication practical
                and development priorities visible from concept to delivery.
              </p>
              <div className="pt-3 flex flex-wrap gap-3">
                <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" onClick={openCompanyProfile} className="inline-flex items-center gap-2 rounded-full bg-[#163b30] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#224d3e]">
                  <Download className="h-3.5 w-3.5" />
                  <span>View &amp; Download Company Profile</span>
                </a>
                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#9eb09f] bg-white/70 px-5 py-2.5 text-xs font-bold text-[#163b30] hover:bg-white"
                >
                  <span>Discuss a Collection</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCTS & LOOKBOOK SECTION */}
        <section id="products" className="scroll-mt-20 bg-[#163b30] py-20 sm:py-24 text-white">
          <div className="mx-auto w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))]">
            <div className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c7ed45]">
                  Apparel product categories
                </p>
                <h2 className="font-serif text-[clamp(34px,5vw,56px)] font-normal leading-[1.04] tracking-[-0.03em]">
                  Find the right styles and fabrics for your collection.
                </h2>
                <p className="mt-3 text-[15px] text-[#c5d1c9]">
                  Choose a category to compare fabrics, review garment specifications and browse sample collections.
                  
                  
                </p>
              </div>
              <button
                type="button"
                onClick={() => handlePrefillQuote('Jersey & knits')}
                className="self-start lg:self-end inline-flex items-center gap-2 rounded-full bg-[#c7ed45] px-5 py-2.5 text-xs font-extrabold text-[#163b30] transition-transform hover:scale-[1.02]"
              >
                <span>Request Sample / FOB Quote</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PRODUCT_CATEGORIES.map((entry) => {
                const category = publishedCovers[entry.id] ? {...entry,photoSrc:publishedCovers[entry.id]} : entry;
                return (
                <article
                  key={category.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#224a3c] transition-all hover:border-[#c7ed45]/45"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className="relative aspect-[1.4/1] w-full overflow-hidden bg-[#d4ded2] text-left"
                  >
                    <img
                      loading="lazy"
                      src={category.photoSrc}
                      alt={category.photoAlt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 left-3 rounded-full bg-[#0e2018]/75 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                      {category.photoLabel}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#c1d0c7]">
                        {category.index}
                      </span>
                      <h3 className="mt-2 font-serif text-2xl sm:text-[28px] font-normal leading-[1.1]">
                        {category.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#d1ddd5]">
                        {category.summary}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                      <button
                        type="button"
                        onClick={() => setAlbumCategory(category)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#c7ed45] px-3 py-1.5 text-[11px] font-extrabold text-[#163b30] transition-transform hover:scale-[1.03]"
                      >
                        <Images className="h-3.5 w-3.5" />
                        <span>Product Album</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className="text-xs font-bold text-[#c7ed45] hover:underline"
                      >
                        View details →
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrefillQuote(category.title)}
                        className="rounded-full border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white hover:text-[#163b30]"
                      >
                        Request Quote
                      </button>
                    </div>
                  </div>
                </article>
              );})}
            </div>

            <p className="mt-4 text-[10px] text-[#c9d4cc]">
              Illustrative editorial concept imagery. Product specifications, supplier availability and lead times are confirmed per enquiry.
            </p>
          </div>
        </section>

        {/* SERVICES */}
        <section id="services" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))]">
            <div className="mb-10 max-w-2xl">
              <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#6f874d]">
                Apparel sourcing services
              </p>
              <h2 className="font-serif text-[clamp(34px,5vw,56px)] font-normal leading-[1.04] tracking-[-0.03em] text-[#17231f]">
                From sample approval to shipment, know what comes next.
              </h2>
              <p className="mt-3 text-[15px] text-[#65736c]">
                We help you develop samples, compare costs and select suppliers. Once you place an order,
                our team tracks production and keeps you informed about delivery dates.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {SERVICE_OFFERINGS.map((service) => (
                <article
                  key={service.num}
                  className="rounded-2xl border border-[#dce3db] bg-white/70 p-6 sm:p-7 transition-colors hover:bg-white"
                >
                  <span className="text-[10px] font-extrabold tracking-[0.15em] text-[#7b914f]">
                    {service.num}
                  </span>
                  <h3 className="mt-3 font-serif text-2xl sm:text-[27px] font-normal leading-[1.12] text-[#17231f]">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-[#65736c]">
                    {service.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {service.deliverables.map((del) => (
                      <span
                        key={del}
                        className="rounded-full border border-[#d6ded4] bg-[#f6f7f1] px-2.5 py-1 text-[10px] font-semibold text-[#163b30]"
                      >
                        {del}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SUSTAINABILITY & COMPLIANCE */}
        <section id="sustainability" className="scroll-mt-20 bg-[#e9eee5] py-20 sm:py-24">
          <div className="mx-auto grid w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))] grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#6f874d]">
                Sustainable apparel sourcing
              </p>
              <h2 className="font-serif text-[clamp(36px,4.8vw,58px)] font-normal leading-[1.04] tracking-[-0.03em] text-[#17231f]">
                Set your material and compliance requirements early.
              </h2>
              <div className="mt-6 flex flex-wrap gap-2">
                {company.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#bcc8b9] bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#163b30]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#668046]" />
                    <span>{cert}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <p className="text-sm leading-relaxed text-[#58675f]">
                Responsible apparel sourcing begins with informed product choices. We encourage
                early conversations about material options, garment durability, waste reduction,
                supplier practices, and the information buyers need to assess their requirements.
              </p>
              <p className="text-sm leading-relaxed text-[#58675f]">
                We help keep sustainability priorities visible during product development and
                sourcing, while encouraging teams to request evidence relevant to their standards
                and supply-chain goals.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                {SUSTAINABILITY_PILLARS.map((pillar) => (
                  <div key={pillar.title} className="border-t border-[#bdc8bb] pt-3">
                    <b className="block text-xs font-bold text-[#163b30]">{pillar.title}</b>
                    <span className="mt-1.5 block text-xs leading-relaxed text-[#647269]">
                      {pillar.description}
                    </span>
                    <span className="mt-2 block font-mono text-[10px] font-semibold text-[#668046]">
                      {pillar.metric}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* GARMENTFLOW AI MERCHANDISING PORTAL SHOWCASE */}
        <section id="merchandising-ai" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))]">
            <div className="grid grid-cols-1 items-center gap-8 rounded-[22px] bg-[#e6ece3] p-6 sm:p-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-4">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#6f874d]">
                  Apparel merchandising AI workspace
                </p>
                <h2 className="font-serif text-[clamp(32px,4.5vw,52px)] font-normal leading-[1.05] text-[#17231f]">
                  Track fabric use, costs and production dates in one place.
                </h2>
                <p className="text-sm leading-relaxed text-[#5e6b63]">
                  <strong>GarmentFlow AI</strong> is our live apparel merchandising application for
                  organizing buyers, styles, tech packs, fabric &amp; yarn libraries, consumption,
                  FOB costing, buyer proposal decks, and production time-and-action milestones.
                  <a href="/garmentflow-ai.html" className="ml-1 font-bold text-[#163b30] underline">Explore all GarmentFlow AI operations</a>.
                </p>

                {/* Interactive Module Switcher */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {PORTAL_FEATURE_PREVIEWS.map((tab) => {
                    const active = tab.id === activePortalTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActivePortalTab(tab.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#163b30] text-white'
                            : 'border border-[#bcc7b9] bg-white/80 text-[#163b30] hover:bg-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="inline-flex items-center gap-2 rounded-full bg-[#163b30] px-5 py-3 text-xs font-bold text-white shadow-xs hover:bg-[#224d3e]"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#c7ed45]" />
                    <span>{currentUser ? 'Enter Merchandising Dashboard' : 'Client & Merchandiser Login'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onQuickDemoPortal}
                    className="inline-flex items-center gap-2 rounded-full border border-[#163b30] bg-white/85 px-5 py-3 text-xs font-bold text-[#163b30] hover:bg-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#668046]" />
                    <span>1-Click Workspace Preview</span>
                  </button>
                </div>
              </div>

              {/* Interactive Workspace Preview Panel */}
              <div className="lg:col-span-6">
                <div className="flex min-h-[320px] flex-col justify-between rounded-2xl bg-gradient-to-br from-[#163b30] via-[#224d3e] to-[#3f6443] p-6 sm:p-7 text-white shadow-xl ring-1 ring-white/15">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.14em]">
                        <Layers className="h-3 w-3 text-[#c7ed45]" />
                        <span>{activePreview.badge}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#c7ed45]">LIVE MODULE</span>
                    </div>

                    <h3 className="mt-4 font-serif text-2xl sm:text-3xl font-normal leading-tight">
                      {activePreview.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-white/80">
                      {activePreview.description}
                    </p>

                    <ul className="mt-4 space-y-1.5 text-xs text-white/90">
                      {activePreview.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c7ed45]" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
                    {activePreview.sampleMetrics.map((metric) => (
                      <div key={metric.label} className="rounded-xl bg-black/20 p-2.5">
                        <span className="block text-[9px] uppercase tracking-wider text-white/65">
                          {metric.label}
                        </span>
                        <span className="mt-0.5 block text-xs font-bold text-[#c7ed45]">
                          {metric.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT & INTERACTIVE SOURCING BRIEF SECTION */}
        <section id="contact" className="scroll-mt-20 bg-[#163b30] py-20 sm:py-24 text-white">
          <div className="mx-auto w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))]">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              {/* Left Column: Brief Context, Coordinates & Recent Briefs */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c7ed45]">
                    Contact our sourcing team
                  </p>
                  <h2 className="font-serif text-[clamp(34px,4.5vw,52px)] font-normal leading-[1.05]">
                    What are you planning for your next collection?
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#c4d1c9]">
                    Tell us what you want to make, how many pieces you need and when you need them.
                    Our Dhaka team can suggest fabrics, estimate production time and provide an initial
                    price per piece on a free on board (FOB) basis.
                  </p>
                </div>

                {/* Approved public office contacts */}
                <div className="grid gap-3">
                  {PUBLIC_OFFICES.map(office => (
                    <article key={office.city} className="rounded-2xl border border-white/15 bg-white/5 p-5 space-y-3 text-sm">
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#c7ed45]" /><h3 className="font-bold text-white">{office.name}</h3></div>
                      <address className="not-italic leading-relaxed text-[#d2ddd5]">{office.address}</address>
                      <p><strong className="block text-white">{office.person}</strong><span className="text-xs text-[#d2ddd5]">{office.role}</span></p>
                      <a href={'mailto:' + office.email} className="flex items-start gap-2 break-all text-xs text-[#c7ed45] hover:underline"><Mail className="h-4 w-4 shrink-0" />{office.email}</a>
                      <a href={'tel:' + office.dial} className="flex items-center gap-2 text-[#d2ddd5] hover:text-white"><Phone className="h-4 w-4 text-[#c7ed45]" />{office.phone}</a>
                      <a href={'https://wa.me/' + office.dial.slice(1)} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-[#c7ed45]/50 px-3 py-1.5 text-xs font-bold text-[#c7ed45] hover:bg-white/10">Contact on WhatsApp</a>
                    </article>
                  ))}
                  <div className="rounded-xl border border-white/15 p-4 text-xs"><strong className="block mb-1">Merchandising Director</strong><a href={'mailto:' + MERCHANDISING_EMAIL} className="break-all text-[#c7ed45] hover:underline">{MERCHANDISING_EMAIL}</a></div>
                </div>

                {/* Submitted Briefs Tracker */}
                {currentUser?.role === 'Administrator' && submittedBriefs.length > 0 && (
                  <div className="rounded-2xl border border-white/15 bg-[#123127] p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#c7ed45]">
                        Recent Sourcing Briefs ({submittedBriefs.length})
                      </span>
                      <FileSpreadsheet className="h-4 w-4 text-[#c7ed45]" />
                    </div>
                    <div className="mt-3 space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {submittedBriefs.slice(0, 4).map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#c7ed45]">
                              {item.referenceCode}
                            </span>
                            <span className="rounded-full bg-[#c7ed45]/20 px-2 py-0.5 text-[10px] font-semibold text-[#c7ed45]">
                              {item.status}
                            </span>
                          </div>
                          <p className="mt-1 font-semibold text-white">
                            {item.companyName} · {item.productCategory}
                          </p>
                          <p className="text-[11px] text-[#c4d1c9]">
                            {item.requestType} · {item.estimatedQuantity} · {item.targetSeason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Sourcing Brief Form */}
              <div className="lg:col-span-7">
                <div className="rounded-3xl bg-[#f6f7f1] p-6 sm:p-8 text-[#17231f] shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce3db] pb-4">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                        Quotes, samples &amp; factory sourcing
                      </span>
                      <h3 className="mt-0.5 font-serif text-2xl text-[#163b30]">
                        Send your sourcing request
                      </h3>
                    </div>
                    <span className="rounded-full bg-[#e8ede3] px-3 py-1 text-[10px] font-bold text-[#163b30]">
                      We aim to reply within 24–48 hours
                    </span>
                  </div>

                  {latestSubmittedBrief && (
                    <div className="mt-5 rounded-2xl border border-[#b9d4ab] bg-[#e9f5e1] p-4 text-xs text-[#163b30]">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3e7323]" />
                        <div>
                          <p className="font-bold">
                            Brief received — Reference {latestSubmittedBrief.referenceCode}
                          </p>
                          <p className="mt-1 text-[#375229]">
                            Thank you, {latestSubmittedBrief.contactName}. Your{' '}
                            <strong>{latestSubmittedBrief.requestType}</strong> brief for{' '}
                            <strong>{latestSubmittedBrief.productCategory}</strong> (
                            {latestSubmittedBrief.estimatedQuantity}) has been logged with our Dhaka
                            merchandising desk.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {briefError && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                      {briefError}
                    </div>
                  )}

                  <form onSubmit={handleSubmitBrief} className="mt-5 space-y-4 text-xs">
                    <div className="hidden" aria-hidden="true"><label>Leave this blank<input tabIndex={-1} autoComplete="off" value={briefForm.websiteTrap || ''} onChange={e=>setBriefForm({...briefForm,websiteTrap:e.target.value})}/></label></div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="brief-contact-name"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Your Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          ref={contactNameInputRef}
                          id="brief-contact-name"
                          type="text"
                          required
                          value={briefForm.contactName}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, contactName: e.target.value })
                          }
                          placeholder="e.g. Sarah Jenkins"
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="brief-company-name"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Brand / Company Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="brief-company-name"
                          type="text"
                          required
                          value={briefForm.companyName}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, companyName: e.target.value })
                          }
                          placeholder="e.g. Studio North Apparel Ltd."
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="brief-email"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Work Email <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="brief-email"
                          type="email"
                          required
                          value={briefForm.email}
                          onChange={(e) => setBriefForm({ ...briefForm, email: e.target.value })}
                          placeholder="buyer@brand.com"
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="brief-phone"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Phone / WhatsApp (Optional)
                        </label>
                        <input
                          id="brief-phone"
                          type="text"
                          value={briefForm.phone}
                          onChange={(e) => setBriefForm({ ...briefForm, phone: e.target.value })}
                          placeholder="+44 / +1 / +880 ..."
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="brief-category"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Product Category
                        </label>
                        <select
                          id="brief-category"
                          value={briefForm.productCategory}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, productCategory: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        >
                          {PRODUCT_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.title}>
                              {c.title}
                            </option>
                          ))}
                          <option value="Multi-category Collection">Multi-category Collection</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="brief-market"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Target Market
                        </label>
                        <select
                          id="brief-market"
                          value={briefForm.targetMarket}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, targetMarket: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        >
                          <option value="UK Fashion (London)">UK Fashion (London)</option>
                          <option value="USA Fashion (New York)">USA Fashion (New York)</option>
                          <option value="Germany / DACH">Germany / DACH</option>
                          <option value="France / Paris">France / Paris</option>
                          <option value="Ireland">Ireland</option>
                          <option value="Japan">Japan</option>
                          <option value="South Korea (Seoul)">South Korea (Seoul)</option>
                          <option value="Other Global Market">Other Global Market</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="brief-request-type"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Inquiry Type
                        </label>
                        <select
                          id="brief-request-type"
                          value={briefForm.requestType}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, requestType: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        >
                          <option value="FOB Quotation">FOB Quotation</option>
                          <option value="Sample Development & Quote">Sample Development &amp; Quote</option>
                          <option value="Factory Sourcing Brief">Factory Sourcing Brief</option>
                          <option value="GarmentFlow AI Demo">GarmentFlow AI Demo</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="brief-qty"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Estimated Quantity
                        </label>
                        <select
                          id="brief-qty"
                          value={briefForm.estimatedQuantity}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, estimatedQuantity: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        >
                          <option value="500 – 1,000 pcs (Trial)">500 – 1,000 pcs (Trial)</option>
                          <option value="1,000 – 3,000 pcs">1,000 – 3,000 pcs</option>
                          <option value="3,000 – 10,000 pcs">3,000 – 10,000 pcs</option>
                          <option value="10,000+ pcs (Program)">10,000+ pcs (Program)</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="brief-season"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Target Season / Window
                        </label>
                        <input
                          id="brief-season"
                          type="text"
                          value={briefForm.targetSeason}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, targetSeason: e.target.value })
                          }
                          placeholder="e.g. SS28 / AW27"
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="brief-fob"
                          className="mb-1.5 block font-bold text-[#163b30]"
                        >
                          Target FOB (Optional)
                        </label>
                        <input
                          id="brief-fob"
                          type="text"
                          value={briefForm.targetFob}
                          onChange={(e) =>
                            setBriefForm({ ...briefForm, targetFob: e.target.value })
                          }
                          placeholder="e.g. $5.20 - $6.50"
                          className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="brief-notes"
                        className="mb-1.5 block font-bold text-[#163b30]"
                      >
                        Fabrication, Tech Pack &amp; Compliance Notes
                      </label>
                      <textarea
                        id="brief-notes"
                        rows={4}
                        value={briefForm.notes}
                        onChange={(e) => setBriefForm({ ...briefForm, notes: e.target.value })}
                        placeholder="Describe styles, GSM, certifications required (e.g. GOTS, OEKO-TEX, BSCI), or ex-factory target dates..."
                        className="w-full rounded-xl border border-[#cbd5c9] bg-white px-3.5 py-2.5 text-[#17231f] focus:border-[#163b30] focus:outline-none"
                      />
                    </div>

                    <label className="flex items-start gap-2 text-xs text-[#52615a]"><input type="checkbox" checked={briefForm.marketingConsent === true} onChange={e=>setBriefForm({...briefForm,marketingConsent:e.target.checked})}/> Optional: I agree to receive occasional apparel collection updates. To withdraw consent, email our merchandising desk.</label>
                    <p className="text-[11px] leading-relaxed text-[#65736c]">By submitting, you are asking our team to contact you about this sourcing enquiry. Please do not include confidential personal information or payment details. Marketing updates are optional and require the separate checkbox above.</p>
                    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[11px] text-[#65736c]">
                        Need internal BOM/FOB tools?{' '}
                        <button
                          type="button"
                          onClick={onEnterPortal}
                          className="font-bold text-[#163b30] underline"
                        >
                          Open Merchandising Portal
                        </button>
                      </span>
                      <button
                        type="submit"
                        disabled={isSubmittingBrief}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#163b30] px-6 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#224d3e] disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5 text-[#c7ed45]" />
                        <span>
                          {isSubmittingBrief ? 'Submitting Brief...' : 'Submit Sourcing Brief'}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <section aria-label="Apparel sourcing questions" className="bg-white px-5 py-12"><div className="mx-auto max-w-4xl"><h2 className="font-serif text-3xl text-[#163b30]">Before you request a garment quote</h2>
<details className="border-b border-[#dce3db] py-4"><summary className="cursor-pointer font-semibold text-[#163b30]">What does Arina Global Sourcing do?</summary><p className="mt-3 leading-7 text-[#52615a]">Arina is an apparel buying house with teams in Dhaka and Dublin. We help brands develop samples, compare Bangladesh factories, calculate garment costs and follow production through shipment.</p></details>
<details className="border-b border-[#dce3db] py-4"><summary className="cursor-pointer font-semibold text-[#163b30]">What should I send for an FOB quotation?</summary><p className="mt-3 leading-7 text-[#52615a]">Send a tech pack or reference photos, measurements, fabric composition and weight, quantities by colour and size, and your delivery window. Include the destination market, target price and any testing or packaging requirements.</p></details>
<details className="border-b border-[#dce3db] py-4"><summary className="cursor-pointer font-semibold text-[#163b30]">How do you calculate the price per garment?</summary><p className="mt-3 leading-7 text-[#52615a]">We estimate fabric consumption by garment part and apply the corresponding material rates. For a sweatshirt, we cost body fleece separately from rib cuffs and waistband. We then add cutting and sewing, trims, decoration, finishing and commercial costs.</p></details>
<details className="border-b border-[#dce3db] py-4"><summary className="cursor-pointer font-semibold text-[#163b30]">Can I request a sample before ordering?</summary><p className="mt-3 leading-7 text-[#52615a]">Yes. Select Sample Development & Quote in the enquiry form. Include a base size, fit notes and any artwork. We review fabric availability, sample costs and timing with you before proceeding.</p></details>
<details className="border-b border-[#dce3db] py-4"><summary className="cursor-pointer font-semibold text-[#163b30]">What is the minimum order and how long will production take?</summary><p className="mt-3 leading-7 text-[#52615a]">Minimums depend on the fabric, dye lot, colour split and factory. Delivery also depends on sample approval, material lead times and production capacity. Share your quantity per colour and required shipment date so we can check both.</p></details>
<p className="mt-6"><a className="underline" href="/garmentflow-ai.html">Explore GarmentFlow AI costing</a> · <a className="underline" href="#contact">Request a sample or FOB quote</a></p></div></section>
      <section aria-label="International markets" className="bg-[#e8ede3] px-5 py-9">
        <div className="mx-auto max-w-[1200px]"><h2 className="font-serif text-2xl text-[#163b30]">Where will you sell your collection?</h2><p className="mt-2 text-sm text-[#52615a]">Choose your market for sourcing guidance and ways to reach our team.</p><nav className="mt-4 flex flex-wrap gap-2"><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/uk.html">United Kingdom</a><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/usa.html">United States</a><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/eu.html">European Union</a><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/ireland.html">Ireland</a><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/japan.html">Japan</a><a className="rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#dce6d7]" href="/markets/south-korea.html">South Korea</a></nav></div>
      </section>
      {/* FOOTER */}
      <PublicSocialLinks />
      <footer className="bg-[#102d24] py-6 text-[#c7d3cb]">
        <div className="mx-auto flex w-[min(1200px,calc(100%-32px))] sm:w-[min(1200px,calc(100%-48px))] flex-wrap items-center justify-between gap-4 text-[11px]">
          <span>
            © 2026 {company.companyName} · Apparel buying-house &amp; merchandising platform. Dublin, Ireland · Dhaka, Bangladesh.
          </span>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-[#c7ed45]"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="hover:text-[#c7ed45]"
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sustainability')}
              className="hover:text-[#c7ed45]"
            >
              Sustainability
            </button>
            <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" onClick={openCompanyProfile} className="hover:text-[#c7ed45]">
              Company Profile
            </a>
            <a href="/garmentflow-ai.html" className="hover:text-[#c7ed45]">GarmentFlow AI operations</a>
            <button
              type="button"
              onClick={onEnterPortal}
              className="font-bold text-[#c7ed45] hover:underline"
            >
              Merchandising Portal
            </button>
          </nav>
        </div>
      </footer>

      {/* Preview the exact approved static PDF, with an independent download action. */}
      <dialog ref={profileDialogRef} aria-labelledby="company-profile-preview-title"
        onClose={() => setProfilePreviewOpen(false)}
        className="m-auto w-[95vw] max-w-5xl max-h-[94dvh] overflow-auto rounded-2xl border border-[#d0d8ce] bg-[#f6f7f1] p-0 text-[#163b30] shadow-2xl backdrop:bg-[#102820]/70">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d0d8ce] px-4 py-4 sm:px-6">
          <div><h2 id="company-profile-preview-title" className="font-serif text-xl sm:text-2xl">Arina Global Sourcing Co.</h2>
            <p className="text-xs text-[#52615a]">Official company profile · PDF · 6 pages</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/company-profile.pdf" download="Arina_Global_Sourcing_Company_Profile.pdf" className="inline-flex items-center gap-2 rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white hover:bg-[#224d3e]"><Download className="h-4 w-4" /> Download PDF</a>
            <a href="/company-profile.pdf" target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#aebbb1] px-4 py-2 text-xs font-bold">Open in new tab</a>
            <button type="button" aria-label="Close company profile" onClick={() => profileDialogRef.current?.close()} className="rounded-full border border-[#aebbb1] p-2 hover:bg-[#e8ede3]"><X className="h-4 w-4" /></button>
          </div>
        </div>
        {profilePreviewOpen && <iframe src="/company-profile.pdf" title="Arina Global Sourcing Co. official six-page company profile" className="block h-[70dvh] w-full border-0 bg-white" />}
        <p className="px-4 py-3 text-xs text-[#52615a] sm:px-6">If your browser cannot display embedded PDFs, use Open in new tab or Download PDF above. No sign-in is required.</p>
      </dialog>

      {/* Product Category & Lookbook Detail Modal */}
      <ProductCategoryModal
        category={selectedCategory}
        onClose={() => setSelectedCategory(null)}
        onRequestQuote={handlePrefillQuote}
      />

      {/* Product Album (Pictures 01-20, Admin-managed) Modal */}
      <ProductAlbumModal
        category={albumCategory}
        onClose={() => setAlbumCategory(null)}
        onRequestQuote={handlePrefillQuote}
      />

    </div>
  );
};
