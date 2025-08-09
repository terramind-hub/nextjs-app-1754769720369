'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { 
  FileText, 
  Download, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Target, 
  PieChart as PieChartIcon,
  BarChart3,
  Eye,
  Filter
} from 'lucide-react';
import { formatCurrency, formatDate, getMonthName, calculatePercentage } from '@/lib/utils';
import { getFromStorage, STORAGE_KEYS } from '@/lib/storage';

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

interface ReportData {
  period: string;
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  savingsRate: number;
  topCategories: Array<{ category: string; amount: number; percentage: number }>;
  budgetPerformance: Array<{ category: string; budgeted: number; spent: number; variance: number }>;
  accountBalances: Array<{ account: string; balance: number; change: number }>;
  monthlyTrend: Array<{ month: string; income: number; expenses: number; net: number }>;
}

export default function FinancialReports() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportType, setReportType] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    generateReport();
  }, [reportType, selectedYear, selectedMonth]);

  const generateReport = async () => {
    setIsLoading(true);
    try {
      const transactions: Transaction[] = getFromStorage(STORAGE_KEYS.TRANSACTIONS) || [];
      const budgets: Budget[] = getFromStorage(STORAGE_KEYS.BUDGETS) || [];
      const accounts: Account[] = getFromStorage(STORAGE_KEYS.ACCOUNTS) || [];

      let filteredTransactions = transactions;
      let periodLabel = '';

      if (reportType === 'monthly') {
        filteredTransactions = transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate.getFullYear() === selectedYear && 
                 transactionDate.getMonth() + 1 === selectedMonth;
        });
        periodLabel = `${getMonthName(selectedMonth - 1)} ${selectedYear}`;
      } else {
        filteredTransactions = transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate.getFullYear() === selectedYear;
        });
        periodLabel = `${selectedYear}`;
      }

      const totalIncome = filteredTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalExpenses = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const netIncome = totalIncome - totalExpenses;
      const savingsRate = totalIncome > 0 ? (netIncome / totalIncome) * 100 : 0;

      // Top expense categories
      const categoryTotals: { [key: string]: number } = {};
      filteredTransactions
        .filter(t => t.type === 'expense')
        .forEach(transaction => {
          categoryTotals[transaction.category] = (categoryTotals[transaction.category] || 0) + transaction.amount;
        });

      const topCategories = Object.entries(categoryTotals)
        .map(([category, amount]) => ({
          category,
          amount,
          percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      // Budget performance
      const budgetPerformance = budgets
        .filter(budget => budget.period === reportType)
        .map(budget => {
          const categoryExpenses = filteredTransactions
            .filter(t => t.type === 'expense' && t.category === budget.category)
            .reduce((sum, t) => sum + t.amount, 0);
          
          return {
            category: budget.category,
            budgeted: budget.amount,
            spent: categoryExpenses,
            variance: budget.amount - categoryExpenses
          };
        });

      // Account balances (current vs previous period)
      const accountBalances = accounts.map(account => {
        // Calculate balance change by looking at transactions in this period
        const accountTransactions = filteredTransactions.filter(t => t.accountId === account.id);
        const periodChange = accountTransactions.reduce((sum, t) => {
          return sum + (t.type === 'income' ? t.amount : -t.amount);
        }, 0);

        return {
          account: account.name,
          balance: account.balance,
          change: periodChange
        };
      });

      // Monthly trend (for yearly reports) or daily trend (for monthly reports)
      let monthlyTrend: Array<{ month: string; income: number; expenses: number; net: number }> = [];
      
      if (reportType === 'yearly') {
        for (let month = 1; month <= 12; month++) {
          const monthTransactions = transactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            return transactionDate.getFullYear() === selectedYear && 
                   transactionDate.getMonth() + 1 === month;
          });

          const monthIncome = monthTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

          const monthExpenses = monthTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

          monthlyTrend.push({
            month: getMonthName(month - 1),
            income: monthIncome,
            expenses: monthExpenses,
            net: monthIncome - monthExpenses
          });
        }
      } else {
        // For monthly reports, show weekly trends
        const weeksInMonth = Math.ceil(new Date(selectedYear, selectedMonth, 0).getDate() / 7);
        for (let week = 1; week <= weeksInMonth; week++) {
          const startDate = new Date(selectedYear, selectedMonth - 1, (week - 1) * 7 + 1);
          const endDate = new Date(selectedYear, selectedMonth - 1, week * 7);
          
          const weekTransactions = filteredTransactions.filter(transaction => {
            const transactionDate = new Date(transaction.date);
            return transactionDate >= startDate && transactionDate <= endDate;
          });

          const weekIncome = weekTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

          const weekExpenses = weekTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

          monthlyTrend.push({
            month: `Week ${week}`,
            income: weekIncome,
            expenses: weekExpenses,
            net: weekIncome - weekExpenses
          });
        }
      }

      setReportData({
        period: periodLabel,
        totalIncome,
        totalExpenses,
        netIncome,
        savingsRate,
        topCategories,
        budgetPerformance,
        accountBalances,
        monthlyTrend
      });
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportReport = () => {
    if (!reportData) return;

    const reportContent = {
      reportType,
      period: reportData.period,
      generatedAt: new Date().toISOString(),
      summary: {
        totalIncome: reportData.totalIncome,
        totalExpenses: reportData.totalExpenses,
        netIncome: reportData.netIncome,
        savingsRate: reportData.savingsRate
      },
      topCategories: reportData.topCategories,
      budgetPerformance: reportData.budgetPerformance,
      accountBalances: reportData.accountBalances,
      monthlyTrend: reportData.monthlyTrend
    };

    const blob = new Blob([JSON.stringify(reportContent, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-report-${reportData.period.replace(/\s+/g, '-').toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getAvailableYears = () => {
    const transactions: Transaction[] = getFromStorage(STORAGE_KEYS.TRANSACTIONS) || [];
    const years = new Set<number>();
    transactions.forEach(transaction => {
      years.add(new Date(transaction.date).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  };

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1', '#d084d0', '#ffb347'];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Generating report...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Financial Reports</h1>
          <p className="text-muted-foreground">
            Comprehensive financial analysis and insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={exportReport} variant="outline" disabled={!reportData}>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Report Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Report Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="space-y-2">
              <Label htmlFor="report-type">Report Type</Label>
              <Select value={reportType} onValueChange={(value: 'monthly' | 'yearly') => setReportType(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly Report</SelectItem>
                  <SelectItem value="yearly">Yearly Report</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {getAvailableYears().map(year => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {reportType === 'monthly' && (
              <div className="space-y-2">
                <Label htmlFor="month">Month</Label>
                <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        {getMonthName(i)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {reportData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(reportData.totalIncome)}
                </div>
                <p className="text-xs text-muted-foreground">
                  For {reportData.period}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {formatCurrency(reportData.totalExpenses)}
                </div>
                <p className="text-xs text-muted-foreground">
                  For {reportData.period}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Income</CardTitle>
                <DollarSign className={`h-4 w-4 ${reportData.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${reportData.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(reportData.netIncome)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Income - Expenses
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
                <Target className={`h-4 w-4 ${reportData.savingsRate >= 20 ? 'text-green-600' : reportData.savingsRate >= 10 ? 'text-yellow-600' : 'text-red-600'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${reportData.savingsRate >= 20 ? 'text-green-600' : reportData.savingsRate >= 10 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {reportData.savingsRate.toFixed(1)}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Of total income
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts and Analysis */}
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="budgets">Budget Performance</TabsTrigger>
              <TabsTrigger value="accounts">Account Analysis</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Income vs Expenses Trend</CardTitle>
                    <CardDescription>
                      {reportType === 'yearly' ? 'Monthly breakdown' : 'Weekly breakdown'} for {reportData.period}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={reportData.monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={(value) => formatCurrency(value)} />
                        <Tooltip formatter={(value) => formatCurrency(value as number)} />
                        <Line type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} />
                        <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} />
                        <Line type="monotone" dataKey="net" stroke="#3b82f6" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Expense Categories</CardTitle>
                    <CardDescription>
                      Largest spending categories for {reportData.period}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={reportData.topCategories}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ category, percentage }) => `${category} (${percentage.toFixed(1)}%)`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="amount"
                        >
                          {reportData.topCategories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(value as number)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="categories" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Category Breakdown</CardTitle>
                  <CardDescription>
                    Detailed spending analysis by category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.topCategories.map((category, index) => (
                      <div key={category.category} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{category.category}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{category.percentage.toFixed(1)}%</Badge>
                            <span className="font-medium">{formatCurrency(category.amount)}</span>
                          </div>
                        </div>
                        <Progress value={category.percentage} className="h-2" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="budgets" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Budget Performance</CardTitle>
                  <CardDescription>
                    How well you stayed within your budgets
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.budgetPerformance.length > 0 ? (
                      reportData.budgetPerformance.map((budget) => {
                        const percentage = budget.budgeted > 0 ? (budget.spent / budget.budgeted) * 100 : 0;
                        const isOverBudget = budget.spent > budget.budgeted;
                        
                        return (
                          <div key={budget.category} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{budget.category}</span>
                              <div className="flex items-center gap-2">
                                <Badge variant={isOverBudget ? "destructive" : "default"}>
                                  {percentage.toFixed(1)}%
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                  {formatCurrency(budget.spent)} / {formatCurrency(budget.budgeted)}
                                </span>
                              </div>
                            </div>
                            <Progress 
                              value={Math.min(percentage, 100)} 
                              className={`h-2 ${isOverBudget ? 'bg-red-100' : ''}`}
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>
                                Variance: {budget.variance >= 0 ? '+' : ''}{formatCurrency(budget.variance)}
                              </span>
                              <span className={isOverBudget ? 'text-red-600' : 'text-green-600'}>
                                {isOverBudget ? 'Over budget' : 'Within budget'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        No budget data available for this period
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="accounts" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Account Balances</CardTitle>
                  <CardDescription>
                    Current balances and changes during {reportData.period}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.accountBalances.map((account) => (
                      <div key={account.account} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{account.account}</h4>
                          <p className="text-sm text-muted-foreground">
                            Current Balance
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">
                            {formatCurrency(account.balance)}
                          </div>
                          <div className={`text-sm flex items-center gap-1 ${
                            account.change >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {account.change >= 0 ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {account.change >= 0 ? '+' : ''}{formatCurrency(account.change)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}