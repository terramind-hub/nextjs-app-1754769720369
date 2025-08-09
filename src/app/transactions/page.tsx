import type { Metadata } from 'next'
import TransactionManager from '@/components/TransactionManager'

export const metadata: Metadata = {
  title: 'Transactions | Personal Finance App',
  description: 'Manage your financial transactions - add, edit, and track income and expenses',
}

export default function TransactionsPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
        <p className="text-muted-foreground">
          Manage your income and expenses. Add, edit, and categorize your financial transactions.
        </p>
      </div>
      
      <TransactionManager />
    </div>
  )
}