import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const s = StyleSheet.create({
  page: { padding: 48, fontFamily: 'Helvetica', fontSize: 10, color: '#333' },
  header: { marginBottom: 28 },
  brand: { fontSize: 22, color: '#2D7D6F', fontFamily: 'Helvetica-Bold' },
  meta: { fontSize: 9, color: '#666', marginTop: 2 },
  section: { marginBottom: 20 },
  label: { fontSize: 9, color: '#888', marginBottom: 2, textTransform: 'uppercase' },
  value: { fontSize: 10 },
  tableHead: { flexDirection: 'row', backgroundColor: '#1A4D44', padding: '6 8', marginTop: 8 },
  tableHeadCell: { color: '#fff', fontSize: 9, fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', borderBottomColor: '#eee', borderBottomWidth: 1, padding: '6 8' },
  cell: { fontSize: 9 },
  totalRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
  totalLabel: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginRight: 16, color: '#2D7D6F' },
  totalValue: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#2D7D6F' },
})

type Props = {
  order: {
    id: string
    createdAt: Date | string
    totalAmount: unknown
    customer: { name: string; email?: string | null; phone?: string | null; address?: string | null }
    items: Array<{ quantity: number; price: unknown; product: { name: string } }>
  }
}

export function InvoicePDF({ order }: Props) {
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.brand}>OptiLifeWellbeing</Text>
          <Text style={s.meta}>Invoice #{order.id.slice(0, 8).toUpperCase()}</Text>
          <Text style={s.meta}>Date: {new Date(order.createdAt).toLocaleDateString('en-IN')}</Text>
        </View>

        <View style={s.section}>
          <Text style={s.label}>Bill To</Text>
          <Text style={s.value}>{order.customer.name}</Text>
          {order.customer.email && <Text style={s.meta}>{order.customer.email}</Text>}
          {order.customer.phone && <Text style={s.meta}>{order.customer.phone}</Text>}
          {order.customer.address && <Text style={s.meta}>{order.customer.address}</Text>}
        </View>

        <View style={s.tableHead}>
          <Text style={[s.tableHeadCell, { flex: 4 }]}>Product</Text>
          <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'center' }]}>Qty</Text>
          <Text style={[s.tableHeadCell, { flex: 2, textAlign: 'right' }]}>Unit Price</Text>
          <Text style={[s.tableHeadCell, { flex: 2, textAlign: 'right' }]}>Amount</Text>
        </View>

        {order.items.map((item, i) => (
          <View key={i} style={s.row}>
            <Text style={[s.cell, { flex: 4 }]}>{item.product.name}</Text>
            <Text style={[s.cell, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
            <Text style={[s.cell, { flex: 2, textAlign: 'right' }]}>&#8377;{Number(item.price).toFixed(2)}</Text>
            <Text style={[s.cell, { flex: 2, textAlign: 'right' }]}>&#8377;{(Number(item.price) * item.quantity).toFixed(2)}</Text>
          </View>
        ))}

        <View style={s.totalRow}>
          <Text style={s.totalLabel}>Total</Text>
          <Text style={s.totalValue}>&#8377;{Number(order.totalAmount).toFixed(2)}</Text>
        </View>
      </Page>
    </Document>
  )
}
