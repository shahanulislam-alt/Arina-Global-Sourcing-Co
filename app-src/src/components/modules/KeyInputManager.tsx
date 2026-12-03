import React, { useState, useEffect } from 'react';
import {
  Key,
  Lock,
  Unlock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Sparkles,
  DollarSign,
  Building2,
  Trash2,
  ExternalLink,
  Save,
  HelpCircle,
  Layers,
  Settings,
  Check,
  AlertTriangle,
  User,
  Mail,
  UserPlus,
  LogIn,
  KeyRound,
  Shield,
  ArrowRight,
} from 'lucide-react';
import { geminiService } from '../../services/geminiService';
import { providerService } from '../../services/providerService';
import { vaultAuthService } from '../../services/vaultAuthService';
import { clearSessionSecret, getSessionSecret, setSessionSecret } from '../../services/sessionSecrets';
import { ProviderStatusReport, VaultUserAccount } from '../../types';

export const KeyInputManager: React.FC = () => {
  // User account gate for this browser-local demo vault.
  const [currentUser, setCurrentUser] = useState<VaultUserAccount | null>(() => {
    return vaultAuthService.getCurrentUser();
  });
  
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return Boolean(vaultAuthService.getCurrentUser() || sessionStorage.getItem('arina_vault_auth') === 'true');
  });

  // Auth Mode: 'sign-in' | 'sign-up' | 'forgot-password'
  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up' | 'forgot-password'>('sign-in');

  // Sign In credentials
  const [loginEmail, setLoginEmail] = useState<string>(() => {
    const user = vaultAuthService.getCurrentUser();
    if (user?.email) return user.email;
    const accounts = vaultAuthService.getAccounts();
    return accounts[0]?.email || 'shahanul.islam@gmail.com';
  });
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  // Sign Up credentials
  const [signUpFullName, setSignUpFullName] = useState<string>('Md. Shahanul Islam');
  const [signUpEmail, setSignUpEmail] = useState<string>('shahanul.islam@gmail.com');
  const [signUpRole, setSignUpRole] = useState<string>('Lead Apparel Merchandiser');
  const [signUpPassword, setSignUpPassword] = useState<string>('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState<string>('');
  const [showSignUpPassword, setShowSignUpPassword] = useState<boolean>(false);

  // Password Reset credentials
  const [resetEmail, setResetEmail] = useState<string>('shahanul.islam@gmail.com');
  const [resetNewPassword, setResetNewPassword] = useState<string>('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState<string>('');
  const [showResetPassword, setShowResetPassword] = useState<boolean>(false);

  // Auth feedback messages
  const [authError, setAuthError] = useState<string>('');
  const [authSuccessNotice, setAuthSuccessNotice] = useState<string>('');

  // Active Sub-tab inside Key Input Manager
  const [activeTab, setActiveTab] = useState<'ai-keys' | 'export-keys' | 'budget' | 'merchandising'>('ai-keys');

  // Key states
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false);
  const [openAiKey, setOpenAiKey] = useState<string>('');
  const [showOpenAiKey, setShowOpenAiKey] = useState<boolean>(false);
  const [cloudflareAccountId, setCloudflareAccountId] = useState<string>('');
  const [cloudflareApiToken, setCloudflareApiToken] = useState<string>('');
  const [showCloudflareToken, setShowCloudflareToken] = useState<boolean>(false);
  const [gammaKey, setGammaKey] = useState<string>('');
  const [showGammaKey, setShowGammaKey] = useState<boolean>(false);

  // Merchandising Profile Keys
  const [leadMerchandiser, setLeadMerchandiser] = useState<string>(() => {
    return localStorage.getItem('arina_lead_merchandiser') || 'Lead Merchandiser (Arina Global Sourcing Co.)';
  });
  const [factoryUnit, setFactoryUnit] = useState<string>(() => {
    return localStorage.getItem('arina_factory_unit') || 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka';
  });
  const [defaultCurrency, setDefaultCurrency] = useState<string>(() => {
    return localStorage.getItem('arina_default_currency') || 'USD';
  });

  // Budget Limits
  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState<number>(5.0);
  const [isUpdatingBudget, setIsUpdatingBudget] = useState<boolean>(false);

  // Status Reports & Testing
  const [providerStatus, setProviderStatus] = useState<ProviderStatusReport | null>(null);
  const [isTestingGemini, setIsTestingGemini] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    model?: string;
    latencyMs?: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load stored keys on mount
  useEffect(() => {
    const savedGemini = getSessionSecret('secure_gemini_api_key');
    setGeminiKey(savedGemini);

    const savedOpenAi = getSessionSecret('secure_openai_api_key');
    setOpenAiKey(savedOpenAi);

    const savedCfAccount = getSessionSecret('secure_cloudflare_account_id');
    setCloudflareAccountId(savedCfAccount);

    const savedCfToken = getSessionSecret('secure_cloudflare_api_token');
    setCloudflareApiToken(savedCfToken);

    const savedGamma = getSessionSecret('secure_gamma_api_key');
    setGammaKey(savedGamma);

    // Refresh active user
    const current = vaultAuthService.getCurrentUser();
    if (current) {
      setCurrentUser(current);
      setIsAuthenticated(true);
    }

    refreshStatus();
  }, []);

  const refreshStatus = async () => {
    try {
      const status = await providerService.getProviderStatus();
      setProviderStatus(status);
      if (status.budget) {
        setMonthlyBudgetInput(status.budget.monthlyBudgetUsd);
      }
    } catch (err) {
      console.warn('Failed to refresh status:', err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Sign In handler
  const handleSignIn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccessNotice('');

    const res = vaultAuthService.signIn({
      email: loginEmail,
      password: loginPassword,
      rememberMe,
    });

    if (res.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthenticated(true);
      setLoginPassword('');
      showToast(`Welcome, ${res.user.fullName}! Vault unlocked successfully.`);
    } else {
      setAuthError(res.error || 'Incorrect email or password.');
    }
  };

  // Sign Up / Set Up Password handler
  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessNotice('');

    if (signUpPassword !== signUpConfirmPassword) {
      setAuthError('Passwords do not match. Please verify both password fields.');
      return;
    }

    if (signUpPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    const res = vaultAuthService.signUp({
      email: signUpEmail,
      password: signUpPassword,
      fullName: signUpFullName,
      role: signUpRole,
    });

    if (res.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthenticated(true);
      setSignUpPassword('');
      setSignUpConfirmPassword('');
      showToast(`Account created & password set for ${res.user.email}! Vault unlocked.`);
    } else {
      setAuthError(res.error || 'Failed to create account.');
    }
  };

  // Reset Password handler
  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessNotice('');

    if (resetNewPassword !== resetConfirmPassword) {
      setAuthError('New passwords do not match.');
      return;
    }

    const res = vaultAuthService.resetPassword(resetEmail, resetNewPassword);
    if (res.success) {
      setAuthSuccessNotice('Password successfully updated! You can now sign in with your new password.');
      setLoginEmail(resetEmail);
      setLoginPassword(resetNewPassword);
      setResetNewPassword('');
      setResetConfirmPassword('');
      setAuthMode('sign-in');
    } else {
      setAuthError(res.error || 'Password update failed.');
    }
  };

  // Sign Out / Lock handler
  const handleLock = () => {
    vaultAuthService.signOut();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setLoginPassword('');
    setAuthError('');
    setAuthSuccessNotice('');
    showToast('Vault locked successfully.');
  };

  // Gemini Key Actions
  const handleSaveGeminiKey = () => {
    const trimmed = geminiKey.trim();
    if (trimmed) {
      setSessionSecret('secure_gemini_api_key', trimmed);
      showToast('Gemini API key is available in memory until this page is closed or refreshed.');
    } else {
      clearSessionSecret('secure_gemini_api_key');
      showToast('Gemini API Key cleared.');
    }
    refreshStatus();
  };

  const handleClearGeminiKey = () => {
    clearSessionSecret('secure_gemini_api_key');
    setGeminiKey('');
    setTestResult(null);
    showToast('Gemini API Key removed.');
    refreshStatus();
  };

  const handleTestGeminiKey = async () => {
    setIsTestingGemini(true);
    setTestResult(null);
    try {
      const res = await geminiService.testConnection();
      setTestResult({
        success: res.success,
        message: res.message || (res.success ? 'Gemini AI connection verified!' : 'Connection test failed.'),
        model: res.model,
        latencyMs: res.latencyMs,
      });
      refreshStatus();
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err?.message || 'Connection test failed. Please verify key credentials.',
      });
    } finally {
      setIsTestingGemini(false);
    }
  };

  // OpenAI Key Actions
  const handleSaveOpenAiKey = () => {
    const trimmed = openAiKey.trim();
    if (trimmed) {
      setSessionSecret('secure_openai_api_key', trimmed);
      showToast('OpenAI API key is available in memory until this page is closed or refreshed.');
    } else {
      clearSessionSecret('secure_openai_api_key');
      showToast('OpenAI API Key cleared.');
    }
    refreshStatus();
  };

  const handleClearOpenAiKey = () => {
    clearSessionSecret('secure_openai_api_key');
    setOpenAiKey('');
    showToast('OpenAI API Key removed.');
    refreshStatus();
  };

  // Cloudflare Workers AI Actions
  const handleSaveCloudflareConfig = () => {
    const acc = cloudflareAccountId.trim();
    const tok = cloudflareApiToken.trim();
    if (acc) {
      setSessionSecret('secure_cloudflare_account_id', acc);
    } else {
      clearSessionSecret('secure_cloudflare_account_id');
    }
    if (tok) {
      setSessionSecret('secure_cloudflare_api_token', tok);
    } else {
      clearSessionSecret('secure_cloudflare_api_token');
    }
    showToast('Cloudflare Workers AI credentials updated.');
    refreshStatus();
  };

  // Gamma Key Actions
  const handleSaveGammaKey = () => {
    const trimmed = gammaKey.trim();
    if (trimmed) {
      setSessionSecret('secure_gamma_api_key', trimmed);
      showToast('Gamma API Key saved.');
    } else {
      clearSessionSecret('secure_gamma_api_key');
      showToast('Gamma API Key cleared.');
    }
  };

  // Save Budget Limits
  const handleSaveBudgetLimits = async () => {
    setIsUpdatingBudget(true);
    try {
      const res = await providerService.updateBudget(monthlyBudgetInput);
      if (res.success) {
        showToast('Monthly AI budget limits updated successfully!');
        refreshStatus();
      } else {
        showToast('Failed to update budget limits.');
      }
    } catch (err) {
      showToast('Error updating budget.');
    } finally {
      setIsUpdatingBudget(false);
    }
  };

  // Save Merchandising Profile Keys
  const handleSaveMerchandisingKeys = () => {
    localStorage.setItem('arina_lead_merchandiser', leadMerchandiser.trim());
    localStorage.setItem('arina_factory_unit', factoryUnit.trim());
    localStorage.setItem('arina_default_currency', defaultCurrency.trim());
    showToast('Merchandising factory keys & default settings saved!');
  };

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* 1. Breadcrumb Bar */}
      <div className="flex items-center justify-between border-b border-slate-200/90 bg-white px-6 py-3 rounded-xl shadow-xs">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400">Workspace</span>
          <span className="text-slate-400">/</span>
          <span className="text-slate-900 font-semibold">Key Input & Credentials Vault</span>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && currentUser && (
            <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-lg text-xs">
              <User className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <span className="font-bold text-slate-800">{currentUser.fullName}</span>
              <span className="text-slate-400">({currentUser.email})</span>
              <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-1.5 py-0.5 rounded font-mono">
                {currentUser.role}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs">
            {isAuthenticated ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-medium">
                <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                <span>Vault Unlocked</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
                <Lock className="h-3.5 w-3.5 text-amber-600" />
                <span>Vault Locked</span>
              </span>
            )}
          </div>

          {isAuthenticated && (
            <button
              onClick={handleLock}
              className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition-colors flex items-center gap-1.5"
              title="Lock Vault & End Session"
            >
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>Lock Vault</span>
            </button>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. Main Page Header */}
      <div className="bg-gradient-to-br from-[#0c1527] via-[#101c36] to-[#16274a] text-white rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-slate-950 font-bold shadow-xs">
                <Key className="h-4 w-4" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Key Input & Credentials Vault
              </h1>
              <span className="rounded bg-teal-500/20 text-teal-300 border border-teal-400/40 px-2.5 py-0.5 text-[10px] font-bold font-mono">
                SECURE AES-256
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Input and configure your Gemini API Key, OpenAI Key, Canva/Gamma export tokens, and merchandising parameters for Arina Global Sourcing Co.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 px-3.5 py-2 text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                Active AI Model
              </span>
              <span className="text-xs font-bold text-teal-300 font-mono">
                {providerStatus?.gemini.model || 'gemini-flash-latest'}
              </span>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 px-3.5 py-2 text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                Monthly Spend
              </span>
              <span className="text-xs font-bold text-emerald-300 font-mono">
                ${providerStatus?.budget.monthlySpentUsd || '0.00'} / ${providerStatus?.budget.monthlyBudgetUsd || '5.00'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs inside the Key Input Manager */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/60 text-xs">
          <button
            onClick={() => setActiveTab('ai-keys')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'ai-keys'
                ? 'bg-teal-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Provider Keys (Gemini & OpenAI)</span>
          </button>

          <button
            onClick={() => setActiveTab('export-keys')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'export-keys'
                ? 'bg-teal-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Design & Handoff (Canva & Gamma)</span>
          </button>

          <button
            onClick={() => setActiveTab('budget')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'budget'
                ? 'bg-teal-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Financial Safeguards & Caps</span>
          </button>

          <button
            onClick={() => setActiveTab('merchandising')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'merchandising'
                ? 'bg-teal-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Factory & Merchandising Profile</span>
          </button>
        </div>
      </div>

      {/* 3. Authentication Gate or Unlocked Vault Panels */}
      {!isAuthenticated ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm max-w-xl mx-auto space-y-6 animate-in fade-in">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Secure Key Input Access
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Authenticate with your registered email and password to unlock, review, and modify your API credentials and financial safeguards.
            </p>
          </div>

          {/* Sub-navigation tabs: Sign In vs Sign Up / Set Up Password */}
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('sign-in');
                setAuthError('');
                setAuthSuccessNotice('');
              }}
              className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                authMode === 'sign-in'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="h-3.5 w-3.5 text-teal-600" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('sign-up');
                setAuthError('');
                setAuthSuccessNotice('');
              }}
              className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                authMode === 'sign-up'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 text-amber-600" />
              <span>Sign Up / Set Up Password</span>
            </button>
          </div>

          {/* Feedback messages */}
          {authSuccessNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-start gap-2 shadow-2xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{authSuccessNotice}</div>
            </div>
          )}

          {authError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900 flex items-start gap-2 shadow-2xs">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{authError}</div>
            </div>
          )}

          {/* MODE 1: SIGN IN */}
          {authMode === 'sign-in' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Work / Merchandiser Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="shahanul.islam@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot-password');
                      setResetEmail(loginEmail);
                      setAuthError('');
                    }}
                    className="text-[11px] text-teal-700 hover:text-teal-900 font-semibold"
                  >
                    Forgot or Reset Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password or master admin key..."
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-10 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono shadow-2xs"
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    title={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
                  />
                  <span>Remember me on this device</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0f1c3f] hover:bg-slate-800 text-white font-bold py-3 text-xs transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                <span>Unlock Key Input Vault</span>
              </button>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail('shahanul.islam@gmail.com');
                  }}
                  className="text-teal-700 hover:text-teal-900 font-semibold underline text-[11px]"
                >
                  Use your registered account
                </button>
                <span className="text-[10px] text-slate-400">No shared override password</span>
              </div>
            </form>
          )}

          {/* MODE 2: SIGN UP / SET UP PASSWORD */}
          {authMode === 'sign-up' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Create a browser-local demo account. Do not reuse a sensitive password; this demo stores its login record on this device and is not production authentication.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name / Merchandiser Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    value={signUpFullName}
                    onChange={(e) => setSignUpFullName(e.target.value)}
                    placeholder="e.g. Md. Shahanul Islam"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="e.g. shahanul.islam@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department / Role
                </label>
                <select
                  value={signUpRole}
                  onChange={(e) => setSignUpRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                >
                  <option value="Lead Apparel Merchandiser">Lead Apparel Merchandiser</option>
                  <option value="Head of Global Sourcing">Head of Global Sourcing</option>
                  <option value="Senior Knit/Woven Merchandiser">Senior Knit/Woven Merchandiser</option>
                  <option value="Technical Merchandiser & QA">Technical Merchandiser & QA</option>
                  <option value="Executive Merchandiser / Admin">Executive Merchandiser / Admin</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Set Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5"
                    >
                      {showSignUpPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showSignUpPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    type={showSignUpPassword ? 'text' : 'password'}
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    placeholder="Min. 6 characters..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono shadow-2xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type={showSignUpPassword ? 'text' : 'password'}
                    value={signUpConfirmPassword}
                    onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                    placeholder="Re-enter password..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono shadow-2xs"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 text-xs transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                <span>Create Account & Unlock Vault</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('sign-in');
                    setAuthError('');
                  }}
                  className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Already have credentials? <span className="text-teal-700 underline">Sign In here</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 3: FORGOT / RESET PASSWORD */}
          {authMode === 'forgot-password' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 flex items-start gap-2">
                <KeyRound className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  Enter your registered merchandiser email and specify a new password to restore vault access.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="shahanul.islam@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      New Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5"
                    >
                      {showResetPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showResetPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="Min. 6 characters..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono shadow-2xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-mono shadow-2xs"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0f1c3f] hover:bg-slate-800 text-white font-bold py-3 text-xs transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <KeyRound className="h-4 w-4" />
                <span>Update Password & Proceed to Sign In</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('sign-in');
                    setAuthError('');
                  }}
                  className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Cancel and return to <span className="text-teal-700 underline">Sign In</span>
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* UNLOCKED TAB PANELS */
        <div className="space-y-6">
          {/* TAB 1: AI PROVIDER KEYS */}
          {activeTab === 'ai-keys' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Google Gemini Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Google Gemini API Key
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Primary AI Engine for Trend Research, Concepts & CAD Prompts
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      geminiKey || providerStatus?.gemini.configured
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {geminiKey || providerStatus?.gemini.configured ? 'Configured' : 'No Custom Key'}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-800">
                      API Key Input
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey(!showGeminiKey)}
                      className="text-[11px] text-teal-700 hover:text-teal-900 font-semibold flex items-center gap-1"
                    >
                      {showGeminiKey ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showGeminiKey ? 'Hide' : 'Reveal'}</span>
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={showGeminiKey ? 'text' : 'password'}
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      placeholder="Paste your Gemini API key (AIzaSy...)"
                      className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 font-mono focus:outline-none focus:border-teal-600 bg-slate-50/50"
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Your key is stored securely in local browser memory and passed directly to the local backend proxy. It is never exposed in client logs or exports.
                  </p>
                </div>

                {/* Test Result Display */}
                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      testResult.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {testResult.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-rose-600" />
                      )}
                      <span>{testResult.message}</span>
                    </div>
                    {(testResult.model || testResult.latencyMs !== undefined) && (
                      <p className="text-[10px] font-mono opacity-80">
                        Model: {testResult.model || 'gemini-flash-latest'} • Latency: {testResult.latencyMs || 0}ms
                      </p>
                    )}
                  </div>
                )}

                {/* Gemini Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleTestGeminiKey}
                    disabled={isTestingGemini}
                    className="rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 text-xs font-bold text-teal-800 transition-colors flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3 w-3 ${isTestingGemini ? 'animate-spin' : ''}`} />
                    <span>{isTestingGemini ? 'Testing...' : 'Test Connection'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {geminiKey && (
                      <button
                        type="button"
                        onClick={handleClearGeminiKey}
                        className="rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Clear</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveGeminiKey}
                      className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-1.5 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Key</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* OpenAI Card (Optional Provider) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-800">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        OpenAI API Key (Optional)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Alternative provider for GPT-4o-mini structured concepts
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      openAiKey || providerStatus?.openai.configured
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {openAiKey || providerStatus?.openai.configured ? 'Configured' : 'Optional'}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-800">
                      API Key Input
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowOpenAiKey(!showOpenAiKey)}
                      className="text-[11px] text-purple-700 hover:text-purple-900 font-semibold flex items-center gap-1"
                    >
                      {showOpenAiKey ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showOpenAiKey ? 'Hide' : 'Reveal'}</span>
                    </button>
                  </div>

                  <input
                    type={showOpenAiKey ? 'text' : 'password'}
                    value={openAiKey}
                    onChange={(e) => setOpenAiKey(e.target.value)}
                    placeholder="Paste your OpenAI API key (sk-...)"
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 font-mono focus:outline-none focus:border-purple-600 bg-slate-50/50"
                  />

                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-[11px] text-amber-900 space-y-1">
                    <span className="font-bold flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                      <span>Billing Distinction</span>
                    </span>
                    <p className="leading-relaxed text-amber-800">
                      OpenAI API keys are billed per token via platform.openai.com. Consumer ChatGPT Plus ($20/mo) subscriptions do not include API access.
                    </p>
                  </div>
                </div>

                {/* OpenAI Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {openAiKey && (
                    <button
                      type="button"
                      onClick={handleClearOpenAiKey}
                      className="rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveOpenAiKey}
                    className="rounded-lg bg-purple-700 hover:bg-purple-800 text-white px-4 py-1.5 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Key</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DESIGN & HANDOFF KEYS (Canva & Gamma) */}
          {activeTab === 'export-keys' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Cloudflare Workers AI & Pollinations.ai Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800 font-bold">
                      ⚡
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Free Cloudflare Workers AI & Pollinations.ai
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Photorealistic retail garment, model, and macro visual generation
                      </p>
                    </div>
                  </div>

                  <span className="rounded bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                    Zero-Cost / Free Tier
                  </span>
                </div>

                {/* Pollinations Active Banner */}
                <div className="rounded-xl bg-teal-50/70 border border-teal-200/80 p-3 text-xs text-teal-900 flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Pollinations.ai (Flux.1) is active by default:</strong> Generates photorealistic fashion product flat-lays, editorial models, and fabric textures at <strong>$0.00 cost</strong> with no API key or account needed.
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Cloudflare Account ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={cloudflareAccountId}
                      onChange={(e) => setCloudflareAccountId(e.target.value)}
                      placeholder="e.g. 8f9b2c34d... (from Cloudflare dashboard)"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-amber-600 bg-slate-50/50"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Cloudflare API Token (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowCloudflareToken(!showCloudflareToken)}
                        className="text-[10px] text-slate-400 hover:text-slate-600"
                      >
                        {showCloudflareToken ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <input
                      type={showCloudflareToken ? 'text' : 'password'}
                      value={cloudflareApiToken}
                      onChange={(e) => setCloudflareApiToken(e.target.value)}
                      placeholder="Enter Workers AI API token..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-amber-600 bg-slate-50/50"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                  <span>Models: Flux-1 Schnell & SDXL-Lightning</span>
                  <button
                    type="button"
                    onClick={handleSaveCloudflareConfig}
                    className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 text-xs font-bold transition-colors shadow-2xs"
                  >
                    Save Cloudflare Config
                  </button>
                </div>
              </div>

              {/* Gamma Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800 font-bold">
                      Γ
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Gamma Presentation Key
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Direct handoff to Gamma.app AI slide generator
                      </p>
                    </div>
                  </div>

                  <span className="rounded bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold">
                    PPTX Import Ready
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800">
                    Gamma API Key (Optional)
                  </label>
                  <input
                    type={showGammaKey ? 'text' : 'password'}
                    value={gammaKey}
                    onChange={(e) => setGammaKey(e.target.value)}
                    placeholder="Enter Gamma API Key (gamma_...)"
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 font-mono focus:outline-none focus:border-indigo-600 bg-slate-50/50"
                  />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    You can import the exported PPTX presentation file directly into Gamma.app to create interactive presentations.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleSaveGammaKey}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 text-xs font-bold transition-colors shadow-2xs"
                  >
                    Save Gamma Config
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FINANCIAL SAFEGUARDS & BUDGET */}
          {activeTab === 'budget' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Financial Safeguards & Budget Caps
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Arina Global Sourcing Co. enforces transparent spending limits to guarantee zero runaway costs.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                    Monthly AI Budget
                  </span>
                  <div className="flex items-center gap-1.5 text-slate-900">
                    <span className="text-sm font-bold">$</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={monthlyBudgetInput}
                      onChange={(e) => setMonthlyBudgetInput(parseFloat(e.target.value) || 0)}
                      className="w-24 font-black text-xl bg-white border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 block">Maximum monthly quota</span>
                </div>


                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                    Spent This Month
                  </span>
                  <span className="text-2xl font-black text-emerald-800 block">
                    ${providerStatus?.budget.monthlySpentUsd || '0.00'}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Remaining: ${(monthlyBudgetInput - (providerStatus?.budget.monthlySpentUsd || 0)).toFixed(2)}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">
                    Activity Count
                  </span>
                  <span className="text-2xl font-black text-slate-900 block">
                    {providerStatus?.budget.imagesGeneratedThisMonth || 0} imgs
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {providerStatus?.budget.textCallsThisMonth || 0} trend & concept queries
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Budget caps take effect immediately across all presentation and costing generation tasks.
                </span>

                <button
                  type="button"
                  onClick={handleSaveBudgetLimits}
                  disabled={isUpdatingBudget}
                  className="rounded-lg bg-[#1a3832] hover:bg-[#122824] text-white px-5 py-2 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isUpdatingBudget ? 'Saving...' : 'Update Budget Limits'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: FACTORY & MERCHANDISING PROFILE KEYS */}
          {activeTab === 'merchandising' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Factory & Merchandising Profile Parameters
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Default company parameters used on buyer presentation pitch decks, costing sheets, and tech pack exports.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Company Legal Name
                  </label>
                  <input
                    type="text"
                    disabled
                    value="Arina Global Sourcing Co."
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 p-2.5 text-xs text-slate-600 font-medium cursor-not-allowed"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">Fixed corporate identity</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Lead Merchandiser Identity
                  </label>
                  <input
                    type="text"
                    value={leadMerchandiser}
                    onChange={(e) => setLeadMerchandiser(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">Printed on cover slides and FOB quotations</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Manufacturing Facility Specification
                  </label>
                  <input
                    type="text"
                    value={factoryUnit}
                    onChange={(e) => setFactoryUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">BGMEA registration & unit designations</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Default Export Quotation Currency
                  </label>
                  <select
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600"
                  >
                    <option value="USD">USD ($) - US Dollar (International Standard)</option>
                    <option value="GBP">GBP (£) - British Pound (UK Direct)</option>
                    <option value="EUR">EUR (€) - Euro (European Union Direct)</option>
                  </select>
                  <span className="text-[10px] text-slate-400 block mt-1">Standard currency for FOB pricing</span>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleSaveMerchandisingKeys}
                  className="rounded-lg bg-[#1a3832] hover:bg-[#122824] text-white px-5 py-2 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Merchandising Profile</span>
                </button>
              </div>
            </div>

            {/* Authorized Account Management Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                    <User className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Authenticated Merchandiser Account
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Credentials controlling Key Input Vault access
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded font-mono">
                  Active Session
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Name</span>
                  <span className="font-bold text-slate-800">{currentUser?.fullName || 'Md. Shahanul Islam'}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Email</span>
                  <span className="font-bold text-slate-800 font-mono text-[11px]">{currentUser?.email || 'shahanul.islam@gmail.com'}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Role</span>
                  <span className="font-bold text-teal-800">{currentUser?.role || 'Lead Apparel Merchandiser'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="text-[11px] text-slate-500">
                  API keys are kept in memory only for the current page session.
                </div>
                <button
                  type="button"
                  onClick={handleLock}
                  className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors flex items-center gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  <span>Sign Out & Lock Vault</span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      )}
    </div>
  );
};
