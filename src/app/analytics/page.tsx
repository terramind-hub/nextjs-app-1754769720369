import type { Metadata } from 'next'
import ExpenseAnalytics from '@/components/ExpenseAnalytics'

export const metadata: Metadata = {
  title: 'Analytics - Personal Finance App',
  description: 'View detailed expense analytics, charts, and financial insights to understand your spending patterns and trends.',
}

export default function AnalyticsPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">
          Analyze your spending patterns and financial trends with detailed charts and insights.
        </p>
      </div>
      
      <ExpenseAnalytics />
    </div>
  )
}