import React, { useState, useEffect } from 'react';
import {
  Lock,
  Key,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Trash2,
  User,
  Mail,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { geminiService } from '../../services/geminiService';
import { vaultAuthService } from '../../services/vaultAuthService';
import { VaultUserAccount } from '../../types';
import { clearSessionSecret, getSessionSecret, setSessionSecret } from '../../services/sessionSecrets';

interface ApiKeyVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyUpdated?: () => void;
}

export default function ApiKeyVaultModal({ isOpen, onClose, onKeyUpdated }: ApiKeyVaultModalProps) {
  const [currentUser, setCurrentUser] = useState<VaultUserAccount | null>(() => {
    return vaultAuthService.getCurrentUser();
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return Boolean(vaultAuthService.getCurrentUser() || sessionStorage.getItem('arina_vault_auth') === 'true');
  });

  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up'>('sign-in');

  // Sign In inputs
  const [loginEmail, setLoginEmail] = useState<string>(() => {
    const user = vaultAuthService.getCurrentUser();
    if (user?.email) return user.email;
    const accounts = vaultAuthService.getAccounts();
    return accounts[0]?.email || 'shahanul.islam@gmail.com';
  });
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up inputs
  const [signUpFullName, setSignUpFullName] = useState('Md. Shahanul Islam');
  const [signUpEmail, setSignUpEmail] = useState('shahanul.islam@gmail.com');
  const [signUpRole, setSignUpRole] = useState('Lead Apparel Merchandiser');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);

  // Api key states
  const [apiKey, setApiKey] = useState('');
  const [savedStatus, setSavedStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showKeyText, setShowKeyText] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);


  useEffect(() => {
    // Check auth status
    const current = vaultAuthService.getCurrentUser();
    if (current) {
      setCurrentUser(current);
      setIsAuthenticated(true);
    } else if (sessionStorage.getItem('arina_vault_auth') === 'true') {
      setIsAuthenticated(true);
    }

    // Load any previously saved key on mount
    const existingKey = getSessionSecret('secure_gemini_api_key');
    if (existingKey) {
      setApiKey(existingKey);
    }
  }, [isOpen]);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const res = vaultAuthService.signIn({
      email: loginEmail,
      password: loginPassword,
      rememberMe: true,
    });

    if (res.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthenticated(true);
      setLoginPassword('');
    } else {
      setErrorMsg(res.error || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (signUpPassword !== signUpConfirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    if (signUpPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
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
    } else {
      setErrorMsg(res.error || 'Registration failed.');
    }
  };

  const handleLock = () => {
    vaultAuthService.signOut();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setLoginPassword('');
    setErrorMsg('');
  };

  const handleSaveKey = () => {
    const trimmed = apiKey.trim();
    if (trimmed) {
      setSessionSecret('secure_gemini_api_key', trimmed);
    } else {
      clearSessionSecret('secure_gemini_api_key');
    }
    setSavedStatus(true);
    if (onKeyUpdated) onKeyUpdated();
    setTimeout(() => setSavedStatus(false), 3000);
  };

  const handleClearKey = () => {
    clearSessionSecret('secure_gemini_api_key');
    setApiKey('');
    setSavedStatus(true);
    setTestResult(null);
    if (onKeyUpdated) onKeyUpdated();
    setTimeout(() => setSavedStatus(false), 3000);
  };

  const handleTestKey = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await geminiService.testConnection();
      setTestResult({
        success: res.success,
        message: res.message || (res.success ? 'Gemini connection verified!' : 'Connection test failed.'),
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-xl p-6 w-full max-w-md text-slate-100 shadow-2xl space-y-4">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <h3 className="text-base font-semibold flex items-center gap-2 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400">
              <Key className="h-4 w-4" />
            </span>
            <span>Secure API Key Vault</span>
          </h3>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-1 rounded transition-colors font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {!isAuthenticated ? (
          /* PASSWORD GATE - EMAIL & PASSWORD AUTH */
          <div className="space-y-4">
            <div className="flex rounded-lg bg-slate-900 p-1 border border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('sign-in');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded transition-all flex items-center justify-center gap-1.5 ${
                  authMode === 'sign-in'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('sign-up');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded transition-all flex items-center justify-center gap-1.5 ${
                  authMode === 'sign-up'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Sign Up / Set Up</span>
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {authMode === 'sign-in' ? (
              <form onSubmit={handleSignIn} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Merchandiser Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                      <Mail className="h-3.5 w-3.5" />
                    </div>
                    <input
                      type="email"
                      placeholder="shahanul.islam@gmail.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1"
                    >
                      {showLoginPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showLoginPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="Enter password..."
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-lg text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Unlock Vault</span>
                </button>

                <div className="flex items-center justify-end text-[11px] text-slate-400 pt-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode('sign-up')}
                    className="text-slate-300 hover:underline"
                  >
                    Need an account? Sign Up
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Md. Shahanul Islam"
                    value={signUpFullName}
                    onChange={(e) => setSignUpFullName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="shahanul.islam@gmail.com"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Role
                  </label>
                  <select
                    value={signUpRole}
                    onChange={(e) => setSignUpRole(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="Lead Apparel Merchandiser">Lead Apparel Merchandiser</option>
                    <option value="Head of Global Sourcing">Head of Global Sourcing</option>
                    <option value="Senior Merchandiser">Senior Merchandiser</option>
                    <option value="Technical Merchandiser">Technical Merchandiser</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Set Password
                    </label>
                    <input
                      type={showSignUpPassword ? 'text' : 'password'}
                      placeholder="Min 6 chars"
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Confirm
                    </label>
                    <input
                      type={showSignUpPassword ? 'text' : 'password'}
                      placeholder="Confirm"
                      value={signUpConfirmPassword}
                      onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-lg text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Create Account & Unlock</span>
                </button>

                <div className="text-center text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => setAuthMode('sign-in')}
                    className="text-teal-400 hover:underline"
                  >
                    Already registered? Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* API KEY MANAGEMENT PANEL */
          <div className="space-y-4">
            <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-lg p-3 text-xs text-emerald-300 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {currentUser ? `${currentUser.fullName} (${currentUser.email})` : 'Vault Unlocked'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLock}
                className="text-[11px] text-slate-400 hover:text-white underline shrink-0"
              >
                Lock
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">
                  Gemini API Key
                </label>
                <button
                  type="button"
                  onClick={() => setShowKeyText(!showKeyText)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1"
                >
                  {showKeyText ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  <span>{showKeyText ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>

              <input
                type={showKeyText ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-teal-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Key will be used for all apparel trend briefs, fabric recommendations, and buyer presentations.
              </p>
            </div>

            {/* Test result message */}
            {testResult && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-start gap-2 ${
                  testResult.success
                    ? 'bg-emerald-900/40 border border-emerald-700/60 text-emerald-200'
                    : 'bg-rose-900/40 border border-rose-700/60 text-rose-200'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <span className="leading-snug">{testResult.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveKey}
                  className="bg-teal-600 hover:bg-teal-500 text-white font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow-2xs"
                >
                  Save Securely
                </button>
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={isTesting}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3 py-2 rounded-lg text-xs transition-colors border border-slate-700 flex items-center gap-1.5"
                >
                  {isTesting && <RefreshCw className="h-3 w-3 animate-spin text-teal-400" />}
                  <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
                </button>
              </div>

              {apiKey && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="text-slate-400 hover:text-rose-400 p-2 rounded transition-colors text-xs flex items-center gap-1"
                  title="Remove saved key"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="text-[11px]">Clear</span>
                </button>
              )}
            </div>

            {savedStatus && (
              <div className="text-xs text-emerald-400 font-medium flex items-center gap-1 animate-pulse">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Credentials saved securely!</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
