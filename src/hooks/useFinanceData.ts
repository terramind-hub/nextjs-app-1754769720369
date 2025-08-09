'use client';

import { useState, useEffect } from 'react';
import { getFromStorage, STORAGE_KEYS } from '@/lib/storage';
import { formatCurrency, calculatePercentage, getMonthRange } from '@/lib/utils';

// Types for financial data
interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string;
  accountId: string;
}

interface Budget {
  id: string;
  category: string;
  amount: number;
  spent: number;
  period: 'monthly' | 'yearly';
  createdAt: string;
}

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
}

interface FinancialOverview {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  totalSavings: number;
  savingsRate: number;
  totalBudgeted: number;
  totalSpent: number;
  budgetUtilization: number;
  accountsCount: number;
  transactionsCount: number;
  topExpenseCategory: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNetIncome: number;
}

interface FinanceDataState {
  overview: FinancialOverview;
  transactions: Transaction[];
  budgets: Budget[];
  accounts: Account[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

/**
 * Custom hook for managing financial data
 * Provides centralized access to financial overview, transactions, budgets, and accounts
 */
export default function useFinanceData() {
  const [state, setState] = useState<FinanceDataState>({
    overview: {
      totalIncome: 0,
      totalExpenses: 0,
      netIncome: 0,
      totalSavings: 0,
      savingsRate: 0,
      totalBudgeted: 0,
      totalSpent: 0,
      budgetUtilization: 0,
      accountsCount: 0,
      transactionsCount: 0,
      topExpenseCategory: '',
      monthlyIncome: 0,
      monthlyExpenses: 0,
      monthlyNetIncome: 0,
    },
    transactions: [],
    budgets: [],
    accounts: [],
    loading: true,
    error: null,
    lastUpdated: null,
  });

  // Load all financial data from storage
  const loadFinancialData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Load data from storage
      const transactions: Transaction[] = getFromStorage(STORAGE_KEYS.TRANSACTIONS) || [];
      const budgets: Budget[] = getFromStorage(STORAGE_KEYS.BUDGETS) || [];
      const accounts: Account[] = getFromStorage(STORAGE_KEYS.ACCOUNTS) || [];

      // Calculate financial overview
      const overview = calculateFinancialOverview(transactions, budgets, accounts);

      setState({
        overview,
        transactions,
        budgets,
        accounts,
        loading: false,
        error: null,
        lastUpdated: new Date(),
      });
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load financial data',
      }));
    }
  };

  // Calculate comprehensive financial overview
  const calculateFinancialOverview = (
    transactions: Transaction[],
    budgets: Budget[],
    accounts: Account[]
  ): FinancialOverview => {
    // Calculate totals from transactions
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const netIncome = totalIncome - totalExpenses;

    // Calculate savings (total account balances)
    const totalSavings = accounts
      .filter(a => a.isActive)
      .reduce((sum, a) => sum + a.balance, 0);

    const savingsRate = totalIncome > 0 ? calculatePercentage(netIncome, totalIncome) : 0;

    // Calculate budget metrics
    const totalBudgeted = budgets.reduce((sum, b) => sum + b.amount, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
    const budgetUtilization = totalBudgeted > 0 ? calculatePercentage(totalSpent, totalBudgeted) : 0;

    // Find top expense category
    const expenseCategories: { [key: string]: number } = {};
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        expenseCategories[t.category] = (expenseCategories[t.category] || 0) + t.amount;
      });

    const topExpenseCategory = Object.entries(expenseCategories)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || '';

    // Calculate monthly metrics (current month)
    const { start: monthStart, end: monthEnd } = getMonthRange(new Date());
    const monthlyTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= monthStart && transactionDate <= monthEnd;
    });

    const monthlyIncome = monthlyTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyNetIncome = monthlyIncome - monthlyExpenses;

    return {
      totalIncome,
      totalExpenses,
      netIncome,
      totalSavings,
      savingsRate,
      totalBudgeted,
      totalSpent,
      budgetUtilization,
      accountsCount: accounts.filter(a => a.isActive).length,
      transactionsCount: transactions.length,
      topExpenseCategory,
      monthlyIncome,
      monthlyExpenses,
      monthlyNetIncome,
    };
  };

  // Refresh data (useful after updates)
  const refreshData = () => {
    loadFinancialData();
  };

  // Get formatted overview values
  const getFormattedOverview = () => {
    const { overview } = state;
    return {
      totalIncome: formatCurrency(overview.totalIncome),
      totalExpenses: formatCurrency(overview.totalExpenses),
      netIncome: formatCurrency(overview.netIncome),
      totalSavings: formatCurrency(overview.totalSavings),
      savingsRate: `${overview.savingsRate.toFixed(1)}%`,
      totalBudgeted: formatCurrency(overview.totalBudgeted),
      totalSpent: formatCurrency(overview.totalSpent),
      budgetUtilization: `${overview.budgetUtilization.toFixed(1)}%`,
      monthlyIncome: formatCurrency(overview.monthlyIncome),
      monthlyExpenses: formatCurrency(overview.monthlyExpenses),
      monthlyNetIncome: formatCurrency(overview.monthlyNetIncome),
    };
  };

  // Get financial health indicators
  const getFinancialHealth = () => {
    const { overview } = state;
    
    const indicators = {
      savingsHealth: overview.savingsRate >= 20 ? 'excellent' : overview.savingsRate >= 10 ? 'good' : 'needs-improvement',
      budgetHealth: overview.budgetUtilization <= 80 ? 'good' : overview.budgetUtilization <= 100 ? 'warning' : 'over-budget',
      incomeHealth: overview.netIncome > 0 ? 'positive' : 'negative',
      overallScore: 0,
    };

    // Calculate overall financial health score (0-100)
    let score = 0;
    if (indicators.savingsHealth === 'excellent') score += 40;
    else if (indicators.savingsHealth === 'good') score += 25;
    else score += 10;

    if (indicators.budgetHealth === 'good') score += 30;
    else if (indicators.budgetHealth === 'warning') score += 15;
    else score += 0;

    if (indicators.incomeHealth === 'positive') score += 30;
    else score += 0;

    indicators.overallScore = score;

    return indicators;
  };

  // Load data on mount
  useEffect(() => {
    loadFinancialData();
  }, []);

  return {
    // State
    ...state,
    
    // Actions
    refreshData,
    
    // Computed values
    formattedOverview: getFormattedOverview(),
    financialHealth: getFinancialHealth(),
    
    // Utility functions
    calculateFinancialOverview,
  };
}