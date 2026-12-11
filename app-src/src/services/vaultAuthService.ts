import { VaultUserAccount } from '../types';

const USERS_STORAGE_KEY = 'arina_vault_users_v1';
const ACTIVE_USER_SESSION_KEY = 'arina_vault_active_user_v1';

class VaultAuthService {
  private hashPassword(password: string): string {
    // Basic reversible encoding for client-side storage
    try {
      return btoa(encodeURIComponent(password));
    } catch {
      return password;
    }
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    try {
      return btoa(encodeURIComponent(password)) === storedHash || password === storedHash;
    } catch {
      return password === storedHash;
    }
  }

  public getAccounts(): VaultUserAccount[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.warn('Failed to parse vault accounts:', err);
    }

    return [];
  }

  public saveAccounts(accounts: VaultUserAccount[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
    } catch (err) {
      console.error('Failed to save accounts:', err);
    }
  }

  public signUp(params: {
    email: string;
    password: string;
    fullName: string;
    role?: string;
  }): { success: boolean; user?: VaultUserAccount; error?: string } {
    const email = params.email.trim().toLowerCase();
    const fullName = params.fullName.trim();
    const password = params.password.trim();
    const role = (params.role || 'Lead Apparel Merchandiser').trim();

    if (!email || !email.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    if (!fullName) {
      return { success: false, error: 'Please enter your full name.' };
    }

    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    const accounts = this.getAccounts();
    const existingIndex = accounts.findIndex((a) => a.email.toLowerCase() === email);

    if (existingIndex !== -1) return { success: false, error: 'An account already exists. Please sign in.' };

    const newUser: VaultUserAccount = {
      id: `usr-${Date.now()}`,
      email,
      fullName,
      role,
      passwordHash: this.hashPassword(password),
      createdAt: new Date().toISOString().split('T')[0],
      lastLoginAt: new Date().toISOString(),
    };

    accounts.push(newUser);

    this.saveAccounts(accounts);
    this.setCurrentUser(newUser);

    return { success: true, user: newUser };
  }

  public signIn(params: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): { success: boolean; user?: VaultUserAccount; error?: string } {
    const email = params.email.trim().toLowerCase();
    const password = params.password.trim();

    if (!email) {
      return { success: false, error: 'Please enter your registered email address.' };
    }

    if (!password) {
      return { success: false, error: 'Please enter your password.' };
    }

    const accounts = this.getAccounts();
    const user = accounts.find((a) => a.email.toLowerCase() === email);

    if (!user) {
      return {
        success: false,
        error: 'No account found with this email. Please use the Sign Up tab to create your credentials.',
      };
    }

    if (!this.verifyPassword(password, user.passwordHash)) {
      return { success: false, error: 'Incorrect password. Please verify and retry.' };
    }

    user.lastLoginAt = new Date().toISOString();
    this.saveAccounts(accounts);
    this.setCurrentUser(user, params.rememberMe);

    return { success: true, user };
  }

  public getCurrentUser(): VaultUserAccount | null {
    if (typeof window === 'undefined') return null;
    try {
      const sessionData = sessionStorage.getItem(ACTIVE_USER_SESSION_KEY);
      if (sessionData) return JSON.parse(sessionData);

      const localData = localStorage.getItem(ACTIVE_USER_SESSION_KEY);
      if (localData) return JSON.parse(localData);
    } catch (err) {
      console.warn('Failed to get current user:', err);
    }
    return null;
  }

  public setCurrentUser(user: VaultUserAccount, remember: boolean = true): void {
    if (typeof window === 'undefined') return;
    try {
      const json = JSON.stringify(user);
      sessionStorage.setItem(ACTIVE_USER_SESSION_KEY, json);
      sessionStorage.setItem('arina_vault_auth', 'true');
      if (remember) {
        localStorage.setItem(ACTIVE_USER_SESSION_KEY, json);
      } else {
        localStorage.removeItem(ACTIVE_USER_SESSION_KEY);
      }
    } catch (err) {
      console.warn('Failed to set current user:', err);
    }
  }

  public signOut(): void {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(ACTIVE_USER_SESSION_KEY);
    sessionStorage.removeItem('arina_vault_auth');
    localStorage.removeItem(ACTIVE_USER_SESSION_KEY);
  }

  public resetPassword(email: string, newPassword: string): { success: boolean; error?: string } {
    const cleanEmail = email.trim().toLowerCase();
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'New password must be at least 6 characters.' };
    }

    const accounts = this.getAccounts();
    const userIndex = accounts.findIndex((a) => a.email.toLowerCase() === cleanEmail);

    if (userIndex === -1) {
      return { success: false, error: 'Email address not found. Please Sign Up to set up credentials.' };
    }

    accounts[userIndex].passwordHash = this.hashPassword(newPassword);
    this.saveAccounts(accounts);

    return { success: true };
  }
}

export const vaultAuthService = new VaultAuthService();
