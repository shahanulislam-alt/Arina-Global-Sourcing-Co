import React, { useState } from 'react';
import { Settings, Save, CheckCircle2, ShieldCheck, Building2, Server, Globe } from 'lucide-react';
import { CompanyProfile } from '../../types';
import { useFormDraft } from '../../hooks/useKeptWork';
import { storageService } from '../../services/storageService';
import { DemoBadge } from '../common/DemoBadge';

export const CompanySettings: React.FC = () => {
  const [profile, setProfile] = useState<CompanyProfile>(() => storageService.getCompanyProfile());
  const [isSaved, setIsSaved] = useState(false);

  const unsaved = JSON.stringify(profile) !== JSON.stringify(storageService.getCompanyProfile());
  useFormDraft('company-settings', unsaved, profile, setProfile, () => storageService.getCompanyProfile());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.saveCompanyProfile(profile);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Factory & Buying House Organization Profile</h2>
            <DemoBadge label="COMPANY SETTINGS" />
          </div>
          <p className="text-xs text-slate-500">
            Legal RMG manufacturing entity, BGMEA/BKMEA credentials, export banking, and CAD endpoints.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
        >
          {isSaved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{isSaved ? 'Settings Saved' : 'Save Changes'}</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Organization Details & Licenses (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 text-xs">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-teal-700" />
            <h3 className="font-bold uppercase tracking-wider text-slate-900">
              Corporate & Industrial Identity
            </h3>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Company Registered Name</label>
            <input
              type="text"
              value={profile.companyName}
              onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Trade License #</label>
              <input
                type="text"
                value={profile.tradeLicense}
                onChange={(e) => setProfile({ ...profile, tradeLicense: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">BGMEA Reg. #</label>
              <input
                type="text"
                value={profile.bgmeaMemberId}
                onChange={(e) => setProfile({ ...profile, bgmeaMemberId: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">BKMEA Member #</label>
              <input
                type="text"
                value={profile.bkmeaMemberId}
                onChange={(e) => setProfile({ ...profile, bkmeaMemberId: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Export Factory Complex Location</label>
            <input
              type="text"
              value={profile.factoryAddress}
              onChange={(e) => setProfile({ ...profile, factoryAddress: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Corporate Head Office</label>
            <input
              type="text"
              value={profile.officeAddress}
              onChange={(e) => setProfile({ ...profile, officeAddress: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Official Merchandising Email</label>
              <input
                type="email"
                value={profile.contactEmail}
                onChange={(e) => setProfile({ ...profile, contactEmail: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Direct Phone / PBX</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Column: CAD Gateway & Compliance Badges (5 cols) */}
        <div className="lg:col-span-5 space-y-5 text-xs">
          {/* CAD System Configuration */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="border-b border-slate-100 pb-2.5 flex items-center gap-2">
              <Server className="h-4 w-4 text-teal-700" />
              <h3 className="font-bold uppercase tracking-wider text-slate-900">
                Pattern Room CAD Gateway
              </h3>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Primary CAD System Engine</label>
              <input
                type="text"
                value={profile.cadEngineType}
                onChange={(e) => setProfile({ ...profile, cadEngineType: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">CAD Microservice Endpoint</label>
              <input
                type="text"
                value={profile.cadEngineApiUrl}
                onChange={(e) => setProfile({ ...profile, cadEngineApiUrl: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Compliance & Factory Accreditations */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="border-b border-slate-100 pb-2.5 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <h3 className="font-bold uppercase tracking-wider text-slate-900">
                Factory Compliance & Audit Passports
              </h3>
            </div>

            <div className="space-y-1.5">
              {profile.certifications.map((cert, i) => (
                <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-slate-50 border border-slate-100">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="font-medium text-slate-800 text-[11px]">{cert}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
