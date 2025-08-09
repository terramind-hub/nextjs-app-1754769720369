/**
 * TypeScript type definitions for the personal finance application
 * Contains all interfaces, types, and enums used throughout the app
 */

// Enums for type safety and consistency
export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense'
}

export enum BudgetPeriod {
  MONTHLY = 'monthly',
  YEARLY = 'yearly'
}

export enum AccountType {
  CHECKING = 'checking',
  SAVINGS = 'savings',
  CREDIT_CARD = 'credit_card',
  INVESTMENT = 'investment',
  CASH = 'cash',
  OTHER = 'other'
}

export enum BudgetStatus {
  UNDER_BUDGET = 'under_budget',
  ON_TRACK = 'on_track',
  OVER_BUDGET = 'over_budget',
  EXCEEDED = 'exceeded'
}

// Core data interfaces
export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // ISO date string
  accountId: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  isActive: boolean;
  description?: string;
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  category: string;
  amount: number;
  spent: number;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  isActive: boolean;
  description?: string;
  alertThreshold?: number; // Percentage (0-100)
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color?: string;
  icon?: string;
  isDefault: boolean;
  parentId?: string; // For subcategories
  createdAt: string;
  updatedAt: string;
}

// Summary and analytics interfaces
export interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  totalSavings: number;
  savingsRate: number;
  totalBudgeted: number;
  totalSpent: number;
  budgetUtilization: number;
  accountsBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNetIncome: number;
}

export interface MonthlyData {
  month: string;
  year: number;
  income: number;
  expenses: number;
  netIncome: number;
  savingsRate: number;
  topCategory: string;
  transactionCount: number;
}

export interface CategorySummary {
  category: string;
  amount: number;
  percentage: number;
  transactionCount: number;
  color?: string;
}

export interface BudgetProgress {
  budgetId: string;
  category: string;
  budgeted: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: BudgetStatus;
  isOverBudget: boolean;
  daysRemaining: number;
}

export interface AccountSummary {
  accountId: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  transactionCount: number;
  lastTransactionDate?: string;
}

// Chart and visualization data interfaces
export interface ChartData {
  name: string;
  value: number;
  color?: string;
  percentage?: number;
}

export interface TrendData {
  date: string;
  income: number;
  expenses: number;
  netIncome: number;
  balance: number;
}

export interface PieChartData {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface BarChartData {
  category: string;
  amount: number;
  budget?: number;
  color?: string;
}

// Filter and search interfaces
export interface TransactionFilters {
  type?: TransactionType;
  category?: string;
  accountId?: string;
  dateFrom?: string;
  dateTo?: string;
  amountMin?: number;
  amountMax?: number;
  search?: string;
  tags?: string[];
}

export interface BudgetFilters {
  period?: BudgetPeriod;
  category?: string;
  status?: BudgetStatus;
  isActive?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export interface AccountFilters {
  type?: AccountType;
  isActive?: boolean;
  currency?: string;
  balanceMin?: number;
  balanceMax?: number;
}

// Report interfaces
export interface ReportData {
  period: string;
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  savingsRate: number;
  topCategories: CategorySummary[];
  budgetPerformance: BudgetProgress[];
  accountBalances: AccountSummary[];
  monthlyTrend: MonthlyData[];
  categoryBreakdown: CategorySummary[];
  weeklyTrend?: TrendData[];
}

export interface ExportData {
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[];
  categories: Category[];
  exportDate: string;
  version: string;
}

// Form interfaces
export interface TransactionFormData {
  type: TransactionType;
  amount: string;
  category: string;
  description: string;
  date: string;
  accountId: string;
  tags?: string[];
}

export interface AccountFormData {
  name: string;
  type: AccountType;
  balance: string;
  currency: string;
  description?: string;
  color?: string;
}

export interface BudgetFormData {
  category: string;
  amount: string;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  description?: string;
  alertThreshold?: string;
}

// Hook return types
export interface UseTransactionsReturn {
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  getTransactionsByAccount: (accountId: string) => Transaction[];
  getTransactionsByCategory: (category: string) => Transaction[];
  getTransactionsByDateRange: (start: string, end: string) => Transaction[];
  getTransactionsByType: (type: TransactionType) => Transaction[];
  refreshTransactions: () => void;
  getTotalByType: (type: TransactionType) => number;
  getMonthlyTotal: (month: number, year: number, type?: TransactionType) => number;
}

export interface UseBudgetsReturn {
  budgets: Budget[];
  loading: boolean;
  error: string | null;
  addBudget: (budget: Omit<Budget, 'id' | 'spent' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateBudget: (id: string, updates: Partial<Budget>) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<boolean>;
  getBudgetById: (id: string) => Budget | undefined;
  getBudgetsByCategory: (category: string) => Budget[];
  getActiveBudgets: () => Budget[];
  getBudgetProgress: (budgetId: string) => BudgetProgress | null;
  refreshBudgets: () => void;
  getTotalBudgeted: () => number;
  getTotalSpent: () => number;
  getBudgetCategories: () => string[];
  getBudgetsByPeriod: (period: BudgetPeriod) => Budget[];
  resetBudgetSpending: (budgetId: string) => Promise<boolean>;
}

export interface UseAccountsReturn {
  accounts: Account[];
  loading: boolean;
  error: string | null;
  addAccount: (account: Omit<Account, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<boolean>;
  deleteAccount: (id: string) => Promise<boolean>;
  getAccountById: (id: string) => Account | undefined;
  getAccountsByType: (type: AccountType) => Account[];
  getActiveAccounts: () => Account[];
  updateAccountBalance: (accountId: string, amount: number) => Promise<boolean>;
  getTotalBalance: () => number;
  getTotalBalanceByType: (type: AccountType) => number;
  refreshAccounts: () => void;
  getAccountsByStatus: (isActive: boolean) => Account[];
  toggleAccountStatus: (accountId: string) => Promise<boolean>;
}

export interface FinanceDataState {
  transactions: Transaction[];
  budgets: Budget[];
  accounts: Account[];
  overview: FinancialSummary;
  loading: boolean;
  error: string | null;
}

// Utility types
export type SortDirection = 'asc' | 'desc';
export type DateRange = 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';
export type ChartType = 'bar' | 'line' | 'pie' | 'area';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD' | 'CHF' | 'CNY';
export type Theme = 'light' | 'dark' | 'system';

// Constants as types
export type ExpenseCategory = 
  | 'Food & Dining'
  | 'Transportation'
  | 'Shopping'
  | 'Entertainment'
  | 'Bills & Utilities'
  | 'Healthcare'
  | 'Education'
  | 'Travel'
  | 'Insurance'
  | 'Taxes'
  | 'Other';

export type IncomeCategory = 
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Investment'
  | 'Rental'
  | 'Gift'
  | 'Bonus'
  | 'Other';

// Storage and data management
export interface StorageInfo {
  used: number;
  available: number;
  percentage: number;
  hasValidKeys: boolean;
}

export interface DataVersion {
  version: string;
  timestamp: string;
  description?: string;
}

// Error handling
export interface FinanceError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
}

// Notification and alert types
export interface BudgetAlert {
  budgetId: string;
  category: string;
  threshold: number;
  currentSpending: number;
  percentage: number;
  type: 'warning' | 'danger';
  message: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// API response types (for future backend integration)
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Settings and preferences
export interface UserPreferences {
  currency: Currency;
  dateFormat: string;
  theme: Theme;
  language: string;
  notifications: {
    budgetAlerts: boolean;
    monthlyReports: boolean;
    goalReminders: boolean;
  };
  privacy: {
    showBalances: boolean;
    requireAuth: boolean;
  };
}

// Backup and sync
export interface BackupData {
  version: string;
  timestamp: string;
  data: {
    transactions: Transaction[];
    accounts: Account[];
    budgets: Budget[];
    categories: Category[];
    preferences: UserPreferences;
  };
  checksum: string;
}