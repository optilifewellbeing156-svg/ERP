import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { COOKIE_NAME } from '@/lib/constants'

export async function GET() {
  const orders = await prisma.order.findMany({
    include: { customer: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(orders)
}

export async function POST(request: NextRequest) {
  try {
    const { customerId, items, createdById: bodyCreatedById, invoiceDate, isPaid, paymentMethod } = await request.json()
    const token = request.cookies.get(COOKIE_NAME)?.value
    const payload = token ? await verifyToken(token) : null
    const createdById = bodyCreatedById || payload?.userId || null

    if (!customerId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'customerId and at least one item are required' }, { status: 400 })
    }

    const order = await prisma.$transaction(async tx => {
      let totalAmount = new Prisma.Decimal(0)
      const orderItemsData: Prisma.OrderItemUncheckedCreateWithoutOrderInput[] = []

      for (const item of items as { productId: string; quantity: number }[]) {
        const product = await tx.product.findUnique({ where: { id: item.productId } })
        if (!product) throw new Error(`Product ${item.productId} not found`)
        if (product.stockQuantity < item.quantity) {
          throw new Error(`Insufficient stock for "${product.name}"`)
        }
        totalAmount = totalAmount.add(new Prisma.Decimal(item.quantity).mul(product.sellingPrice))
        orderItemsData.push({ productId: item.productId, quantity: item.quantity, price: product.sellingPrice })
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        })
      }

      return tx.order.create({
        data: {
          id: crypto.randomUUID(),
          customerId,
          totalAmount,
          createdById,
          status: 'PROCESSING',
          createdAt: invoiceDate ? new Date(invoiceDate) : new Date(),
          isPaid: isPaid ?? false,
          paymentMethod: paymentMethod ?? null,
          items: { create: orderItemsData },
        },
        include: { customer: true, items: { include: { product: true } } },
      })
    })

    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Internal server error'
    const status = msg.includes('not found') || msg.includes('Insufficient') ? 400 : 500
    return NextResponse.json({ error: msg }, { status })
  }
}
