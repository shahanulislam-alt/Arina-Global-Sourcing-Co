import React, { useState } from 'react';
import { useFormDraft } from '../../hooks/useKeptWork';
import { FolderOpen, FileText, Upload, Download, Search, CheckCircle2, AlertCircle, Clock, X } from 'lucide-react';
import { DocumentItem } from '../../types';
import { storageService } from '../../services/storageService';
import { DemoBadge } from '../common/DemoBadge';

export const DocumentManagement: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>(() => storageService.getDocuments());
  const [selectedType, setSelectedType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    fileName: '',
    fileType: 'Tech Pack' as DocumentItem['fileType'],
    styleNumber: 'GF-2026-JK01',
    buyerName: 'Target Sourcing Services',
    uploadedBy: 'Nusrat Jahan (Senior Merchandiser)',
  });

  useFormDraft('document-form', isModalOpen, formData, (d) => { setFormData(d); setIsModalOpen(true); });

  const docTypes = [
    'All',
    'Tech Pack',
    'Lab Dip',
    'Test Report',
    'Trim Card',
    'Inspection Certificate',
  ];

  const filteredDocs = documents.filter((doc) => {
    const matchesType = selectedType === 'All' || doc.fileType === selectedType;
    const matchesSearch =
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.styleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.buyerName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fileName) return;

    const newDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      fileName: formData.fileName,
      fileType: formData.fileType,
      styleNumber: formData.styleNumber,
      buyerName: formData.buyerName,
      fileSize: '2.4 MB',
      uploadDate: new Date().toISOString().split('T')[0],
      uploadedBy: formData.uploadedBy,
      status: 'Verified',
    };

    storageService.saveDocument(newDoc);
    setDocuments(storageService.getDocuments());
    setIsModalOpen(false);
  };

  const handleSimulateDownload = (doc: DocumentItem) => {
    const dummy = `Arina Global Sourcing AI Document Vault\nDocument: ${doc.fileName}\nStyle: ${doc.styleNumber}\nBuyer: ${doc.buyerName}\nStatus: ${doc.status}\nAudited by: ${doc.uploadedBy}\nTimestamp: ${new Date().toISOString()}`;
    const blob = new Blob([dummy], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">RMG Document & Compliance Vault</h2>
            <DemoBadge label="DOCUMENT REPO" />
          </div>
          <p className="text-xs text-slate-500">
            Tech Packs, Lab Dip shade approvals, SGS/Intertek test reports, and factory trim cards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search documents or styles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-60 rounded-lg border border-slate-300 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Type Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {docTypes.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedType(t)}
            className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
              selectedType === t
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Documents Grid / Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Document Title</th>
                <th className="px-4 py-3 font-semibold">Classification</th>
                <th className="px-4 py-3 font-semibold">Style Reference</th>
                <th className="px-4 py-3 font-semibold">Buyer Organization</th>
                <th className="px-4 py-3 font-semibold">Uploaded Date & By</th>
                <th className="px-4 py-3 font-semibold">Compliance Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                      <div>
                        <span className="font-semibold text-slate-900 block truncate max-w-xs">{doc.fileName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{doc.fileSize}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                      {doc.fileType}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                    {doc.styleNumber}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {doc.buyerName}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-mono text-slate-800">{doc.uploadDate}</div>
                    <div className="text-[10px] text-slate-400">{doc.uploadedBy}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{doc.status}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => handleSimulateDownload(doc)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      title="Download Document"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Document Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">Upload RMG Technical Dossier</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document File Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fileName}
                  onChange={(e) => setFormData({ ...formData, fileName: e.target.value })}
                  placeholder="e.g. SGS_Final_Inspection_Report_TS08.pdf"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Classification</label>
                <select
                  value={formData.fileType}
                  onChange={(e) => setFormData({ ...formData, fileType: e.target.value as any })}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Tech Pack">Tech Pack</option>
                  <option value="Lab Dip">Lab Dip Shade Card</option>
                  <option value="Test Report">Fabric Test Report (Intertek / SGS)</option>
                  <option value="Trim Card">Approved Trim Card</option>
                  <option value="Inspection Certificate">Inline / Final Inspection Certificate</option>
                  <option value="Shipping Doc">Commercial Invoice / Packing List</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Style Reference</label>
                  <input
                    type="text"
                    value={formData.styleNumber}
                    onChange={(e) => setFormData({ ...formData, styleNumber: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 font-mono uppercase focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Buyer Organization</label>
                  <input
                    type="text"
                    value={formData.buyerName}
                    onChange={(e) => setFormData({ ...formData, buyerName: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-md px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-teal-600 px-4 py-1.5 font-semibold text-white hover:bg-teal-700"
                >
                  Upload & Index
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
