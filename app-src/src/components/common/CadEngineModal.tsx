import React, { useState, useEffect } from 'react';
import { Server, Activity, CheckCircle2, AlertTriangle, X, RefreshCw, ShieldCheck, Info } from 'lucide-react';
import { cadEngineService, CadConnectionConfig } from '../../services/cadEngineService';

interface CadEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChanged?: (config: CadConnectionConfig) => void;
}

export const CadEngineModal: React.FC<CadEngineModalProps> = ({ isOpen, onClose, onConfigChanged }) => {
  const currentConfig = cadEngineService.getConfig();
  const [engineType, setEngineType] = useState(currentConfig.engineType);
  const [isTesting, setIsTesting] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState<{
    configured: boolean;
    connected: boolean;
    gatewayUrl: string | null;
    message: string;
  } | null>(null);

  const [testResult, setTestResult] = useState<{
    connected: boolean;
    latencyMs: number;
    engineVersion: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      cadEngineService.checkGatewayStatus().then(setGatewayStatus);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await cadEngineService.testConnection();
      setTestResult(res);
      const updated = cadEngineService.updateConfig({ engineType, connected: res.connected });
      onConfigChanged?.(updated);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const updated = cadEngineService.updateConfig({
      engineType,
      connected: testResult ? testResult.connected : false,
    });
    onConfigChanged?.(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">CAD Engine Gateway Configuration</h3>
              <p className="text-xs text-slate-500">External Gerber / Lectra / Optitex Server Proxy</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Architectural Notice */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800 leading-relaxed">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900">Genuine CAD Separation Policy:</span>
                <p className="mt-0.5 text-slate-600">
                  Apparel Merchandising AI work Process strictly forbids simulated green status indicators. External CAD vendor credentials (
                  <code className="text-teal-800 font-mono text-[11px]">CAD_VENDOR_GATEWAY_URL</code> and{' '}
                  <code className="text-teal-800 font-mono text-[11px]">CAD_VENDOR_GATEWAY_TOKEN</code>) are managed securely
                  via server-side secrets.
                </p>
              </div>
            </div>
          </div>

          {/* Current Gateway Connection State */}
          <div className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Gateway Status:</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                  currentConfig.connected
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${currentConfig.connected ? 'bg-emerald-600' : 'bg-amber-600'}`} />
                {currentConfig.connected ? 'AUTHENTICATED' : 'EXTERNAL GATEWAY STANDBY'}
              </span>
            </div>

            <div className="text-[11px] text-slate-600">
              Active Engine:{' '}
              <span className="font-semibold text-slate-900">
                {currentConfig.connected
                  ? currentConfig.engineType
                  : 'Built-in 2D Vector Pattern & Geometric Nesting Engine'}
              </span>
            </div>

            {gatewayStatus && (
              <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-1.5">
                {gatewayStatus.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target External CAD Engine</label>
            <select
              value={engineType}
              onChange={(e) => setEngineType(e.target.value as any)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="Direct DXF/AAMA">Built-in Direct DXF / ASTM-D6673 Geometric Engine (Active)</option>
              <option value="Gerber AccuMark">Gerber AccuMark (v15 / v16 OpenCAD)</option>
              <option value="Lectra Modaris">Lectra Modaris (V8R2 / V8R3 Diamino)</option>
              <option value="Optitex PDS">Optitex PDS Nesting Worker</option>
              <option value="Bullmer Assyst">Bullmer Assyst Automarker</option>
            </select>
          </div>

          {/* Test connection output */}
          {testResult && (
            <div
              className={`rounded-lg border p-3.5 text-xs ${
                testResult.connected
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-medium">
                {testResult.connected ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
              {testResult.connected && (
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-emerald-800">
                  <div>Engine: <span className="font-semibold">{testResult.engineVersion}</span></div>
                  <div>Latency: <span className="font-semibold font-mono">{testResult.latencyMs}ms</span></div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-6 py-3.5">
          <button
            type="button"
            onClick={handleTest}
            disabled={isTesting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {isTesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5 text-teal-600" />}
            <span>Test Gateway Connection</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-teal-700 shadow-sm"
            >
              Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
