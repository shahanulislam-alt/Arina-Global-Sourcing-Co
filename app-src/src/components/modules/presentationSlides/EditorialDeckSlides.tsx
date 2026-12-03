import React from 'react';
import { Sparkles, Upload, ExternalLink, Loader2 } from 'lucide-react';
import {
  ExtendedBuyerPresentationDeck,
  EditorialSlideDescriptor,
} from '../../../services/editorialDeckService';
import { ProposedCommercialStyle } from '../../../services/buyerTrendPresentationService';

interface SlideFooterProps {
  sectionLabel: string;
  slideNumber: number;
}

const SlideFooter: React.FC<SlideFooterProps> = ({ sectionLabel, slideNumber }) => (
  <div className="mt-auto flex items-center justify-between border-t border-[#d8d4c8] pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#6d7369]">
    <span>ARINA GLOBAL SOURCING CO.</span>
    <div className="flex items-center gap-4">
      <span>{sectionLabel}</span>
      <span className="font-mono text-[#17231f]">
        {String(slideNumber).padStart(2, '0')}
      </span>
    </div>
  </div>
);

interface EditorialSlideRendererProps {
  deck: ExtendedBuyerPresentationDeck;
  descriptor: EditorialSlideDescriptor;
  onJumpToSlide?: (slideNumberIndex: number) => void;
  onUpdateStyle?: (styleIdx: number, field: keyof ProposedCommercialStyle, value: string) => void;
  onUploadStyleImage?: (
    styleIdx: number,
    field: 'modelPhotoUrl' | 'productPhotoUrl',
    file?: File
  ) => void;
  onGenerateStyleImages?: (styleIdx: number) => void;
  generatingStyleIdx?: number | null;
  allDescriptors?: EditorialSlideDescriptor[];
}

export const EditorialSlideRenderer: React.FC<EditorialSlideRendererProps> = ({
  deck,
  descriptor,
  onJumpToSlide,
  onUpdateStyle,
  onUploadStyleImage,
  onGenerateStyleImages,
  generatingStyleIdx,
  allDescriptors = [],
}) => {
  const ed = deck.editorial;

  // SLIDE 01: COVER
  if (descriptor.kind === 'cover') {
    const cover = ed?.cover;
    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide relative flex min-h-[540px] flex-col justify-end overflow-hidden rounded-2xl border border-[#d8d4c8] bg-[#16261f] text-white shadow-lg"
      >
        <img
          src={cover?.heroImageUrl || '/assets/website/market-paris.jpg'}
          alt="Collection editorial cover"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,30,24,0.18) 0%, rgba(16,30,24,0.35) 55%, rgba(14,24,19,0.88) 100%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between px-8 pt-7">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
              alt="Arina Global Sourcing Co."
              className="h-11 w-auto rounded-lg bg-white px-1.5 py-0.5 object-contain shadow-sm"
            />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/95">
              ARINA GLOBAL SOURCING CO. / BUYER CONCEPT
            </span>
          </div>
          <span className="rounded-full border border-white/30 bg-black/35 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#d5ed73] backdrop-blur-xs">
            SLIDE 01
          </span>
        </div>

        <div className="relative z-10 mt-auto p-8 sm:p-10 space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#d5ed73]">
            {cover?.seasonBadge || `${deck.metadata.season} / MODERN COLLECTION`}
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-tight text-white max-w-3xl">
            {cover?.title || deck.metadata.deckTitle}
          </h2>
          <p className="pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/85">
            {cover?.subtitle || deck.metadata.deckSubtitle}
          </p>
        </div>
      </div>
    );
  }

  // SLIDE 02: COLLECTION INTENT
  if (descriptor.kind === 'intent') {
    const intent = ed?.collectionIntent;
    const pillars = intent?.pillars || [
      { num: '01', title: 'BREATHABLE TEXTURE', detail: deck.slide1TrendConcept.textileDirection },
      { num: '02', title: 'RELAXED REFINEMENT', detail: deck.slide1TrendConcept.lifestyleShifts },
      { num: '03', title: 'COLLECTION VERSATILITY', detail: deck.slide1TrendConcept.macroDrivers },
      { num: '04', title: 'COMMERCIAL COLOUR', detail: deck.slide2ColorPalette.storyDescription },
    ];

    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-7 sm:p-10 text-[#17231f] shadow-sm"
      >
        <div className="space-y-6">
          <div className="space-y-2 border-b border-[#d8d4c8] pb-5">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#668046]">
              COLLECTION INTENT
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#163b30]">
              {intent?.headline || deck.slide1TrendConcept.conceptTitle}
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-[#52615a]">
              {intent?.summary || deck.slide1TrendConcept.consumerInsight}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
            {pillars.map((pillar) => (
              <div
                key={pillar.num}
                className="rounded-xl border border-[#dcd8cb] bg-white/80 p-5 space-y-2.5"
              >
                <span className="font-mono text-xs font-extrabold tracking-widest text-[#668046]">
                  {pillar.num}
                </span>
                <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#163b30]">
                  {pillar.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#52615a]">{pillar.detail}</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] italic text-[#6d7369] pt-2">
            {intent?.disclaimerNote ||
              'Trend direction, not a confirmed forecast. Fabric weights and details are development targets.'}
          </p>
        </div>

        <SlideFooter sectionLabel="CONCEPT DIRECTION" slideNumber={descriptor.slideNumber} />
      </div>
    );
  }

  // SLIDE 03: MERCHANDISING COLOUR STORY & MATERIAL PLATFORM
  if (descriptor.kind === 'colour-materials') {
    const palette = deck.slide2ColorPalette.palette;
    const platforms = ed?.materialPlatforms || [
      { title: 'COMPACT COTTON', gsmOrGauge: '200–240 GSM', categories: 'Jersey / piqué / easy cores' },
      { title: 'LINEN & SLUB', gsmOrGauge: '125–180 GSM', categories: 'Camp shirts / summer separates' },
      { title: 'AIRY WOVENS', gsmOrGauge: '95–135 GSM', categories: 'Voile / viscose / lyocell' },
      { title: 'OPENWORK KNITS', gsmOrGauge: '12–14 GG', categories: 'Pointelle / engineered texture' },
    ];

    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-7 sm:p-10 text-[#17231f] shadow-sm"
      >
        <div className="space-y-6">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#668046]">
              MERCHANDISING COLOUR STORY
            </span>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-normal text-[#163b30]">
              {deck.slide2ColorPalette.storyTitle}
            </h2>
          </div>

          {/* 8 Swatches */}
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
            {palette.slice(0, 8).map((sw, idx) => (
              <div key={`${sw.name}-${idx}`} className="space-y-1.5 text-center">
                <div
                  className="h-20 sm:h-24 w-full rounded-xl border border-black/10 shadow-2xs"
                  style={{ backgroundColor: sw.hexCode }}
                />
                <div className="text-xs font-bold text-[#17231f] truncate">{sw.name}</div>
                <div className="font-mono text-[9px] text-[#6d7369] truncate">{sw.pantoneCode}</div>
              </div>
            ))}
          </div>

          {/* Material Platform */}
          <div className="space-y-3 pt-2">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#163b30]">
              MATERIAL PLATFORM
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {platforms.map((mat) => (
                <div
                  key={mat.title}
                  className="rounded-xl border border-[#dcd8cb] bg-white p-4 space-y-1.5"
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#668046]">
                    {mat.title}
                  </div>
                  <div className="font-serif text-xl text-[#163b30]">{mat.gsmOrGauge}</div>
                  <div className="text-xs text-[#52615a]">{mat.categories}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <SlideFooter sectionLabel="COLOUR & MATERIALS" slideNumber={descriptor.slideNumber} />
      </div>
    );
  }

  // DIVISION INTRO SLIDE
  if (descriptor.kind === 'division-intro') {
    const div = ed?.divisionIntros?.[descriptor.divisionIndex];
    const banners = div?.bannerImageUrls || deck.styles.slice(0, 3).map((s) => s.modelPhotoUrl);

    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between overflow-hidden rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] text-[#17231f] shadow-sm"
      >
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          {/* 3-Panel Editorial Strip */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#e8e3d5] p-2 lg:col-span-7">
            {[0, 1, 2].map((i) => (
              <div key={i} className="relative min-h-[260px] lg:min-h-[450px] overflow-hidden rounded-lg bg-[#d8d4c8]">
                <img
                  src={banners[i] || deck.styles[i % deck.styles.length]?.modelPhotoUrl}
                  alt={`${div?.divisionName || 'Collection'} look ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          {/* Right Narrative */}
          <div className="flex flex-col justify-between p-7 sm:p-9 lg:col-span-5">
            <div className="space-y-4">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#668046]">
                {div?.divisionName || 'COLLECTION PRODUCT STORIES'}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-[#163b30]">
                {div?.headline || 'Modern leisure, lightly tailored.'}
              </h2>
              <p className="text-sm leading-relaxed text-[#52615a]">
                {div?.subheadline ||
                  'Commercial core silhouettes balanced with seasonal texture and refined construction.'}
              </p>
            </div>

            <div className="space-y-4 border-t border-[#d8d4c8] pt-5">
              <div>
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#163b30]">
                  KEY TO MARKET
                </span>
                <p className="mt-1 text-xs text-[#52615a]">
                  {div?.keyToMarket || 'Elevated but accessible · high repeat-wear value · relaxed block language'}
                </p>
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-[#6d7369]">
                <span>{deck.metadata.season} / {deck.metadata.targetMarket}</span>
                <span className="font-mono text-[#17231f]">
                  {String(descriptor.slideNumber).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // INDIVIDUAL GARMENT VIEW STYLE CARD SLIDE
  if (descriptor.kind === 'style') {
    const style = deck.styles[descriptor.styleIndex] as ProposedCommercialStyle & {
      uspTagline?: string;
      stylingNote?: string;
    };
    if (!style) return null;

    const isGeneratingThis = generatingStyleIdx === descriptor.styleIndex;

    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-5 sm:p-7 text-[#17231f] shadow-sm"
      >
        <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Visual Column: Model + Inset Product Cutout */}
          <div className="relative lg:col-span-5 flex flex-col gap-2">
            <div className="relative aspect-[3/4] max-h-[440px] w-full overflow-hidden rounded-xl border border-[#dcd8cb] bg-[#eae5d8]">
              <img
                src={style.modelPhotoUrl}
                alt={`${style.commercialName} editorial model`}
                className="h-full w-full object-cover"
              />
              {/* Inset Standalone Garment Photo */}
              <div className="absolute right-3 bottom-3 h-28 w-24 sm:h-32 sm:w-28 overflow-hidden rounded-lg border-2 border-white bg-white shadow-lg">
                <img
                  src={style.productPhotoUrl}
                  alt={`${style.commercialName} garment view`}
                  className="h-full w-full object-cover"
                />
              </div>

              {onGenerateStyleImages && (
                <button
                  type="button"
                  onClick={() => onGenerateStyleImages(descriptor.styleIndex)}
                  disabled={isGeneratingThis}
                  className="no-print absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#163b30]/85 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-xs hover:bg-[#163b30] disabled:opacity-60"
                  title="Generate AI Model & Garment images for this style"
                >
                  {isGeneratingThis ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[#c7ed45]" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-[#c7ed45]" />
                  )}
                  <span>{isGeneratingThis ? 'Generating...' : 'AI Visuals'}</span>
                </button>
              )}
            </div>

            {onUploadStyleImage && (
              <div className="no-print flex items-center gap-2 text-[10px]">
                <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#d0cbbd] bg-white px-2.5 py-1 font-semibold text-[#163b30] hover:bg-[#ece8dc]">
                  <Upload className="h-3 w-3" />
                  <span>Replace Model</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      onUploadStyleImage(descriptor.styleIndex, 'modelPhotoUrl', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#d0cbbd] bg-white px-2.5 py-1 font-semibold text-[#163b30] hover:bg-[#ece8dc]">
                  <Upload className="h-3 w-3" />
                  <span>Replace Garment</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      onUploadStyleImage(descriptor.styleIndex, 'productPhotoUrl', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Right Spec Column */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-[#c7c2b4] bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#163b30]">
                  GARMENT VIEW
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                  {style.category}
                </span>
              </div>

              <div>
                {onUpdateStyle ? (
                  <input
                    value={style.commercialName}
                    onChange={(e) =>
                      onUpdateStyle(descriptor.styleIndex, 'commercialName', e.target.value)
                    }
                    className="w-full bg-transparent font-serif text-2xl sm:text-3xl text-[#163b30] border-b border-transparent focus:border-[#668046] focus:outline-none"
                  />
                ) : (
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#163b30]">
                    {style.commercialName}
                  </h2>
                )}
                <p className="mt-1 font-mono text-xs font-semibold text-[#65736c]">
                  {style.styleNumber} &nbsp;•&nbsp; {style.uspTagline || style.keySellingPoints[0]}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-1 text-xs">
                <div className="rounded-xl border border-[#e0dccf] bg-white p-3">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                    FABRICATION / TARGET
                  </span>
                  {onUpdateStyle ? (
                    <input
                      value={style.fabricComposition}
                      onChange={(e) =>
                        onUpdateStyle(descriptor.styleIndex, 'fabricComposition', e.target.value)
                      }
                      className="mt-1 w-full bg-transparent font-medium text-[#17231f] focus:outline-none"
                    />
                  ) : (
                    <p className="mt-1 font-medium text-[#17231f]">{style.fabricComposition}</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#e0dccf] bg-white p-3">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                    FIT BLOCK
                  </span>
                  {onUpdateStyle ? (
                    <input
                      value={style.silhouette}
                      onChange={(e) =>
                        onUpdateStyle(descriptor.styleIndex, 'silhouette', e.target.value)
                      }
                      className="mt-1 w-full bg-transparent font-medium text-[#17231f] focus:outline-none"
                    />
                  ) : (
                    <p className="mt-1 font-medium text-[#17231f]">{style.silhouette}</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#e0dccf] bg-white p-3">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                    KEY CONSTRUCTION
                  </span>
                  {onUpdateStyle ? (
                    <textarea
                      rows={2}
                      value={style.constructionDetails}
                      onChange={(e) =>
                        onUpdateStyle(descriptor.styleIndex, 'constructionDetails', e.target.value)
                      }
                      className="mt-1 w-full bg-transparent text-[#52615a] focus:outline-none resize-none"
                    />
                  ) : (
                    <p className="mt-1 text-[#52615a]">{style.constructionDetails}</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#e0dccf] bg-white p-3">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                    PROPOSED COLOURWAYS
                  </span>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {style.colorways.map((cw) => (
                      <div key={cw.name} className="flex items-center gap-2">
                        <span
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: cw.hex }}
                        />
                        <span className="text-xs font-semibold text-[#17231f]">{cw.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#52615a] pt-1">
                <strong className="uppercase tracking-wider text-[#163b30]">STYLING /</strong>{' '}
                {style.stylingNote || style.designRationale || 'Pair with tonal seasonal separates.'}
              </p>
            </div>

            <SlideFooter sectionLabel="AI CONCEPT / SPEC TO VALIDATE" slideNumber={descriptor.slideNumber} />
          </div>
        </div>
      </div>
    );
  }

  // RANGE AT A GLANCE SLIDE
  if (descriptor.kind === 'range-overview') {
    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-7 sm:p-9 text-[#17231f] shadow-sm"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#d8d4c8] pb-3">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#668046]">
                RANGE AT A GLANCE
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#163b30]">
                {deck.styles.length} development-ready concepts
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-[#65736c]">
              Click any card to inspect full garment specification
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {deck.styles.map((st, idx) => {
              const targetIdx = allDescriptors.findIndex(
                (d) => d.kind === 'style' && d.styleIndex === idx
              );
              return (
                <button
                  key={`${st.styleNumber}-${idx}`}
                  type="button"
                  onClick={() => targetIdx >= 0 && onJumpToSlide?.(targetIdx)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#dcd8cb] bg-white text-left transition-all hover:border-[#163b30] hover:shadow-md"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#eae5d8]">
                    <img
                      src={st.modelPhotoUrl}
                      alt={st.commercialName}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block font-mono text-[10px] font-bold text-[#668046]">
                      {st.styleCode}
                    </span>
                    <span className="block truncate text-[11px] font-semibold text-[#17231f]">
                      {st.commercialName}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <SlideFooter sectionLabel="RANGE ASSORTMENT" slideNumber={descriptor.slideNumber} />
      </div>
    );
  }

  // BUYER-READY DEVELOPMENT PLAN SLIDE
  if (descriptor.kind === 'development-plan') {
    const plan = ed?.developmentPlan;
    const terms = deck.slideFinalMoqLeadTime;

    return (
      <div
        id={`slide-page-${descriptor.slideNumber}`}
        className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-7 sm:p-10 text-[#17231f] shadow-sm"
      >
        <div className="space-y-6">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#668046]">
              BUYER-READY DEVELOPMENT PLAN
            </span>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#163b30]">
              From concept to sample room
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#dcd8cb] bg-white p-5 space-y-2.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#163b30]">
                CORE VOLUME / PRIORITISE
              </h3>
              <ul className="space-y-1.5 text-xs text-[#52615a]">
                {(plan?.coreVolume || []).map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#dcd8cb] bg-white p-5 space-y-2.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#668046]">
                FASHION TEST / SELECTIVE
              </h3>
              <ul className="space-y-1.5 text-xs text-[#52615a]">
                {(plan?.fashionTest || []).map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#dcd8cb] bg-white p-5 space-y-2.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#163b30]">
                FUNCTIONAL CAPSULE
              </h3>
              <ul className="space-y-1.5 text-xs text-[#52615a]">
                {(plan?.functionalCapsule || []).map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Commercial MOQ & Lead Time Bar */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#d0cbbd] bg-[#e9eee5] p-4 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#668046]">MOQ / Style</span>
              <span className="font-semibold text-[#163b30]">{terms.moqPerStyle}</span>
            </div>
            <div>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#668046]">Proto / Fit</span>
              <span className="font-semibold text-[#163b30]">{terms.protoSamplingDays} · {terms.fitApprovalDays}</span>
            </div>
            <div>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#668046]">Bulk Production</span>
              <span className="font-semibold text-[#163b30]">{terms.bulkProductionDays}</span>
            </div>
            <div>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#668046]">Compliance</span>
              <span className="font-semibold text-[#163b30]">{terms.complianceCertifications.slice(0, 3).join(' · ')}</span>
            </div>
          </div>

          <p className="text-xs font-semibold text-[#163b30]">
            <span className="uppercase tracking-wider text-[#668046]">NEXT GATE / </span>
            {plan?.nextGate ||
              'Confirm customer brief → sample size set → fit blocks → fabric lab testing → costing → salesman samples.'}
          </p>
        </div>

        <SlideFooter sectionLabel="COMMERCIAL HANDOVER" slideNumber={descriptor.slideNumber} />
      </div>
    );
  }

  // RESEARCH NOTES / SOURCES SLIDE
  const research = ed?.researchSources;
  return (
    <div
      id={`slide-page-${descriptor.slideNumber}`}
      className="presentation-slide flex min-h-[540px] flex-col justify-between rounded-2xl border border-[#d8d4c8] bg-[#f7f5ee] p-7 sm:p-10 text-[#17231f] shadow-sm"
    >
      <div className="space-y-5">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#668046]">
            RESEARCH NOTES / SOURCES
          </span>
          <h2 className="mt-1 font-serif text-3xl text-[#163b30]">
            How this {deck.metadata.season} direction was developed
          </h2>
          <p className="mt-1.5 text-xs text-[#52615a]">
            {research?.introNote || deck.metadata.trendResearchNote}
          </p>
        </div>

        {research?.brandBenchmarksAnalyzed && research.brandBenchmarksAnalyzed.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#163b30] mr-1">
              International Brands Benchmarked:
            </span>
            {research.brandBenchmarksAnalyzed.map((brand) => (
              <span
                key={brand}
                className="rounded-full border border-[#c7c2b4] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#163b30]"
              >
                {brand}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(research?.sources || []).map((src, i) => (
            <div
              key={`${src.title}-${i}`}
              className="rounded-xl border border-[#dcd8cb] bg-white p-4 space-y-1 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <strong className="text-[#163b30]">{src.title}</strong>
                <span className="font-mono text-[10px] text-[#6d7369] shrink-0">{src.date}</span>
              </div>
              <p className="text-[11px] text-[#52615a]">{src.summary}</p>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] text-[#668046] hover:underline"
              >
                <span>{src.publisher || src.url}</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          ))}
        </div>

        <p className="text-[11px] leading-relaxed text-[#6d7369]">
          {research?.disclaimerNote ||
            'All model/product visuals in this deck are illustrative or AI-generated concepts. Fabric compositions, weights, gauge and construction choices require supplier verification, fitting and costing before buyer commitment.'}
        </p>
      </div>

      <SlideFooter sectionLabel="RESEARCH & ASSUMPTIONS" slideNumber={descriptor.slideNumber} />
    </div>
  );
};
