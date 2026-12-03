import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, X, RefreshCw, KeyRound, Clock, ShieldCheck, Cpu, Info } from 'lucide-react';
import { geminiService, GeminiStatus, GeminiTestResult } from '../../services/geminiService';

interface GeminiConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GeminiConnectionModal: React.FC<GeminiConnectionModalProps> = ({ isOpen, onClose }) => {
  const [status, setStatus] = useState<GeminiStatus | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<GeminiTestResult | null>(null);
  const [countdown, setCountdown] = useState<number>(0);

  const fetchStatus = async () => {
    const s = await geminiService.getStatus();
    setStatus(s);
    if (s.quotaRetryAfterSeconds > 0) {
      setCountdown(s.quotaRetryAfterSeconds);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      setTestResult(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          fetchStatus();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await geminiService.testConnection();
      setTestResult(res);
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setCountdown(res.retryAfterSeconds);
      }
      fetchStatus();
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Gemini AI Engine Integration</h3>
              <p className="text-xs text-slate-500">Official @google/genai SDK • Free Tier Text & Reasoning</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Status Box */}
          <div className="rounded-lg border border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Connection Status:</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold ${
                  status?.configured
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${status?.configured ? 'bg-emerald-600' : 'bg-amber-600'}`} />
                {status?.configured ? 'CONNECTED (Server-Side)' : 'NOT CONFIGURED'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1 border-t border-slate-200">
              <div>
                <span className="text-slate-500 block text-[11px]">Active Text Model</span>
                <span className="font-mono font-semibold text-slate-900">{status?.model || 'gemini-flash-latest'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Subscription Tier</span>
                <span className="font-semibold text-teal-700">Free Tier (No Billing Required)</span>
              </div>
            </div>

            {/* Quota Exhaustion Alert */}
            {(status?.quotaExhausted || countdown > 0) && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                <div className="flex items-center gap-2 font-semibold">
                  <Clock className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>Free Tier Quota Limit Reached</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  The Gemini free quota has temporarily been exhausted. The quota window resets automatically.
                  {countdown > 0 && (
                    <span className="font-mono font-bold text-amber-950 ml-1">
                      Resetting in approx. {countdown}s...
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Setup Guidance if not configured */}
            {!status?.configured && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <KeyRound className="h-4 w-4 text-blue-700 shrink-0" />
                  <span>Configuring Server-Side Key</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  Your API key is kept completely secret and server-side. To attach or update your key, open{' '}
                  <span className="font-semibold text-blue-950">Settings &gt; Secrets</span> in the left panel of AI Studio and
                  configure <code className="font-mono font-bold text-blue-950">GEMINI_API_KEY</code>.
                </p>
              </div>
            )}
          </div>

          {/* Test Result Message */}
          {testResult && (
            <div
              className={`rounded-lg border p-3.5 text-xs ${
                testResult.success
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2 font-medium">
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
              {testResult.success && testResult.latencyMs && (
                <div className="mt-2 text-[11px] text-emerald-800">
                  Round-trip latency:{' '}
                  <span className="font-mono font-bold">{testResult.latencyMs}ms</span> • Model:{' '}
                  <span className="font-mono font-bold">{testResult.model}</span>
                </div>
              )}
            </div>
          )}

          {/* Capabilities Architecture Breakdown */}
          <div className="space-y-2 text-xs">
            <h4 className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-teal-600" />
              <span>Connected Functions & Architecture Boundaries</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-start gap-2 p-2 rounded bg-slate-50 border border-slate-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900">Apparel Design Briefs & Presentations:</span> Active via server-side Gemini text model.
                </div>
              </div>
              <div className="flex items-start gap-2 p-2 rounded bg-slate-50 border border-slate-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900">Measurement Chart Extraction:</span> Text parsing with mandatory technician review before drafting. Missing values are never fabricated.
                </div>
              </div>
              <div className="flex items-start gap-2 p-2 rounded bg-slate-50 border border-slate-100">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900">Pattern Drafting & Marker Nesting:</span> Executed by the 2D geometric CAD engine — never estimated by generative AI.
                </div>
              </div>
              <div className="flex items-start gap-2 p-2 rounded bg-slate-50 border border-slate-100">
                <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900">Image Generation:</span> Separate capability requiring dedicated image models; not enabled automatically by text connection.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-6 py-3.5">
          <button
            type="button"
            onClick={handleTest}
            disabled={isTesting || countdown > 0}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors disabled:opacity-50 shadow-xs"
          >
            {isTesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>
              {isTesting
                ? 'Testing Real Request...'
                : countdown > 0
                ? `Quota Reset (${countdown}s)`
                : 'Test Gemini Connection'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
