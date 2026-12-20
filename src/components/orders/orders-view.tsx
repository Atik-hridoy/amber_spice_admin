import { useEffect, useState } from 'react'
import {
  LayoutGrid,
  Package,
  Plus,
  RefreshCw,
  Search,
  TableProperties,
} from 'lucide-react'
import type { AdminUser, Order, OrderStatus } from '../../types/admin'
import { getAdminAccessToken, getAdminRefreshToken } from '../../services/admin-session'
import { orderService } from '../../services/order-service'
import { OrderDetailsModal } from '../kitchen/order-details-modal'
import { CreateOrderForm } from './create-order-form'
import { OrdersCardsView } from './orders-cards-view'
import { OrdersTableView } from './orders-table-view'
import { TakeawaySettlementModal } from './takeaway-settlement-modal'

interface OrdersViewProps {
  orders: Order[]
  onUpdateOrderStatus: (id: string, status: OrderStatus) => Promise<boolean>
  onCompleteTakeaway?: (id: string, options?: { paymentMethod?: 'cash' | 'card' | 'apple-pay'; counterNotes?: string }) => Promise<boolean>
  onForwardToChef?: (order: Order) => void
  currentUser: AdminUser
  busy?: boolean
  onReload: () => void
}

export function OrdersView({ orders, onUpdateOrderStatus, onCompleteTakeaway, onForwardToChef, currentUser, busy, onReload }: OrdersViewProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [diningType, setDiningType] = useState('all')
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState<'details' | 'handover'>('details')
  const [drivers, setDrivers] = useState<{ id: number; name: string; phone: string; onDuty?: boolean; activeJobs?: number }[]>([])
  const [driversLoading, setDriversLoading] = useState(false)
  const [driversError, setDriversError] = useState('')
  const [driverRetry, setDriverRetry] = useState(0)
  const [actionError, setActionError] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [takeawaySettlementOrder, setTakeawaySettlementOrder] = useState<Order | null>(null)

  const canManage = currentUser.permissions.includes('orders:update_status')
  const canDeliver = currentUser.permissions.includes('deliveries:update_status')
  const canCancel = currentUser.permissions.includes('orders:cancel')

  useEffect(() => {
    if (!canManage) return
    const controller = new AbortController()
    setDriversLoading(true)
    let pending = false
    const loadDrivers = () => {
      if (pending || controller.signal.aborted) return
      pending = true
      orderService.deliveryStaff(controller.signal).then(data => {
        if (!controller.signal.aborted) { setDrivers(data); setDriversError('') }
      }).catch(err => {
        if (!controller.signal.aborted) setDriversError(err instanceof Error ? err.message : 'Unable to load delivery staff.')
      }).finally(() => {
        pending = false
        if (!controller.signal.aborted) setDriversLoading(false)
      })
    }
    loadDrivers()
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') loadDrivers() }, 15000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [canManage, driverRetry])

  async function action(run: () => Promise<unknown>) {
    if (actionBusy) return
    setActionBusy(true)
    setActionError('')
    try { await run(); onReload() }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Unable to save. Please retry.') }
    finally { setActionBusy(false) }
  }

  // Summary KPIs for executive & operations oversight
  const totalOrdersCount = orders.length
  const pendingCount = orders.filter(o => o.status === 'pending').length
  const inKitchenCount = orders.filter(o => ['preparing', 'ready'].includes(o.status)).length
  const inTransitCount = orders.filter(o => o.status === 'out-for-delivery').length
  const completedCount = orders.filter(o => o.status === 'delivered').length
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.totalAmount : 0), 0)

  // Filtered rows for display
  const rows = orders.filter(order => {
    const matchesStatus = status === 'all' || order.status === status
    const matchesDining = diningType === 'all' || order.diningType === diningType
    const matchesQuery = !query.trim() || `${order.orderNumber} ${order.customerName} ${order.tableNumber || ''} ${order.deliveryAddress || ''}`.toLowerCase().includes(query.toLowerCase())
    return matchesStatus && matchesDining && matchesQuery
  })

  if (currentUser.role === 'delivery_staff') {
    const customerSite = (import.meta.env.VITE_CUSTOMER_SITE_URL || 'http://localhost:5173').replace(/\/+$/, '')
    const access = getAdminAccessToken()
    const refresh = getAdminRefreshToken()
    let ssoHash = ''
    if (access && refresh) {
      try {
        const payload = JSON.stringify({ access, refresh, user: currentUser })
        ssoHash = `#rider-sso=${encodeURIComponent(btoa(unescape(encodeURIComponent(payload))))}`
      } catch {
        ssoHash = ''
      }
    }
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 space-y-4">
        <h1 className="text-2xl font-bold">Your rider workspace</h1>
        <p className="text-sm text-stone-600">
          Manage your shift, assigned pickups, doorstep handovers, delivery issues and cash receipts in the rider workspace. Your active session transfers automatically.
        </p>
        <a className="inline-block rounded-xl bg-[#B84A22] px-5 py-3 text-sm font-semibold text-white" href={`${customerSite}/rider${ssoHash}`}>
          Open rider workspace
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 1. Header & Operations Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917] tracking-tight">Orders & Operations</h1>
          <p className="text-xs text-stone-500 mt-0.5">Live restaurant orders, dining allocations, courier dispatch & payment tracking</p>
        </div>
        <div className="flex items-center gap-2">
          {currentUser.permissions.includes('orders:create') && (
            <button
              type="button"
              onClick={() => setCreating(value => !value)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B84A22] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#9E3E1C] transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{creating ? 'Close Form' : 'Create Order'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-stone-500" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Strip (Executive & Operations Insights) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Total Orders</span>
          <span className="text-xl font-bold text-[#1C1917] mt-1 block">{totalOrdersCount}</span>
          <span className="text-[10px] text-stone-400">All registered tickets</span>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider block">Needs Action</span>
          <span className="text-xl font-bold text-rose-800 mt-1 block">{pendingCount}</span>
          <span className="text-[10px] text-rose-600">Pending kitchen fire</span>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">In Kitchen</span>
          <span className="text-xl font-bold text-amber-800 mt-1 block">{inKitchenCount}</span>
          <span className="text-[10px] text-amber-600">Cooking & ready at pass</span>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">On the Road</span>
          <span className="text-xl font-bold text-indigo-800 mt-1 block">{inTransitCount}</span>
          <span className="text-[10px] text-indigo-600">Out with couriers</span>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">Completed</span>
          <span className="text-xl font-bold text-emerald-800 mt-1 block">{completedCount}</span>
          <span className="text-[10px] text-emerald-600">Served or delivered</span>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Total Value</span>
          <span className="text-xl font-bold text-[#F15A24] mt-1 block">€{totalRevenue.toFixed(2)}</span>
          <span className="text-[10px] text-stone-400">Excluding cancelled</span>
        </div>
      </div>

      {creating && <CreateOrderForm onSaved={() => { setCreating(false); onReload() }} />}

      {/* 3. Controls Bar: Dining Type Tabs, Search, Status Select, View Toggle */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
        {/* Top Filter Row: Dining Type Segment & View Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Dining Type Segment */}
          <div className="h-10 rounded-xl bg-[#F5F5F4]/90 border border-[#E7E5E4]/80 p-1 flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'all', label: 'All Orders', count: orders.length },
              { id: 'dine-in', label: 'Dine-In', count: orders.filter(o => o.diningType === 'dine-in').length },
              { id: 'delivery', label: 'Delivery', count: orders.filter(o => o.diningType === 'delivery').length },
              { id: 'takeaway', label: 'Takeaway', count: orders.filter(o => o.diningType === 'takeaway').length },
            ].map(type => {
              const active = diningType === type.id
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setDiningType(type.id)}
                  className={`h-8 rounded-lg px-3 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1917] font-semibold border border-[#E7E5E4] shadow-2xs'
                      : 'text-[#78716C] font-medium hover:text-[#1C1917]'
                  }`}
                >
                  <span>{type.label}</span>
                  <span className="rounded-full bg-stone-100 px-1.5 py-0.2 text-[10px] font-bold text-stone-600">{type.count}</span>
                </button>
              )
            })}
          </div>

          {/* View Mode Toggle */}
          <div className="h-10 rounded-xl bg-[#F5F5F4]/90 border border-[#E7E5E4]/80 p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`h-8 rounded-lg px-3 text-xs flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-[#1C1917] font-semibold border border-[#E7E5E4] shadow-2xs'
                  : 'text-[#78716C] font-medium hover:text-[#1C1917]'
              }`}
            >
              <TableProperties className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`h-8 rounded-lg px-3 text-xs flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-[#1C1917] font-semibold border border-[#E7E5E4] shadow-2xs'
                  : 'text-[#78716C] font-medium hover:text-[#1C1917]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
          </div>
        </div>

        {/* Bottom Filter Row: Search & Status Dropdown */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              aria-label="Search orders"
              placeholder="Search number, customer, table or address"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] py-2 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#B84A22] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Order status"
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 focus:border-[#B84A22] focus:outline-none"
          >
            {[
              { id: 'all', label: 'All Lifecycle Statuses' },
              { id: 'pending', label: 'Pending Kitchen Action' },
              { id: 'preparing', label: 'Cooking in Kitchen' },
              { id: 'ready', label: 'Ready for Dispatch / Serve' },
              { id: 'out-for-delivery', label: 'Out with Courier' },
              { id: 'delivered', label: 'Delivered / Completed' },
              { id: 'cancelled', label: 'Cancelled' },
            ].map(item => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Action / Error Alerts */}
      {actionError && <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{actionError} Retry the action below.</div>}
      {driversLoading && <p role="status" className="text-xs text-stone-500">Loading delivery staff roster…</p>}
      {driversError && (
        <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
          {driversError} <button type="button" className="underline font-semibold" onClick={() => setDriverRetry(value => value + 1)}>Retry delivery staff</button>
        </div>
      )}

      {/* Empty State */}
      {!rows.length && (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-stone-500 space-y-2">
          <Package className="h-8 w-8 text-stone-300 mx-auto" />
          <p className="font-semibold text-sm">No orders found.</p>
          <p className="text-xs text-stone-400">Try adjusting your dining type, status filter, or search query.</p>
        </div>
      )}

      {/* 4. Table View (High-Density Operations Table) */}
      {viewMode === 'table' && rows.length > 0 && (
        <OrdersTableView
          rows={rows}
          currentUser={currentUser}
          canManage={canManage}
          canDeliver={canDeliver}
          canCancel={canCancel}
          busy={busy}
          actionBusy={actionBusy}
          drivers={drivers}
          driversLoading={driversLoading}
          driversError={driversError}
          action={action}
          onUpdateOrderStatus={onUpdateOrderStatus}
          onForwardToChef={onForwardToChef}
          onReload={onReload}
          onOpenDetails={(id) => { setSelectedTab('details'); setSelectedId(id) }}
          onOpenHandover={(id) => { setSelectedTab('handover'); setSelectedId(id) }}
          onOpenTakeawaySettlement={(order) => setTakeawaySettlementOrder(order)}
        />
      )}

      {/* 5. Cards View (Visual Cards for Touch & Mobile) */}
      {viewMode === 'cards' && rows.length > 0 && (
        <OrdersCardsView
          rows={rows}
          currentUser={currentUser}
          canManage={canManage}
          canDeliver={canDeliver}
          canCancel={canCancel}
          busy={busy}
          actionBusy={actionBusy}
          drivers={drivers}
          driversLoading={driversLoading}
          driversError={driversError}
          action={action}
          onUpdateOrderStatus={onUpdateOrderStatus}
          onForwardToChef={onForwardToChef}
          onReload={onReload}
          onOpenDetails={(id) => { setSelectedTab('details'); setSelectedId(id) }}
          onOpenHandover={(id) => { setSelectedTab('handover'); setSelectedId(id) }}
          onOpenTakeawaySettlement={(order) => setTakeawaySettlementOrder(order)}
        />
      )}

      {/* 6. Order Details & Thermal Slip Modal */}
      <OrderDetailsModal
        order={orders.find(order => order.id === selectedId) || null}
        initialTab={selectedTab}
        onClose={() => setSelectedId(null)}
        onUpdateStatus={onUpdateOrderStatus}
      />

      {/* 7. Takeaway Counter Settlement & Handover Modal */}
      <TakeawaySettlementModal
        order={takeawaySettlementOrder}
        isOpen={Boolean(takeawaySettlementOrder)}
        onClose={() => setTakeawaySettlementOrder(null)}
        onConfirm={async (orderId, options) => {
          if (!onCompleteTakeaway) return
          const ok = await onCompleteTakeaway(orderId, options)
          if (ok) {
            setTakeawaySettlementOrder(null)
            onReload()
          }
        }}
        busy={busy || actionBusy}
      />
    </div>
  )
}
