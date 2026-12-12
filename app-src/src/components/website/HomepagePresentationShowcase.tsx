import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, Pause, Play } from 'lucide-react';
import { HOMEPAGE_PRESENTATION_ID, type ProductAlbumSlot } from '../../services/productAlbumService';

export function HomepagePresentationShowcase({ onManage }: { onManage?: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [slides, setSlides] = useState<ProductAlbumSlot[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/product-albums', { cache: 'no-store', signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error('Showcase unavailable'); return res.json(); })
      .then(data => {
        const slots: unknown = data?.albums?.[HOMEPAGE_PRESENTATION_ID];
        if (!Array.isArray(slots)) return;
        setSlides(slots.filter((slot): slot is ProductAlbumSlot =>
          !!slot && /^\d{2}$/.test(slot.slotNumber) && typeof slot.title === 'string' &&
          typeof slot.imageUrl === 'string' &&
          (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(slot.imageUrl) ||
           /^\/assets\/[a-z0-9_./-]+$/i.test(slot.imageUrl)))
          .sort((a,b) => a.slotNumber.localeCompare(b.slotNumber)).slice(0,20));
      }).catch(() => { /* Keep the homepage's existing introduction visible. */ })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, []);
  const available = slides.filter(slide => !failed.includes(slide.slotNumber));
  const count = available.length;
  const current = count ? available[index % count] : undefined;
  useEffect(() => {
    if (paused || hovered || count < 2) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % count), 5000);
    return () => window.clearInterval(timer);
  }, [paused, hovered, count]);
  if (!current) return loaded && onManage ? (
    <div className="mb-4 flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-[#aebbb1] bg-white/60 p-5 text-center">
      <Images className="h-7 w-7 text-[#668046]" />
      <p className="text-sm font-bold text-[#163b30]">Website presentations</p>
      <p className="text-xs text-[#52615a]">No slides published yet.</p>
      <button type="button" onClick={onManage} className="rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white">Upload PDF / PPTX</button>
    </div>
  ) : null;
  const go = (delta: number) => setIndex(i => (i + delta + count) % count);
  return (
    <section aria-label="Selected product presentations" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      className="mb-4 overflow-hidden rounded-[20px] border border-[#d0d8ce] bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#163b30]">
        <span className="inline-flex items-center gap-1.5"><Images className="h-4 w-4" /> Selected collections</span>
        <div className="flex items-center gap-2">
          <span>{String(index % count + 1).padStart(2,'0')} / {String(count).padStart(2,'0')}</span>
          {onManage && <button type="button" onClick={onManage} className="rounded-full border border-[#d0d8ce] px-2 py-1 text-[10px] normal-case tracking-normal">Manage</button>}
        </div>
      </div>
      <div className="aspect-[4/3] w-full bg-[#f5f6ef]">
        <img key={current.slotNumber} src={current.imageUrl!} alt={current.title}
          className="h-full w-full object-contain"
          onError={() => { setFailed(old => [...old, current.slotNumber]); setIndex(0); }} />
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <p className="min-w-0 flex-1 text-xs font-semibold text-[#163b30]" aria-live={paused ? 'polite' : 'off'}>{current.title}</p>
        {count > 1 && <div className="flex shrink-0 gap-1">
          <button type="button" aria-label="Previous presentation" onClick={() => { setPaused(true); go(-1); }} className="grid h-9 w-9 place-items-center rounded-full border border-[#d0d8ce] text-[#163b30] hover:bg-[#e8ede3]"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label={paused ? 'Play presentations' : 'Pause presentations'} onClick={() => setPaused(p => !p)} className="grid h-9 w-9 place-items-center rounded-full bg-[#163b30] text-white">{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
          <button type="button" aria-label="Next presentation" onClick={() => { setPaused(true); go(1); }} className="grid h-9 w-9 place-items-center rounded-full border border-[#d0d8ce] text-[#163b30] hover:bg-[#e8ede3]"><ChevronRight className="h-4 w-4" /></button>
        </div>}
      </div>
    </section>
  );
}
