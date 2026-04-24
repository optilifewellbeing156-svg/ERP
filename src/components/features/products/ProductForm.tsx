'use client'
import { useState, FormEvent } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { Product } from '@/types'

interface ProductFormProps {
  initial?: Product
  onSuccess: () => void
}

export function ProductForm({ initial, onSuccess }: ProductFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [sku, setSku] = useState(initial?.sku ?? '')
  const [costPrice, setCostPrice] = useState(initial?.costPrice ?? '')
  const [sellingPrice, setSellingPrice] = useState(initial?.sellingPrice ?? '')
  const [stockQuantity, setStockQuantity] = useState(String(initial?.stockQuantity ?? ''))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const url = initial ? `/api/products/${initial.id}` : '/api/products'
      const method = initial ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          sku,
          costPrice: Number(costPrice),
          sellingPrice: Number(sellingPrice),
          stockQuantity: Number(stockQuantity),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Failed to save product')
      } else {
        onSuccess()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Product Name" value={name} onChange={e => setName(e.target.value)} required />
      <Input label="SKU" value={sku} onChange={e => setSku(e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Cost Price (₹)" type="number" step="0.01" value={costPrice} onChange={e => setCostPrice(e.target.value)} required />
        <Input label="Selling Price (₹)" type="number" step="0.01" value={sellingPrice} onChange={e => setSellingPrice(e.target.value)} required />
      </div>
      <Input label="Stock Quantity" type="number" value={stockQuantity} onChange={e => setStockQuantity(e.target.value)} required />
      {error && <p className="text-sm text-red-500">{error}</p>}
      <Button type="submit" loading={loading} className="w-full">
        {initial ? 'Update Product' : 'Add Product'}
      </Button>
    </form>
  )
}
