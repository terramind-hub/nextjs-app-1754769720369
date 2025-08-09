'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, CreditCard, Building, Wallet, DollarSign, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';

interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'investment' | 'cash';
  balance: number;
  currency: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const ACCOUNT_TYPES = [
  { value: 'checking', label: 'Checking Account', icon: CreditCard },
  { value: 'savings', label: 'Savings Account', icon: Building },
  { value: 'credit', label: 'Credit Card', icon: CreditCard },
  { value: 'investment', label: 'Investment Account', icon: DollarSign },
  { value: 'cash', label: 'Cash', icon: Wallet },
];

const CURRENCIES = [
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'JPY', label: 'Japanese Yen (¥)' },
  { value: 'CAD', label: 'Canadian Dollar (C$)' },
  { value: 'AUD', label: 'Australian Dollar (A$)' },
];

export default function AccountManager() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [showBalances, setShowBalances] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    type: 'checking' as Account['type'],
    balance: '',
    currency: 'USD',
    description: '',
  });

  // Load accounts on component mount
  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = () => {
    const storedAccounts = getFromStorage<Account[]>(STORAGE_KEYS.ACCOUNTS) || [];
    setAccounts(storedAccounts);
  };

  const saveAccount = () => {
    if (!formData.name.trim()) return;

    const balance = parseFloat(formData.balance) || 0;
    const now = new Date().toISOString();

    if (editingAccount) {
      // Update existing account
      const updatedAccount: Account = {
        ...editingAccount,
        name: formData.name.trim(),
        type: formData.type,
        balance,
        currency: formData.currency,
        description: formData.description.trim(),
        updatedAt: now,
      };

      const updatedAccounts = accounts.map(account =>
        account.id === editingAccount.id ? updatedAccount : account
      );

      setAccounts(updatedAccounts);
      saveToStorage(STORAGE_KEYS.ACCOUNTS, updatedAccounts);
    } else {
      // Create new account
      const newAccount: Account = {
        id: generateId(),
        name: formData.name.trim(),
        type: formData.type,
        balance,
        currency: formData.currency,
        description: formData.description.trim(),
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };

      const updatedAccounts = [...accounts, newAccount];
      setAccounts(updatedAccounts);
      saveToStorage(STORAGE_KEYS.ACCOUNTS, updatedAccounts);
    }

    resetForm();
    setIsDialogOpen(false);
  };

  const deleteAccount = (accountId: string) => {
    if (confirm('Are you sure you want to delete this account? This action cannot be undone.')) {
      const updatedAccounts = accounts.filter(account => account.id !== accountId);
      setAccounts(updatedAccounts);
      saveToStorage(STORAGE_KEYS.ACCOUNTS, updatedAccounts);
    }
  };

  const editAccount = (account: Account) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      type: account.type,
      balance: account.balance.toString(),
      currency: account.currency,
      description: account.description || '',
    });
    setIsDialogOpen(true);
  };

  const toggleAccountStatus = (accountId: string) => {
    const updatedAccounts = accounts.map(account =>
      account.id === accountId
        ? { ...account, isActive: !account.isActive, updatedAt: new Date().toISOString() }
        : account
    );
    setAccounts(updatedAccounts);
    saveToStorage(STORAGE_KEYS.ACCOUNTS, updatedAccounts);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'checking',
      balance: '',
      currency: 'USD',
      description: '',
    });
    setEditingAccount(null);
  };

  const getAccountTypeIcon = (type: Account['type']) => {
    const accountType = ACCOUNT_TYPES.find(t => t.value === type);
    return accountType ? accountType.icon : CreditCard;
  };

  const getAccountTypeLabel = (type: Account['type']) => {
    const accountType = ACCOUNT_TYPES.find(t => t.value === type);
    return accountType ? accountType.label : type;
  };

  const getTotalBalance = () => {
    return accounts
      .filter(account => account.isActive)
      .reduce((total, account) => {
        // Convert all to USD for total calculation (simplified)
        return total + account.balance;
      }, 0);
  };

  const getAccountsByType = () => {
    const grouped = accounts.reduce((acc, account) => {
      if (!acc[account.type]) {
        acc[account.type] = [];
      }
      acc[account.type].push(account);
      return acc;
    }, {} as Record<Account['type'], Account[]>);

    return grouped;
  };

  const accountsByType = getAccountsByType();
  const totalBalance = getTotalBalance();
  const activeAccounts = accounts.filter(account => account.isActive);
  const inactiveAccounts = accounts.filter(account => !account.isActive);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Account Manager</h1>
          <p className="text-muted-foreground">
            Manage your financial accounts and track balances
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBalances(!showBalances)}
          >
            {showBalances ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showBalances ? 'Hide' : 'Show'} Balances
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="h-4 w-4 mr-2" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {editingAccount ? 'Edit Account' : 'Add New Account'}
                </DialogTitle>
                <DialogDescription>
                  {editingAccount
                    ? 'Update your account information.'
                    : 'Create a new account to track your finances.'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Account Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Main Checking"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="type">Account Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value: Account['type']) =>
                      setFormData({ ...formData, type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account type" />
                    </SelectTrigger>
                    <SelectContent>
                      {ACCOUNT_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <type.icon className="h-4 w-4" />
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="balance">Current Balance</Label>
                  <Input
                    id="balance"
                    type="number"
                    step="0.01"
                    value={formData.balance}
                    onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({ ...formData, currency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((currency) => (
                        <SelectItem key={currency.value} value={currency.value}>
                          {currency.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Additional notes about this account"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveAccount}>
                  {editingAccount ? 'Update Account' : 'Create Account'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {showBalances ? formatCurrency(totalBalance) : '••••••'}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {activeAccounts.length} active accounts
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Accounts</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeAccounts.length}</div>
            <p className="text-xs text-muted-foreground">
              {inactiveAccounts.length} inactive
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Account Types</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(accountsByType).length}</div>
            <p className="text-xs text-muted-foreground">
              Different account types
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Accounts List */}
      {accounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No accounts yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Get started by adding your first financial account
            </p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Active Accounts */}
          {activeAccounts.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Active Accounts</h2>
              <div className="grid gap-4">
                {activeAccounts.map((account) => {
                  const IconComponent = getAccountTypeIcon(account.type);
                  return (
                    <Card key={account.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              <IconComponent className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{account.name}</CardTitle>
                              <CardDescription>
                                {getAccountTypeLabel(account.type)}
                                {account.description && ` • ${account.description}`}
                              </CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{account.currency}</Badge>
                            <div className="text-right">
                              <div className="text-lg font-semibold">
                                {showBalances
                                  ? formatCurrency(account.balance, account.currency)
                                  : '••••••'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Updated {formatDate(account.updatedAt)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            Created {formatDate(account.createdAt)}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleAccountStatus(account.id)}
                            >
                              Deactivate
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => editAccount(account)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteAccount(account.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inactive Accounts */}
          {inactiveAccounts.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                Inactive Accounts
              </h2>
              <div className="grid gap-4">
                {inactiveAccounts.map((account) => {
                  const IconComponent = getAccountTypeIcon(account.type);
                  return (
                    <Card key={account.id} className="opacity-60">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-muted rounded-lg">
                              <IconComponent className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{account.name}</CardTitle>
                              <CardDescription>
                                {getAccountTypeLabel(account.type)} • Inactive
                                {account.description && ` • ${account.description}`}
                              </CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{account.currency}</Badge>
                            <div className="text-right">
                              <div className="text-lg font-semibold text-muted-foreground">
                                {showBalances
                                  ? formatCurrency(account.balance, account.currency)
                                  : '••••••'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            Deactivated {formatDate(account.updatedAt)}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleAccountStatus(account.id)}
                            >
                              Reactivate
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => editAccount(account)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteAccount(account.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}