import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      items: { include: { product: { select: { name: true } } } },
    },
  })
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(order)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.order.delete({ where: { id: params.id } })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    if (e?.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const { customerId, items, invoiceDate, createdById, status, isPaid, paymentMethod } = body

    // If only status is being updated (no items), handle simple status update
    if (status && !items && !customerId) {
      const validStatuses = ['PROCESSING', 'PROCESSED', 'DELIVERED', 'CANCELLED', 'REFUNDED']
      if (!validStatuses.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      const order = await prisma.order.update({
        where: { id: params.id },
        data: { status, ...(isPaid !== undefined && { isPaid }) },
        include: { customer: true, items: { include: { product: true } } },
      })
      return NextResponse.json(order)
    }

    // Full order update in transaction
    const updated = await prisma.$transaction(async tx => {
      // 1. Get existing order with items
      const existing = await tx.order.findUnique({
        where: { id: params.id },
        include: { items: true },
      })
      if (!existing) throw new Error('NOT_FOUND')

      // 2. Restore stock for all existing items
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        })
      }

      // 3. Validate new items and build order items data
      let totalAmount = 0
      const orderItemsData = []
      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } })
        if (!product) throw new Error(`Product ${item.productId} not found`)
        if (product.stockQuantity < item.quantity) throw new Error(`Insufficient stock for "${product.name}"`)
        totalAmount += Number(product.sellingPrice) * item.quantity
        orderItemsData.push({ productId: item.productId, quantity: item.quantity, price: product.sellingPrice })
      }

      // 4. Delete existing order items
      await tx.orderItem.deleteMany({ where: { orderId: params.id } })

      // 5. Deduct stock for new items
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        })
      }

      // 6. Update the order
      return tx.order.update({
        where: { id: params.id },
        data: {
          customerId: customerId ?? existing.customerId,
          totalAmount,
          createdById: createdById !== undefined ? createdById : existing.createdById,
          createdAt: invoiceDate ? new Date(invoiceDate) : existing.createdAt,
          status: status ?? existing.status,
          isPaid: isPaid !== undefined ? isPaid : existing.isPaid,
          paymentMethod: paymentMethod !== undefined ? paymentMethod : existing.paymentMethod,
          items: { create: orderItemsData },
        },
        include: {
          customer: true,
          items: { include: { product: { select: { name: true } } } },
        },
      })
    })

    return NextResponse.json(updated)
  } catch (e: any) {
    if (e?.message === 'NOT_FOUND' || e?.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (e?.message?.startsWith('Insufficient stock') || e?.message?.includes('not found')) {
      return NextResponse.json({ error: e.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
