import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Search, Shirt, Wand2 } from 'lucide-react';
import type { NavigationModule } from '../../types';
import { buildStyleFile, listStyleNumbers, type ErpStage, type StageStatus, type StyleFile } from '../../services/erpStyleFile';
import { readErpData, startOrderFollowUp } from '../../services/erpData';

const TONE: Record<StageStatus, string> = {
  done: 'text-emerald-800',
  attention: 'text-amber-800',
  todo: 'text-slate-500',
};
const StageIcon: React.FC<{ status: StageStatus }> = ({ status }) =>
  status === 'done' ? <CheckCircle2 aria-label="Done" className={`h-4 w-4 shrink-0 ${TONE.done}`} />
    : status === 'attention' ? <AlertTriangle aria-label="Needs attention" className={`h-4 w-4 shrink-0 ${TONE.attention}`} />
      : <Circle aria-label="Not started" className={`h-4 w-4 shrink-0 ${TONE.todo}`} />;

const Picture: React.FC<{ file: StyleFile; size: string }> = ({ file, size }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-400`}>
    {file.imageUrl ? <img src={file.imageUrl} alt="" className="h-full w-full object-contain" /> : <Shirt aria-hidden className="h-5 w-5" />}
  </span>
);

/** One place to see every style from the library to shipment, what is missing, and what is late. */
export const ErpControlCenter: React.FC<{
  cloudBacked?: boolean;
  onOpen: (module: NavigationModule, styleNumber: string, quoteId?: string) => void;
}> = ({ cloudBacked = true, onOpen }) => {
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' }).format(new Date());

  const files = useMemo(() => {
    void version;
    const data = readErpData();
    return listStyleNumbers(data).map((n) => buildStyleFile(n, data, today)).sort((a, b) =>
      Number(a.shipped) - Number(b.shipped) || Number(b.alerts.length > 0) - Number(a.alerts.length > 0)
      || (a.shipmentDate ?? '9999').localeCompare(b.shipmentDate ?? '9999') || a.styleNumber.localeCompare(b.styleNumber));
  }, [version, today]);
  const q = query.trim().toLowerCase();
  const shown = files.filter((f) => (!onlyAlerts || f.alerts.length > 0) && (!q || `${f.styleNumber} ${f.description} ${f.buyerName} ${f.orders.map((o) => o.orderNumber).join(' ')}`.toLowerCase().includes(q)));
  const active = shown.find((f) => f.styleNumber === selected) ?? shown[0];
  const openOrders = files.filter((f) => f.orders.length && !f.shipped);

  const open = (stage: ErpStage, file: StyleFile) => onOpen(stage.module, file.styleNumber, stage.quoteId);
  const followUp = async (file: StyleFile) => {
    setBusy(true);
    setMessage('');
    try {
      const r = await startOrderFollowUp(file.orders, cloudBacked);
      setMessage([`Created ${r.bookings} draft fabric booking${r.bookings === 1 ? '' : 's'} and ${r.plans} T&A plan${r.plans === 1 ? '' : 's'}.`, ...r.problems].join(' '));
      setVersion((v) => v + 1);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'The follow-up could not be created.');
    } finally {
      setBusy(false);
    }
  };
  const canFollowUp = (file: StyleFile) => file.orders.length > 0 && !file.shipped && file.stages.some((s) => ['fabric', 'plan'].includes(s.key) && s.status === 'todo');

  return (
    <div className="space-y-5 text-sm text-slate-800">
      <div>
        <h1 className="text-xl font-bold text-slate-900">ERP Control Center</h1>
        <p className="text-slate-600">Every style from the library to shipment. Each module fills the next one.</p>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
        {([
          ['Styles', files.length.toLocaleString()],
          ['Open order quantity', `${openOrders.reduce((s, f) => s + f.orderQty, 0).toLocaleString()} pcs`],
          ['Open order value', `$${openOrders.reduce((s, f) => s + f.orderValueUSD, 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`],
          ['Styles with alerts', files.filter((f) => f.alerts.length).length.toLocaleString()],
        ] as const).map(([k, v]) => <div key={k} className="bg-white p-4"><dt className="text-xs text-slate-600">{k}</dt><dd className="mt-1 text-xl font-bold text-slate-900">{v}</dd></div>)}
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 sm:max-w-sm">
          <span className="sr-only">Search styles</span>
          <Search aria-hidden className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search style, buyer or PO" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3" />
        </label>
        <label className="inline-flex items-center gap-2 font-semibold"><input type="checkbox" checked={onlyAlerts} onChange={(e) => setOnlyAlerts(e.target.checked)} /> Only styles with alerts</label>
      </div>

      {!files.length && <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p>No styles yet. Add your first style with its picture to start.</p>
        <button type="button" onClick={() => onOpen('styles', '')} className="mt-3 rounded-lg bg-teal-700 px-4 py-2 font-bold text-white hover:bg-teal-800">Open Style Library</button>
      </div>}
      {files.length > 0 && !shown.length && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center">No styles match.</p>}

      {active && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {shown.map((f) => {
            const done = f.stages.filter((s) => s.status === 'done').length;
            return <li key={f.styleNumber}>
              <button type="button" aria-pressed={f === active} onClick={() => { setSelected(f.styleNumber); setMessage(''); }} className={`flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700 ${f === active ? 'bg-teal-50' : ''}`}>
                <Picture file={f} size="h-14 w-12" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-slate-900">{f.styleNumber}</span>
                  <span className="block truncate text-slate-600">{[f.description, f.buyerName].filter(Boolean).join(', ')}</span>
                  <span className="mt-1 flex gap-1" role="img" aria-label={`${done} of ${f.stages.length} steps done`}>
                    {f.stages.map((s) => <span key={s.key} className={`h-1.5 flex-1 rounded-full ${s.status === 'done' ? 'bg-emerald-600' : s.status === 'attention' ? 'bg-amber-500' : 'bg-slate-200'}`} />)}
                  </span>
                </span>
                <span className="hidden w-32 shrink-0 text-right sm:block">
                  <span className="block font-semibold text-slate-900">{f.orderQty ? `${f.orderQty.toLocaleString()} pcs` : 'No order'}</span>
                  <span className={`block text-xs ${f.alerts.length ? 'font-bold text-amber-800' : 'text-slate-600'}`}>{f.shipped ? 'Shipped' : f.alerts.length ? `${f.alerts.length} alert${f.alerts.length > 1 ? 's' : ''}` : f.shipmentDate ? `Ship ${f.shipmentDate}` : f.next?.label ?? 'Complete'}</span>
                </span>
              </button>
            </li>;
          })}
        </ul>

        <section aria-label={`Style ${active.styleNumber}`} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
          <div className="flex gap-3">
            <Picture file={active} size="h-28 w-24" />
            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold text-slate-900">{active.styleNumber}</h2>
              <p className="text-slate-600">{active.description}</p>
              <p className="text-slate-600">{active.buyerName}</p>
              {active.shipmentDate && !active.shipped && <p className="font-semibold">Shipment {active.shipmentDate}</p>}
            </div>
          </div>
          {active.alerts.length > 0 && <ul className="list-disc space-y-1 rounded-lg border border-amber-300 bg-amber-50 py-2 pl-7 pr-3 text-amber-950">{active.alerts.map((a) => <li key={a}>{a}</li>)}</ul>}
          {active.next && <button type="button" onClick={() => open(active.next!, active)} className="flex w-full items-center justify-between gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-left font-bold text-white hover:bg-teal-800">
            <span>Next: {active.next.action}</span><ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
          </button>}
          {canFollowUp(active) && <button type="button" disabled={busy} onClick={() => void followUp(active)} className="flex w-full items-center gap-2 rounded-lg border border-teal-700 px-4 py-2.5 text-left font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50">
            <Wand2 aria-hidden className="h-4 w-4 shrink-0" /> {busy ? 'Creating…' : 'Create fabric booking and T&A plan from the order'}
          </button>}
          {message && <p role="status" className="rounded-lg bg-slate-100 p-3">{message}</p>}
          <ol className="divide-y divide-slate-100">
            {active.stages.map((s) => <li key={s.key} className="flex items-center gap-3 py-2">
              <StageIcon status={s.status} />
              <span className="min-w-0 flex-1"><span className="block font-semibold text-slate-900">{s.label}</span><span className={`block break-words text-xs ${TONE[s.status]}`}>{s.detail}</span></span>
              <button type="button" onClick={() => open(s, active)} aria-label={`${s.action}: ${s.label}`} className="shrink-0 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50">{s.action}</button>
            </li>)}
          </ol>
        </section>
      </div>}
    </div>
  );
};
