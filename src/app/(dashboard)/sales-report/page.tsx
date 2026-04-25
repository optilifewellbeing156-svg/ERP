'use client'
import { useState } from 'react'
import { DateRange } from 'react-day-picker'
import { format } from 'date-fns'
import { TrendingUp, ShoppingCart, BarChart3 } from 'lucide-react'
import { DateRangePicker } from '@/components/ui/DateRangePicker'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'

type ReportData = {
  totalRevenue: number
  totalOrders: number
  avgOrderValue: number
  orders: {
    id: string
    customer: string
    itemCount: number
    totalAmount: number
    createdAt: string
    status: string
  }[]
  topProducts: { name: string; unitsSold: number; revenue: number }[]
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
  DELIVERED: 'success',
  PROCESSING: 'warning',
  PROCESSED: 'default',
  CANCELLED: 'danger',
  REFUNDED: 'danger',
}

export default function SalesReportPage() {
  const [range, setRange] = useState<DateRange | undefined>(undefined)
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate() {
    if (!range?.from || !range?.to) { setError('Please select a date range'); return }
    setError('')
    setLoading(true)
    try {
      const from = format(range.from, 'yyyy-MM-dd')
      const to = format(range.to, 'yyyy-MM-dd')
      const res = await fetch(`/api/sales-report?from=${from}&to=${to}`)
      if (!res.ok) throw new Error()
      setData(await res.json())
    } catch {
      setError('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Sales Report</h1>

      {/* Date Range Selector */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center gap-3">
        <DateRangePicker range={range} onChange={setRange} />
        <Button onClick={handleGenerate} loading={loading}>Generate Report</Button>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>

      {loading && <div className="flex justify-center py-16"><Spinner size="lg" /></div>}

      {data && !loading && (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: TrendingUp, label: 'Total Revenue', value: `£${data.totalRevenue.toLocaleString('en-GB', { minimumFractionDigits: 2 })}`, color: 'bg-primary' },
              { icon: ShoppingCart, label: 'Total Orders', value: String(data.totalOrders), color: 'bg-accent' },
              { icon: BarChart3, label: 'Avg Order Value', value: `£${data.avgOrderValue.toLocaleString('en-GB', { minimumFractionDigits: 2 })}`, color: 'bg-sidebar' },
            ].map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
                <div className={`p-3 rounded-lg ${color}`}><Icon size={20} className="text-white" /></div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Orders ({data.totalOrders})</h2>
            </div>
            {data.orders.length === 0 ? (
              <p className="text-center py-10 text-sm text-gray-400">No orders in this period.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Invoice</th>
                    <th className="px-4 py-2 text-left font-medium">Customer</th>
                    <th className="px-4 py-2 text-center font-medium">Items</th>
                    <th className="px-4 py-2 text-left font-medium">Status</th>
                    <th className="px-4 py-2 text-right font-medium">Total</th>
                    <th className="px-4 py-2 text-left font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.orders.map(o => (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">#{o.id.slice(0, 8).toUpperCase()}</td>
                      <td className="px-4 py-3 font-medium">{o.customer}</td>
                      <td className="px-4 py-3 text-center">{o.itemCount}</td>
                      <td className="px-4 py-3"><Badge variant={STATUS_VARIANT[o.status] ?? 'default'}>{o.status}</Badge></td>
                      <td className="px-4 py-3 text-right font-medium">£{o.totalAmount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(o.createdAt).toLocaleDateString('en-GB')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Top Products */}
          {data.topProducts.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 border-b">
                <h2 className="text-sm font-semibold text-gray-700">Top Products</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Product</th>
                    <th className="px-4 py-2 text-center font-medium">Units Sold</th>
                    <th className="px-4 py-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.topProducts.map((p, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-center">{p.unitsSold}</td>
                      <td className="px-4 py-3 text-right">£{p.revenue.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
