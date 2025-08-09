'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Target, AlertTriangle, CheckCircle, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency, formatDate, calculatePercentage, generateId } from '@/lib/utils';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';

interface Budget {
  id: string;
  category: string;
  amount: number;
  spent: number;
  period: 'monthly' | 'yearly';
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
  'Home & Garden',
  'Gifts & Donations',
  'Business',
  'Other'
];

export default function BudgetTracker() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    period: 'monthly' as 'monthly' | 'yearly'
  });

  // Load data on component mount
  useEffect(() => {
    loadBudgets();
    loadTransactions();
  }, []);

  // Update spent amounts when transactions change
  useEffect(() => {
    updateBudgetSpending();
  }, [transactions]);

  const loadBudgets = () => {
    const storedBudgets = getFromStorage<Budget[]>(STORAGE_KEYS.BUDGETS) || [];
    setBudgets(storedBudgets);
  };

  const loadTransactions = () => {
    const storedTransactions = getFromStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS) || [];
    setTransactions(storedTransactions);
  };

  const updateBudgetSpending = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const updatedBudgets = budgets.map(budget => {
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

    setBudgets(updatedBudgets);
    saveToStorage(STORAGE_KEYS.BUDGETS, updatedBudgets);
  };

  const saveBudget = () => {
    if (!formData.category || !formData.amount) return;

    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) return;

    let updatedBudgets: Budget[];

    if (editingBudget) {
      // Update existing budget
      updatedBudgets = budgets.map(budget =>
        budget.id === editingBudget.id
          ? {
              ...budget,
              category: formData.category,
              amount,
              period: formData.period,
              updatedAt: new Date().toISOString()
            }
          : budget
      );
    } else {
      // Create new budget
      const newBudget: Budget = {
        id: generateId(),
        category: formData.category,
        amount,
        spent: 0,
        period: formData.period,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      updatedBudgets = [...budgets, newBudget];
    }

    setBudgets(updatedBudgets);
    saveToStorage(STORAGE_KEYS.BUDGETS, updatedBudgets);
    resetForm();
  };

  const deleteBudget = (budgetId: string) => {
    const updatedBudgets = budgets.filter(budget => budget.id !== budgetId);
    setBudgets(updatedBudgets);
    saveToStorage(STORAGE_KEYS.BUDGETS, updatedBudgets);
  };

  const editBudget = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category,
      amount: budget.amount.toString(),
      period: budget.period
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      category: '',
      amount: '',
      period: 'monthly'
    });
    setEditingBudget(null);
    setIsDialogOpen(false);
  };

  const getBudgetStatus = (budget: Budget) => {
    const percentage = calculatePercentage(budget.spent, budget.amount);
    
    if (percentage >= 100) return 'over';
    if (percentage >= 80) return 'warning';
    return 'good';
  };

  const getBudgetStatusColor = (status: string) => {
    switch (status) {
      case 'over': return 'destructive';
      case 'warning': return 'secondary';
      default: return 'default';
    }
  };

  const getBudgetStatusIcon = (status: string) => {
    switch (status) {
      case 'over': return <AlertTriangle className="h-4 w-4" />;
      case 'warning': return <TrendingUp className="h-4 w-4" />;
      default: return <CheckCircle className="h-4 w-4" />;
    }
  };

  const getTotalBudgetSummary = () => {
    const totalBudgeted = budgets.reduce((sum, budget) => sum + budget.amount, 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
    const remaining = totalBudgeted - totalSpent;
    const percentage = calculatePercentage(totalSpent, totalBudgeted);

    return { totalBudgeted, totalSpent, remaining, percentage };
  };

  const summary = getTotalBudgetSummary();
  const availableCategories = BUDGET_CATEGORIES.filter(category => 
    !budgets.some(budget => budget.category === category) || 
    (editingBudget && editingBudget.category === category)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Budget Tracker</h1>
          <p className="text-muted-foreground">
            Monitor your spending against your budget goals
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Budget
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingBudget ? 'Edit Budget' : 'Create New Budget'}
              </DialogTitle>
              <DialogDescription>
                Set a spending limit for a specific category.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="amount">Budget Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="period">Period</Label>
                <Select
                  value={formData.period}
                  onValueChange={(value: 'monthly' | 'yearly') => 
                    setFormData({ ...formData, period: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button onClick={saveBudget}>
                {editingBudget ? 'Update Budget' : 'Create Budget'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Budget Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Budgeted</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.totalBudgeted)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.totalSpent)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remaining</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.remaining)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Used</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.percentage.toFixed(1)}%</div>
            <Progress value={Math.min(summary.percentage, 100)} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Budget List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Budget Categories</h2>
        {budgets.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No budgets created yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Start by creating your first budget to track your spending goals.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Budget
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {budgets.map((budget) => {
              const status = getBudgetStatus(budget);
              const percentage = calculatePercentage(budget.spent, budget.amount);
              const remaining = budget.amount - budget.spent;

              return (
                <Card key={budget.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{budget.category}</CardTitle>
                      <Badge variant={getBudgetStatusColor(status)}>
                        {getBudgetStatusIcon(status)}
                        <span className="ml-1">
                          {status === 'over' ? 'Over Budget' : 
                           status === 'warning' ? 'Near Limit' : 'On Track'}
                        </span>
                      </Badge>
                    </div>
                    <CardDescription>
                      {budget.period === 'monthly' ? 'Monthly' : 'Yearly'} budget
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Spent: {formatCurrency(budget.spent)}</span>
                        <span>Budget: {formatCurrency(budget.amount)}</span>
                      </div>
                      <Progress 
                        value={Math.min(percentage, 100)} 
                        className={`h-2 ${status === 'over' ? 'bg-red-100' : ''}`}
                      />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{percentage.toFixed(1)}% used</span>
                        <span>
                          {remaining >= 0 ? 
                            `${formatCurrency(remaining)} left` : 
                            `${formatCurrency(Math.abs(remaining))} over`
                          }
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => editBudget(budget)}
                        className="flex-1"
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteBudget(budget.id)}
                        className="flex-1"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}