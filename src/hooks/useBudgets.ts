import { useState, useEffect, useCallback } from 'react';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';
import { generateId } from '@/lib/utils';

interface Budget {
  id: string;
  name: string;
  category: string;
  amount: number;
  spent: number;
  period: 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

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

interface UseBudgetsReturn {
  budgets: Budget[];
  loading: boolean;
  error: string | null;
  addBudget: (budget: Omit<Budget, 'id' | 'spent' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateBudget: (id: string, updates: Partial<Budget>) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<boolean>;
  getBudgetById: (id: string) => Budget | undefined;
  getBudgetsByCategory: (category: string) => Budget[];
  getActiveBudgets: () => Budget[];
  getBudgetProgress: (id: string) => { percentage: number; remaining: number; isOverBudget: boolean };
  updateBudgetSpending: () => Promise<void>;
  refreshBudgets: () => Promise<void>;
  getTotalBudgeted: () => number;
  getTotalSpent: () => number;
  getBudgetCategories: () => string[];
  getBudgetsByPeriod: (period: 'monthly' | 'yearly') => Budget[];
  resetBudgetSpending: (id: string) => Promise<boolean>;
}

const BUDGET_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Healthcare',
  'Education',
  'Travel',
  'Personal Care',
  'Gifts & Donations',
  'Business',
  'Other'
];

export default function useBudgets(): UseBudgetsReturn {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load budgets from storage
  const loadBudgets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const storedBudgets = getFromStorage<Budget[]>(STORAGE_KEYS.BUDGETS) || [];
      setBudgets(storedBudgets);
    } catch (err) {
      setError('Failed to load budgets');
      console.error('Error loading budgets:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save budgets to storage
  const saveBudgets = useCallback(async (budgetsToSave: Budget[]) => {
    try {
      saveToStorage(STORAGE_KEYS.BUDGETS, budgetsToSave);
      setBudgets(budgetsToSave);
      return true;
    } catch (err) {
      setError('Failed to save budgets');
      console.error('Error saving budgets:', err);
      return false;
    }
  }, []);

  // Update budget spending based on transactions
  const updateBudgetSpending = useCallback(async () => {
    try {
      const transactions = getFromStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS) || [];
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      const updatedBudgets = budgets.map(budget => {
        // Calculate spending for this budget's category and period
        const categoryTransactions = transactions.filter(transaction => {
          if (transaction.type !== 'expense' || transaction.category !== budget.category) {
            return false;
          }

          const transactionDate = new Date(transaction.date);
          
          if (budget.period === 'monthly') {
            return transactionDate.getMonth() === currentMonth && 
                   transactionDate.getFullYear() === currentYear;
          } else {
            return transactionDate.getFullYear() === currentYear;
          }
        });

        const spent = categoryTransactions.reduce((total, transaction) => total + transaction.amount, 0);

        return {
          ...budget,
          spent,
          updatedAt: new Date().toISOString()
        };
      });

      await saveBudgets(updatedBudgets);
    } catch (err) {
      setError('Failed to update budget spending');
      console.error('Error updating budget spending:', err);
    }
  }, [budgets, saveBudgets]);

  // Add new budget
  const addBudget = useCallback(async (budgetData: Omit<Budget, 'id' | 'spent' | 'createdAt' | 'updatedAt'>) => {
    try {
      const now = new Date().toISOString();
      const newBudget: Budget = {
        ...budgetData,
        id: generateId(),
        spent: 0,
        createdAt: now,
        updatedAt: now
      };

      const updatedBudgets = [...budgets, newBudget];
      return await saveBudgets(updatedBudgets);
    } catch (err) {
      setError('Failed to add budget');
      console.error('Error adding budget:', err);
      return false;
    }
  }, [budgets, saveBudgets]);

  // Update existing budget
  const updateBudget = useCallback(async (id: string, updates: Partial<Budget>) => {
    try {
      const updatedBudgets = budgets.map(budget =>
        budget.id === id
          ? { ...budget, ...updates, updatedAt: new Date().toISOString() }
          : budget
      );

      return await saveBudgets(updatedBudgets);
    } catch (err) {
      setError('Failed to update budget');
      console.error('Error updating budget:', err);
      return false;
    }
  }, [budgets, saveBudgets]);

  // Delete budget
  const deleteBudget = useCallback(async (id: string) => {
    try {
      const updatedBudgets = budgets.filter(budget => budget.id !== id);
      return await saveBudgets(updatedBudgets);
    } catch (err) {
      setError('Failed to delete budget');
      console.error('Error deleting budget:', err);
      return false;
    }
  }, [budgets, saveBudgets]);

  // Get budget by ID
  const getBudgetById = useCallback((id: string) => {
    return budgets.find(budget => budget.id === id);
  }, [budgets]);

  // Get budgets by category
  const getBudgetsByCategory = useCallback((category: string) => {
    return budgets.filter(budget => budget.category === category);
  }, [budgets]);

  // Get active budgets
  const getActiveBudgets = useCallback(() => {
    return budgets.filter(budget => budget.isActive);
  }, [budgets]);

  // Get budget progress
  const getBudgetProgress = useCallback((id: string) => {
    const budget = getBudgetById(id);
    if (!budget) {
      return { percentage: 0, remaining: 0, isOverBudget: false };
    }

    const percentage = budget.amount > 0 ? (budget.spent / budget.amount) * 100 : 0;
    const remaining = budget.amount - budget.spent;
    const isOverBudget = budget.spent > budget.amount;

    return { percentage, remaining, isOverBudget };
  }, [getBudgetById]);

  // Refresh budgets
  const refreshBudgets = useCallback(async () => {
    await loadBudgets();
    await updateBudgetSpending();
  }, [loadBudgets, updateBudgetSpending]);

  // Get total budgeted amount
  const getTotalBudgeted = useCallback(() => {
    return getActiveBudgets().reduce((total, budget) => total + budget.amount, 0);
  }, [getActiveBudgets]);

  // Get total spent amount
  const getTotalSpent = useCallback(() => {
    return getActiveBudgets().reduce((total, budget) => total + budget.spent, 0);
  }, [getActiveBudgets]);

  // Get budget categories
  const getBudgetCategories = useCallback(() => {
    return BUDGET_CATEGORIES;
  }, []);

  // Get budgets by period
  const getBudgetsByPeriod = useCallback((period: 'monthly' | 'yearly') => {
    return budgets.filter(budget => budget.period === period);
  }, [budgets]);

  // Reset budget spending
  const resetBudgetSpending = useCallback(async (id: string) => {
    try {
      return await updateBudget(id, { spent: 0 });
    } catch (err) {
      setError('Failed to reset budget spending');
      console.error('Error resetting budget spending:', err);
      return false;
    }
  }, [updateBudget]);

  // Load budgets on mount
  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  // Update spending when budgets change
  useEffect(() => {
    if (budgets.length > 0) {
      updateBudgetSpending();
    }
  }, [budgets.length]); // Only run when budgets array length changes to avoid infinite loops

  return {
    budgets,
    loading,
    error,
    addBudget,
    updateBudget,
    deleteBudget,
    getBudgetById,
    getBudgetsByCategory,
    getActiveBudgets,
    getBudgetProgress,
    updateBudgetSpending,
    refreshBudgets,
    getTotalBudgeted,
    getTotalSpent,
    getBudgetCategories,
    getBudgetsByPeriod,
    resetBudgetSpending
  };
}