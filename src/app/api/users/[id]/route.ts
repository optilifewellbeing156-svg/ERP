import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { username, role, commissionRate, isActive } = await request.json()
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(username && { username }),
        ...(role && { role: role === 'ADMIN' ? 'ADMIN' : 'USER' }),
        ...(commissionRate !== undefined && { commissionRate }),
        ...(isActive !== undefined && { isActive }),
      },
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
        commissionRate: true,
        createdAt: true,
      },
    })
    return NextResponse.json(user)
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err?.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (err?.code === 'P2002') return NextResponse.json({ error: 'Username already in use' }, { status: 409 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.user.delete({ where: { id: params.id } })
    return NextResponse.json({ success: true })
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err?.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
