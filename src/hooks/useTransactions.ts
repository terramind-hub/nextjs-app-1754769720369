import { useState, useEffect, useCallback } from 'react';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';
import { generateId } from '@/lib/utils';

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string;
  accountId: string;
  createdAt: string;
  updatedAt: string;
}

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UseTransactionsReturn {
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateTransaction: (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  getTransactionsByAccount: (accountId: string) => Transaction[];
  getTransactionsByCategory: (category: string) => Transaction[];
  getTransactionsByDateRange: (startDate: string, endDate: string) => Transaction[];
  getTransactionsByType: (type: 'income' | 'expense') => Transaction[];
  refreshTransactions: () => void;
  getTotalByType: (type: 'income' | 'expense', accountId?: string) => number;
  getMonthlyTotal: (year: number, month: number, type?: 'income' | 'expense') => number;
}

export default function useTransactions(): UseTransactionsReturn {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load transactions from storage
  const loadTransactions = useCallback(() => {
    try {
      setLoading(true);
      setError(null);
      const storedTransactions = getFromStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS) || [];
      setTransactions(storedTransactions);
    } catch (err) {
      setError('Failed to load transactions');
      console.error('Error loading transactions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save transactions to storage
  const saveTransactions = useCallback((updatedTransactions: Transaction[]) => {
    try {
      saveToStorage(STORAGE_KEYS.TRANSACTIONS, updatedTransactions);
      setTransactions(updatedTransactions);
      return true;
    } catch (err) {
      setError('Failed to save transactions');
      console.error('Error saving transactions:', err);
      return false;
    }
  }, []);

  // Update account balance when transaction is added/updated/deleted
  const updateAccountBalance = useCallback((accountId: string, balanceChange: number) => {
    try {
      const accounts = getFromStorage<Account[]>(STORAGE_KEYS.ACCOUNTS) || [];
      const updatedAccounts = accounts.map(account => {
        if (account.id === accountId) {
          return {
            ...account,
            balance: account.balance + balanceChange,
            updatedAt: new Date().toISOString()
          };
        }
        return account;
      });
      saveToStorage(STORAGE_KEYS.ACCOUNTS, updatedAccounts);
    } catch (err) {
      console.error('Error updating account balance:', err);
    }
  }, []);

  // Add new transaction
  const addTransaction = useCallback(async (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<boolean> => {
    try {
      const now = new Date().toISOString();
      const newTransaction: Transaction = {
        ...transactionData,
        id: generateId(),
        createdAt: now,
        updatedAt: now
      };

      const updatedTransactions = [...transactions, newTransaction];
      const success = saveTransactions(updatedTransactions);

      if (success) {
        // Update account balance
        const balanceChange = transactionData.type === 'income' 
          ? transactionData.amount 
          : -transactionData.amount;
        updateAccountBalance(transactionData.accountId, balanceChange);
      }

      return success;
    } catch (err) {
      setError('Failed to add transaction');
      console.error('Error adding transaction:', err);
      return false;
    }
  }, [transactions, saveTransactions, updateAccountBalance]);

  // Update existing transaction
  const updateTransaction = useCallback(async (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>): Promise<boolean> => {
    try {
      const existingTransaction = transactions.find(t => t.id === id);
      if (!existingTransaction) {
        setError('Transaction not found');
        return false;
      }

      const updatedTransaction: Transaction = {
        ...existingTransaction,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      const updatedTransactions = transactions.map(t => 
        t.id === id ? updatedTransaction : t
      );

      const success = saveTransactions(updatedTransactions);

      if (success) {
        // Calculate balance change if amount or type changed
        if (updates.amount !== undefined || updates.type !== undefined) {
          const oldBalanceChange = existingTransaction.type === 'income' 
            ? existingTransaction.amount 
            : -existingTransaction.amount;
          const newBalanceChange = updatedTransaction.type === 'income' 
            ? updatedTransaction.amount 
            : -updatedTransaction.amount;
          const netChange = newBalanceChange - oldBalanceChange;
          
          updateAccountBalance(updatedTransaction.accountId, netChange);
        }
      }

      return success;
    } catch (err) {
      setError('Failed to update transaction');
      console.error('Error updating transaction:', err);
      return false;
    }
  }, [transactions, saveTransactions, updateAccountBalance]);

  // Delete transaction
  const deleteTransaction = useCallback(async (id: string): Promise<boolean> => {
    try {
      const transactionToDelete = transactions.find(t => t.id === id);
      if (!transactionToDelete) {
        setError('Transaction not found');
        return false;
      }

      const updatedTransactions = transactions.filter(t => t.id !== id);
      const success = saveTransactions(updatedTransactions);

      if (success) {
        // Reverse the balance change
        const balanceChange = transactionToDelete.type === 'income' 
          ? -transactionToDelete.amount 
          : transactionToDelete.amount;
        updateAccountBalance(transactionToDelete.accountId, balanceChange);
      }

      return success;
    } catch (err) {
      setError('Failed to delete transaction');
      console.error('Error deleting transaction:', err);
      return false;
    }
  }, [transactions, saveTransactions, updateAccountBalance]);

  // Get transactions by account
  const getTransactionsByAccount = useCallback((accountId: string): Transaction[] => {
    return transactions.filter(transaction => transaction.accountId === accountId);
  }, [transactions]);

  // Get transactions by category
  const getTransactionsByCategory = useCallback((category: string): Transaction[] => {
    return transactions.filter(transaction => transaction.category === category);
  }, [transactions]);

  // Get transactions by date range
  const getTransactionsByDateRange = useCallback((startDate: string, endDate: string): Transaction[] => {
    return transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      return transactionDate >= start && transactionDate <= end;
    });
  }, [transactions]);

  // Get transactions by type
  const getTransactionsByType = useCallback((type: 'income' | 'expense'): Transaction[] => {
    return transactions.filter(transaction => transaction.type === type);
  }, [transactions]);

  // Refresh transactions from storage
  const refreshTransactions = useCallback(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Get total amount by type
  const getTotalByType = useCallback((type: 'income' | 'expense', accountId?: string): number => {
    let filteredTransactions = transactions.filter(t => t.type === type);
    
    if (accountId) {
      filteredTransactions = filteredTransactions.filter(t => t.accountId === accountId);
    }

    return filteredTransactions.reduce((total, transaction) => total + transaction.amount, 0);
  }, [transactions]);

  // Get monthly total
  const getMonthlyTotal = useCallback((year: number, month: number, type?: 'income' | 'expense'): number => {
    const filteredTransactions = transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      const matchesDate = transactionDate.getFullYear() === year && transactionDate.getMonth() === month - 1;
      const matchesType = !type || transaction.type === type;
      return matchesDate && matchesType;
    });

    return filteredTransactions.reduce((total, transaction) => total + transaction.amount, 0);
  }, [transactions]);

  // Load transactions on mount
  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  return {
    transactions,
    loading,
    error,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getTransactionsByAccount,
    getTransactionsByCategory,
    getTransactionsByDateRange,
    getTransactionsByType,
    refreshTransactions,
    getTotalByType,
    getMonthlyTotal
  };
}