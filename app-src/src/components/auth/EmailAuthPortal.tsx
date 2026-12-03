import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  Briefcase,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { vaultAuthService } from '../../services/vaultAuthService';
import { VaultUserAccount } from '../../types';

interface EmailAuthPortalProps {
  onAuthenticated: (user: VaultUserAccount) => void;
  onBackToWebsite?: () => void;
}

export const EmailAuthPortal: React.FC<EmailAuthPortalProps> = ({
  onAuthenticated,
  onBackToWebsite,
}) => {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Lead Apparel Merchandiser');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        if (!email.trim() || !email.includes('@')) {
          setError('Please provide a valid business email address.');
          setIsLoading(false);
          return;
        }
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        if (!password || password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setIsLoading(false);
          return;
        }

        const res = vaultAuthService.signUp({
          email,
          fullName,
          role,
          password,
        });

        if (res.success && res.user) {
          onAuthenticated(res.user);
        } else {
          setError(res.error || 'Failed to create account. Please try again.');
        }
      } else {
        if (!email.trim()) {
          setError('Please enter your email address.');
          setIsLoading(false);
          return;
        }
        if (!password) {
          setError('Please enter your password.');
          setIsLoading(false);
          return;
        }

        const res = vaultAuthService.signIn({
          email,
          password,
          rememberMe,
        });

        if (res.success && res.user) {
          onAuthenticated(res.user);
        } else {
          setError(res.error || 'Invalid credentials. Please verify and try again.');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoAccess = () => {
    const demoUser: VaultUserAccount = {
      id: 'usr-demo-lead',
      email: 'shahanul.islam@gmail.com',
      fullName: 'Md. Shahanul Islam',
      role: 'Lead Apparel Merchandiser',
      passwordHash: '',
      createdAt: new Date().toISOString().split('T')[0],
      lastLoginAt: new Date().toISOString(),
    };
    vaultAuthService.setCurrentUser(demoUser, true);
    onAuthenticated(demoUser);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#070d1e] via-[#0b1633] to-[#0f284e] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 text-slate-100">
      <div className="w-full max-w-md">
        {onBackToWebsite && (
          <div className="mb-4 flex justify-start">
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-xs transition-colors hover:bg-white/20 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Arina Global Website</span>
            </button>
          </div>
        )}
        {/* Brand Header & Logo Card */}
        <div className="text-center mb-8">
          <div className="inline-flex flex-col items-center justify-center mb-4">
            {/* Brand Emblem Logo Badge */}
            <div className="p-2.5 bg-white rounded-2xl border border-white/30 shadow-2xl mb-3 flex items-center justify-center">
              <img
                src="/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png"
                alt="Arina Global Sourcing Co. Logo"
                className="h-20 sm:h-24 w-auto object-contain rounded-xl"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-[11px] font-mono tracking-widest text-teal-300 uppercase">
                Enterprise Merchandising Portal
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Arina Global Sourcing Co.
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-sm mx-auto">
            AI-Driven Apparel Merchandising, Technical Lookbook & Buyer Proposal Platform
          </p>
        </div>

        {/* Auth Form Container */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200/90 text-slate-900">
          {/* Tabs: Sign Up vs Sign In */}
          <div className="flex p-1 bg-slate-100 rounded-xl mb-6 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                mode === 'signup'
                  ? 'bg-white text-[#0f284e] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Sign Up (Email)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                mode === 'signin'
                  ? 'bg-white text-[#0f284e] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Md. Shahanul Islam"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-500 text-slate-900 bg-white"
                    />
                  </div>
                </div>

                {/* Role */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Merchandising Role
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-500 text-slate-900 bg-white"
                    >
                      <option value="Lead Apparel Merchandiser">Lead Apparel Merchandiser</option>
                      <option value="Senior Sourcing Director">Senior Sourcing Director</option>
                      <option value="Technical Apparel Designer">Technical Apparel Designer</option>
                      <option value="Garment Technologist">Garment Technologist</option>
                      <option value="European Retail Buyer">European Retail Buyer</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Work Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com or gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-500 text-slate-900 bg-white"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Create a secure password (min 6 chars)' : 'Enter your password'}
                  className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-500 text-slate-900 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                <span>Remember me on this workstation</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-[#0f284e] hover:bg-[#18396e] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 disabled:opacity-50 mt-2"
            >
              <span>{mode === 'signup' ? 'Create Account & Enter Dashboard' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Access Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-white px-3 text-slate-400 font-semibold tracking-wider">
                Or Instant Preview
              </span>
            </div>
          </div>

          {/* 1-Click Demo Merchandiser Access */}
          <button
            type="button"
            onClick={handleQuickDemoAccess}
            className="w-full py-2.5 px-4 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100/70 text-teal-900 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-2xs"
          >
            <Sparkles className="h-4 w-4 text-teal-600" />
            <span>Enter Dashboard as Demo Merchandiser (1-Click)</span>
          </button>
        </div>

        {/* Footer Factory Accreditation */}
        <div className="text-center mt-6 text-slate-400 text-xs space-y-1">
          <p className="font-medium text-slate-300">
            Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka
          </p>
          <p className="text-[11px] text-slate-400 font-mono">
            Direct CAD, Consumption & Sourcing Engine · ISO 9001 / Sedex Compliant
          </p>
        </div>
      </div>
    </div>
  );
};
