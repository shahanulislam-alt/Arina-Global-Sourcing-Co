import { PUBLIC_OFFICES } from '../../data/publicCompanyContacts';
import React, { useEffect, useState } from 'react';
import { X, Download, FileText, Printer, CheckCircle2, ShieldCheck, Building2 } from 'lucide-react';
import { CompanyProfile } from '../../types';
import {
  PRODUCT_CATEGORIES,
  SERVICE_OFFERINGS,
} from '../../data/websiteCatalogData';

interface CompanyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: CompanyProfile;
  onOpenPortal: () => void;
}

export const CompanyProfileModal: React.FC<CompanyProfileModalProps> = ({
  isOpen,
  onClose,
  company,
  onOpenPortal,
}) => {
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildProfileHtml = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${company.companyName} — Capabilities Profile</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #17231f; background: #ffffff; margin: 0; padding: 24px; line-height: 1.5; }
  .sheet { max-width: 820px; margin: auto; background: #ffffff; padding: 28px; border: 1px solid #dce3db; border-radius: 12px; }
  h1 { color: #163b30; margin: 0 0 4px; font-size: 26px; font-weight: normal; }
  h2 { color: #163b30; border-bottom: 1px solid #dce3db; padding-bottom: 5px; margin-top: 22px; font-size: 16px; font-weight: normal; }
  .meta { font-family: Arial, sans-serif; font-size: 11px; color: #52615a; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-family: Arial, sans-serif; font-size: 11px; }
  th, td { border: 1px solid #dce3db; padding: 7px 9px; text-align: left; }
  th { background: #e8ede3; color: #163b30; }
  ul { padding-left: 18px; font-family: Arial, sans-serif; font-size: 11px; color: #52615a; }
  li { margin-bottom: 5px; }
  .pill { display: inline-block; padding: 4px 9px; border: 1px solid #c0cabb; border-radius: 99px; font-family: Arial, sans-serif; font-size: 10px; margin: 3px 4px 3px 0; color: #163b30; background: #f6f7f1; }
</style>
</head>
<body>
  <div class="sheet">
    <h1>${company.companyName}</h1>
    <div class="meta">Apparel Buying House &amp; Sourcing Partner · Bangladesh</div>
    <p class="meta">Ireland Office: ${PUBLIC_OFFICES[0].address}<br/>Bangladesh Office: ${PUBLIC_OFFICES[1].address}<br/>Factory Complex: ${company.factoryAddress}<br/>Email: ${PUBLIC_OFFICES[1].email} · Phone: ${PUBLIC_OFFICES[1].phone}<br/>Ireland: ${PUBLIC_OFFICES[0].email} · ${PUBLIC_OFFICES[0].phone}<br/>Trade License: ${company.tradeLicense} · BGMEA: ${company.bgmeaMemberId} · BKMEA: ${company.bkmeaMemberId}</p>
    <h2>Core Capabilities</h2>
    <ul>
      ${SERVICE_OFFERINGS.map((s) => `<li><strong>${s.num}. ${s.title}:</strong> ${s.description}</li>`).join('')}
    </ul>
    <h2>Product Categories &amp; Sourcing Matrix</h2>
    <table>
      <thead><tr><th>Category</th><th>Departments</th><th>Sample Lead Time</th><th>Bulk Lead Time</th></tr></thead>
      <tbody>
        ${PRODUCT_CATEGORIES.map(
          (c) =>
            `<tr><td>${c.title}</td><td>${c.departmentScope}</td><td>${c.sampleLeadTime}</td><td>${c.bulkLeadTime}</td></tr>`
        ).join('')}
      </tbody>
    </table>
    <h2>Compliance &amp; Certifications</h2>
    <div>${company.certifications.map((c) => `<span class="pill">${c}</span>`).join('')}</div>
  </div>
</body>
</html>`;

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    setDownloadStatus(null);
    try {
      const html2pdfLib = (window as any).html2pdf;
      if (typeof html2pdfLib !== 'undefined') {
        const container = document.createElement('div');
        container.innerHTML = buildProfileHtml();
        const opt = {
          margin: 8,
          filename: 'Arina_Global_Sourcing_Company_Profile.pdf',
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        };
        await html2pdfLib().from(container).set(opt).save();
        setDownloadStatus('PDF profile downloaded.');
      } else {
        window.print();
        setDownloadStatus('Opened print dialog for PDF export.');
      }
    } catch {
      window.print();
      setDownloadStatus('Opened print dialog for PDF export.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadHtmlSummary = () => {
    const html = buildProfileHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Arina_Global_Sourcing_Capabilities_Summary.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadStatus('HTML capabilities dossier downloaded.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1f18]/75 p-3 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#dce3db] bg-[#f6f7f1] text-[#17231f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce3db] bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
              alt="Arina Global Sourcing Co. Logo"
              className="h-11 w-auto rounded-xl border border-[#dce3db] bg-white object-contain px-2 py-1"
            />
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#668046]">
                Corporate Dossier
              </span>
              <h2 id="profile-modal-title" className="font-serif text-xl text-[#163b30] sm:text-2xl">
                Company Profile &amp; Capabilities Summary
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white hover:bg-[#224d3e] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtmlSummary}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#aebbb1] bg-white px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#e8ede3]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Download HTML</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close company profile modal"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#cdd7cc] bg-white text-[#163b30] hover:bg-[#163b30] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Status notice */}
        {downloadStatus && (
          <div className="flex items-center gap-2 border-b border-[#cde0c4] bg-[#e9f5e1] px-6 py-2 text-xs font-semibold text-[#163b30]">
            <CheckCircle2 className="h-4 w-4 text-[#4a7c2c]" />
            <span>{downloadStatus}</span>
          </div>
        )}

        {/* Printable Profile Sheet */}
        <div className="overflow-y-auto p-4 sm:p-7">
          <div
            id="arina-company-profile-sheet"
            className="rounded-2xl border border-[#dce3db] bg-white p-6 sm:p-8 shadow-xs space-y-6"
          >
            {/* Letterhead */}
            <div className="flex flex-col gap-4 border-b border-[#dce3db] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
                  alt="Arina Global Sourcing Co."
                  className="h-16 w-auto rounded-2xl border border-[#dce3db] bg-white object-contain px-2.5 py-1.5"
                />
                <div>
                  <h3 className="font-serif text-2xl font-normal text-[#163b30]">
                    {company.companyName}
                  </h3>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#668046]">
                    Apparel Buying House &amp; Product Development · Bangladesh
                  </p>
                </div>
              </div>
              <div className="text-xs text-[#52615a] sm:text-right space-y-0.5">
                <p className="font-semibold text-[#17231f]">{PUBLIC_OFFICES[1].email}</p>
                <p>{PUBLIC_OFFICES[1].phone}</p><p>{PUBLIC_OFFICES[0].email} · {PUBLIC_OFFICES[0].phone}</p>
                <p className="font-mono text-[11px] text-[#65736c]">
                  {company.bgmeaMemberId} · {company.bkmeaMemberId}
                </p>
              </div>
            </div>

            {/* Coordinates & Infrastructure */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-[#f6f7f1] p-4 border border-[#e3e9e1]">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#163b30]">
                  <Building2 className="h-3.5 w-3.5 text-[#668046]" />
                  <span>Dublin &amp; Dhaka Offices</span>
                </div>
                <p className="mt-1.5 text-[#52615a]">{PUBLIC_OFFICES[1].address}</p><p className="mt-2 text-[#52615a]">{PUBLIC_OFFICES[0].address}</p>
                <p className="mt-1 font-mono text-[11px] text-[#65736c]">
                  Trade License: {company.tradeLicense}
                </p>
              </div>
              <div className="rounded-xl bg-[#f6f7f1] p-4 border border-[#e3e9e1]">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#163b30]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#668046]" />
                  <span>Partner Production &amp; CAD Hub</span>
                </div>
                <p className="mt-1.5 text-[#52615a]">{company.factoryAddress}</p>
                <p className="mt-1 font-mono text-[11px] text-[#65736c]">
                  CAD: {company.cadEngineType}
                </p>
              </div>
            </div>

            {/* Category Capabilities Matrix */}
            <div>
              <h4 className="font-serif text-lg text-[#163b30]">
                Apparel Categories &amp; Commercial Parameters
              </h4>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#dce3db] bg-[#e8ede3] text-[#163b30]">
                      <th className="px-3 py-2 font-bold">Category</th>
                      <th className="px-3 py-2 font-bold">Departments</th>
                      <th className="px-3 py-2 font-bold">Sample Lead Time</th>
                      <th className="px-3 py-2 font-bold">Bulk Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf0ea]">
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <tr key={cat.id}>
                        <td className="px-3 py-2.5 font-semibold text-[#17231f]">{cat.title}</td>
                        <td className="px-3 py-2.5 text-[#52615a]">{cat.departmentScope}</td>
                        <td className="px-3 py-2.5 text-[#52615a]">{cat.sampleLeadTime}</td>
                        <td className="px-3 py-2.5 text-[#52615a]">{cat.bulkLeadTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Services & Digital Stack */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h4 className="font-serif text-lg text-[#163b30]">Buying-House Workflow</h4>
                <ul className="mt-2.5 space-y-2 text-xs text-[#52615a]">
                  {SERVICE_OFFERINGS.map((svc) => (
                    <li key={svc.num}>
                      <strong className="text-[#17231f]">
                        {svc.num}. {svc.title}:
                      </strong>{' '}
                      {svc.description}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-serif text-lg text-[#163b30]">
                  Compliance &amp; GarmentFlow AI Stack
                </h4>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {company.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="rounded-full border border-[#cdd7cc] bg-[#f6f7f1] px-2.5 py-1 text-[11px] font-semibold text-[#163b30]"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#52615a]">
                  All active collections can be tracked inside{' '}
                  <strong className="text-[#163b30]">GarmentFlow AI</strong>, our digital
                  merchandising workspace covering tech packs, fabric &amp; yarn libraries, FOB
                  costing, buyer proposals, and T&amp;A production milestones.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce3db] bg-white px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52615a] hover:text-[#163b30]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print View</span>
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPortal();
              }}
              className="rounded-full border border-[#163b30] px-4 py-2 text-xs font-bold text-[#163b30] hover:bg-[#e8ede3]"
            >
              Open Merchandising Portal
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#163b30] px-4 py-2 text-xs font-bold text-white hover:bg-[#224d3e]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save PDF Summary</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
