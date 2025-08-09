import type { Metadata } from 'next'
import Dashboard from '@/components/Dashboard'

export const metadata: Metadata = {
  title: 'Dashboard - Personal Finance App',
  description: 'Your personal finance dashboard with overview of income, expenses, and savings',
}

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Financial Dashboard</h1>
        <p className="text-muted-foreground">
          Get an overview of your financial health and recent activity
        </p>
      </div>
      
      <Dashboard />
    </div>
  )
}