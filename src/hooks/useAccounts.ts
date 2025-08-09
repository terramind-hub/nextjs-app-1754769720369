import { useState, useEffect, useCallback } from 'react';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';
import { generateId } from '@/lib/utils';

interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'investment' | 'cash';
  balance: number;
  currency: string;
  isActive: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

interface UseAccountsReturn {
  accounts: Account[];
  loading: boolean;
  error: string | null;
  addAccount: (accountData: Omit<Account, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<boolean>;
  deleteAccount: (id: string) => Promise<boolean>;
  getAccountById: (id: string) => Account | undefined;
  getAccountsByType: (type: Account['type']) => Account[];
  getActiveAccounts: () => Account[];
  updateAccountBalance: (id: string, newBalance: number) => Promise<boolean>;
  getTotalBalance: () => number;
  getTotalBalanceByType: (type: Account['type']) => number;
  refreshAccounts: () => void;
  getAccountsByStatus: (isActive: boolean) => Account[];
  toggleAccountStatus: (id: string) => Promise<boolean>;
}

export default function useAccounts(): UseAccountsReturn {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load accounts from storage
  const loadAccounts = useCallback(() => {
    try {
      setLoading(true);
      setError(null);
      const storedAccounts = getFromStorage<Account[]>(STORAGE_KEYS.ACCOUNTS) || [];
      setAccounts(storedAccounts);
    } catch (err) {
      setError('Failed to load accounts');
      console.error('Error loading accounts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save accounts to storage
  const saveAccounts = useCallback((accountsToSave: Account[]) => {
    try {
      saveToStorage(STORAGE_KEYS.ACCOUNTS, accountsToSave);
      setAccounts(accountsToSave);
      setError(null);
      return true;
    } catch (err) {
      setError('Failed to save accounts');
      console.error('Error saving accounts:', err);
      return false;
    }
  }, []);

  // Add new account
  const addAccount = useCallback(async (accountData: Omit<Account, 'id' | 'createdAt' | 'updatedAt'>): Promise<boolean> => {
    try {
      const now = new Date().toISOString();
      const newAccount: Account = {
        ...accountData,
        id: generateId(),
        createdAt: now,
        updatedAt: now,
      };

      const updatedAccounts = [...accounts, newAccount];
      const success = saveAccounts(updatedAccounts);
      
      if (success) {
        setError(null);
      }
      
      return success;
    } catch (err) {
      setError('Failed to add account');
      console.error('Error adding account:', err);
      return false;
    }
  }, [accounts, saveAccounts]);

  // Update existing account
  const updateAccount = useCallback(async (id: string, updates: Partial<Account>): Promise<boolean> => {
    try {
      const updatedAccounts = accounts.map(account => 
        account.id === id 
          ? { ...account, ...updates, updatedAt: new Date().toISOString() }
          : account
      );

      const success = saveAccounts(updatedAccounts);
      
      if (success) {
        setError(null);
      }
      
      return success;
    } catch (err) {
      setError('Failed to update account');
      console.error('Error updating account:', err);
      return false;
    }
  }, [accounts, saveAccounts]);

  // Delete account
  const deleteAccount = useCallback(async (id: string): Promise<boolean> => {
    try {
      const updatedAccounts = accounts.filter(account => account.id !== id);
      const success = saveAccounts(updatedAccounts);
      
      if (success) {
        setError(null);
      }
      
      return success;
    } catch (err) {
      setError('Failed to delete account');
      console.error('Error deleting account:', err);
      return false;
    }
  }, [accounts, saveAccounts]);

  // Get account by ID
  const getAccountById = useCallback((id: string): Account | undefined => {
    return accounts.find(account => account.id === id);
  }, [accounts]);

  // Get accounts by type
  const getAccountsByType = useCallback((type: Account['type']): Account[] => {
    return accounts.filter(account => account.type === type);
  }, [accounts]);

  // Get active accounts
  const getActiveAccounts = useCallback((): Account[] => {
    return accounts.filter(account => account.isActive);
  }, [accounts]);

  // Update account balance
  const updateAccountBalance = useCallback(async (id: string, newBalance: number): Promise<boolean> => {
    return updateAccount(id, { balance: newBalance });
  }, [updateAccount]);

  // Get total balance across all active accounts
  const getTotalBalance = useCallback((): number => {
    return getActiveAccounts().reduce((total, account) => total + account.balance, 0);
  }, [getActiveAccounts]);

  // Get total balance by account type
  const getTotalBalanceByType = useCallback((type: Account['type']): number => {
    return getAccountsByType(type)
      .filter(account => account.isActive)
      .reduce((total, account) => total + account.balance, 0);
  }, [getAccountsByType]);

  // Refresh accounts from storage
  const refreshAccounts = useCallback(() => {
    loadAccounts();
  }, [loadAccounts]);

  // Get accounts by status
  const getAccountsByStatus = useCallback((isActive: boolean): Account[] => {
    return accounts.filter(account => account.isActive === isActive);
  }, [accounts]);

  // Toggle account status
  const toggleAccountStatus = useCallback(async (id: string): Promise<boolean> => {
    const account = getAccountById(id);
    if (!account) {
      setError('Account not found');
      return false;
    }

    return updateAccount(id, { isActive: !account.isActive });
  }, [getAccountById, updateAccount]);

  // Load accounts on mount
  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  return {
    accounts,
    loading,
    error,
    addAccount,
    updateAccount,
    deleteAccount,
    getAccountById,
    getAccountsByType,
    getActiveAccounts,
    updateAccountBalance,
    getTotalBalance,
    getTotalBalanceByType,
    refreshAccounts,
    getAccountsByStatus,
    toggleAccountStatus,
  };
}