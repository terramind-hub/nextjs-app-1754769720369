import type { Metadata } from 'next'
import AccountManager from '@/components/AccountManager'

export const metadata: Metadata = {
  title: 'Accounts - Personal Finance App',
  description: 'Manage your financial accounts, track balances, and organize your money across different account types.',
}

export default function AccountsPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Accounts</h1>
        <p className="text-muted-foreground">
          Manage your financial accounts and track balances across different account types.
        </p>
      </div>
      <AccountManager />
    </div>
  )
}