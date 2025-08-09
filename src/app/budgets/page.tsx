import type { Metadata } from 'next'
import BudgetTracker from '@/components/BudgetTracker'

export const metadata: Metadata = {
  title: 'Budgets - Personal Finance App',
  description: 'Manage your budgets and track spending across different categories',
}

export default function BudgetsPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Budget Management</h1>
        <p className="text-muted-foreground">
          Create and manage budgets for different categories to track your spending
        </p>
      </div>
      <BudgetTracker />
    </div>
  )
}