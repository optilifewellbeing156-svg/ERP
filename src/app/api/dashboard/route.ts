import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { LOW_STOCK_THRESHOLD } from '@/lib/constants'

export async function GET() {
  const [revenueResult, totalOrders, lowStockProducts, dailyRevenue] = await Promise.all([
    prisma.order.aggregate({ _sum: { totalAmount: true } }),
    prisma.order.count(),
    prisma.product.findMany({
      where: { stockQuantity: { lt: LOW_STOCK_THRESHOLD } },
      orderBy: { stockQuantity: 'asc' },
    }),
    prisma.$queryRaw<{ date: string; revenue: number }[]>`
      SELECT
        DATE("createdAt")::text AS date,
        SUM("totalAmount")::float AS revenue
      FROM "Order"
      WHERE "createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `,
  ])

  return NextResponse.json({
    totalRevenue: Number(revenueResult._sum.totalAmount ?? 0),
    totalOrders,
    lowStockProducts,
    dailyRevenue,
  })
}
