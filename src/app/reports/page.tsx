import type { Metadata } from 'next'
import FinancialReports from '@/components/FinancialReports'

export const metadata: Metadata = {
  title: 'Financial Reports - Personal Finance App',
  description: 'View comprehensive financial reports and analysis for your personal finances',
}

export default function ReportsPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Financial Reports</h1>
        <p className="text-muted-foreground">
          Comprehensive financial analysis and reporting for better insights
        </p>
      </div>
      <FinancialReports />
    </div>
  )
}