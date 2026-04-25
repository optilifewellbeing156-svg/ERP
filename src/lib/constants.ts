export const LOW_STOCK_THRESHOLD = 10
export const COOKIE_NAME = 'optilife_token'
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export const PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'products', label: 'Products' },
  { key: 'customers', label: 'Customers' },
  { key: 'orders', label: 'Orders' },
  { key: 'sales-report', label: 'Sales Report' },
] as const

export type PermissionKey = typeof PERMISSIONS[number]['key']
