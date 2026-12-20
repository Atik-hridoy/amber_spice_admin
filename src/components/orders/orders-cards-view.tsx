import { Bike, ShoppingBag, TableProperties } from 'lucide-react'
import type { AdminUser, Order, OrderStatus } from '../../types/admin'
import { orderService } from '../../services/order-service'
import { DeliveryActivityPanel } from './delivery-activity-panel'
import { statusBadgeStyles } from './orders-table-view'

interface OrdersCardsViewProps {
  rows: Order[]
  currentUser: AdminUser
  canManage: boolean
  canDeliver: boolean
  canCancel: boolean
  busy?: boolean
  actionBusy: boolean
  drivers: { id: number; name: string; phone: string; onDuty?: boolean; activeJobs?: number }[]
  driversLoading: boolean
  driversError: string
  action: (run: () => Promise<unknown>) => void
  onUpdateOrderStatus: (id: string, status: OrderStatus) => Promise<boolean>
  onForwardToChef?: (order: Order) => void
  onReload: () => void
  onOpenDetails: (orderId: string) => void
  onOpenHandover: (orderId: string) => void
  onOpenTakeawaySettlement: (order: Order) => void
}

export function OrdersCardsView({
  rows,
  currentUser,
  canManage,
  canDeliver,
  canCancel,
  busy,
  actionBusy,
  drivers,
  driversLoading,
  driversError,
  action,
  onUpdateOrderStatus,
  onForwardToChef,
  onReload,
  onOpenDetails,
  onOpenHandover,
  onOpenTakeawaySettlement,
}: OrdersCardsViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {rows.map(order => {
        const badge = statusBadgeStyles[order.status] || { label: order.status, bg: 'bg-stone-100', text: 'text-stone-800', border: 'border-stone-200' }
        return (
          <article key={order.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-3.5">
            {/* Header Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-base text-[#1C1917]">{order.orderNumber}</h2>
                {order.diningType === 'delivery' ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                    <Bike className="h-3 w-3" /> Delivery
                  </span>
                ) : order.diningType === 'dine-in' ? (
                  <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                    <TableProperties className="h-3 w-3" /> Table {order.tableNumber || 'Dine-In'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                    <ShoppingBag className="h-3 w-3" /> Takeaway
                  </span>
                )}

                {order.diningType === 'takeaway' && (
                  <>
                    <span className="font-mono font-bold text-[10px] bg-stone-900 text-white px-2 py-0.5 rounded shadow-2xs">
                      #{order.pickupCode || 'TK'}
                    </span>
                    {order.customerArrivedAt && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold animate-pulse">
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        At Counter Now
                      </span>
                    )}
                    {order.pickupRack && (
                      <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Rack: {order.pickupRack}
                      </span>
                    )}
                  </>
                )}
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                <span>{badge.label}</span>
              </span>
            </div>

            {/* Customer, Time & Address */}
            <div className="text-xs space-y-1 text-stone-600">
              <p className="font-semibold text-stone-900">{order.customerName} {order.customerPhone ? `&bull; ${order.customerPhone}` : ''}</p>
              {order.deliveryAddress && <p className="text-stone-500">Address: {order.deliveryAddress}</p>}
              {order.scheduledFor && <p className="text-amber-800">Scheduled: {new Date(order.scheduledFor).toLocaleString()}</p>}
            </div>

            {/* Items */}
            <div className="rounded-xl bg-stone-50 p-2.5 text-xs text-stone-700">
              <p className="font-medium text-stone-900 mb-1">Items ({order.items.reduce((sum, i) => sum + i.quantity, 0)}):</p>
              <p>{order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}</p>
            </div>

            {/* Financials & Courier */}
            <div className="flex flex-wrap items-center justify-between text-xs pt-1 border-t border-stone-100 gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-[#1C1917]">€{order.totalAmount.toFixed(2)}</span>
                {(order.couponCode || order.discountAmount > 0) && (
                  <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200">
                    🏷️ {order.couponCode || 'PROMO'} (−€{order.discountAmount.toFixed(2)})
                  </span>
                )}
                {order.diningType === 'takeaway' && order.paymentCollectedAt ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200" title={order.counterNotes ? `Staff: ${order.paymentCollectedByName || 'Staff'} · Note: ${order.counterNotes}` : `Staff: ${order.paymentCollectedByName || 'Staff'}`}>
                    💵 Counter {order.paymentMethod === 'card' ? 'POS' : 'Cash'} · {order.paymentCollectedByName || 'Staff'}
                  </span>
                ) : order.diningType === 'takeaway' && order.paymentStatus !== 'paid' ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 border border-amber-300">
                    ⚠️ Due at Counter
                  </span>
                ) : (
                  <span className="text-stone-500">Payment: {order.paymentMethod} / {order.paymentStatus}</span>
                )}
              </div>
              {order.diningType === 'delivery' && (
                <span className="text-stone-600 font-medium">
                  Courier: {order.assignedDriver?.name || 'Not assigned'}
                </span>
              )}
            </div>

            {/* Activity Panel */}
            {order.diningType === 'delivery' && currentUser.permissions.includes('orders:view') && (
              <DeliveryActivityPanel orderId={order.id} progress={order.deliveryProgress} canResolve={canManage} onReload={onReload} />
            )}

            {/* Operations Action Fieldset */}
            <fieldset disabled={busy || actionBusy} className="flex flex-wrap items-center gap-2 text-xs pt-2 border-t border-stone-100 disabled:opacity-50">
              <button
                type="button"
                className="underline text-stone-600 hover:text-stone-900"
                onClick={() => onOpenDetails(order.id)}
              >
                Details
              </button>

              {canManage && order.diningType === 'delivery' && ['pending', 'preparing', 'ready'].includes(order.status) && (
                <label className="flex items-center gap-1.5 text-xs">
                  <span>Assign courier</span>
                  <select
                    aria-label={`Courier for ${order.orderNumber}`}
                    className="rounded-lg border border-stone-200 bg-white p-1 text-xs"
                    disabled={driversLoading || Boolean(driversError)}
                    value={order.assignedDriver?.id || ''}
                    onChange={e => { if (e.target.value) void action(() => orderService.assignDelivery(order.id, e.target.value)) }}
                  >
                    <option value="">{drivers.length ? 'Select delivery staff' : 'No active delivery staff'}</option>
                    {drivers.map(driver => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name} &bull; {driver.onDuty === undefined ? 'Duty unknown' : driver.onDuty ? 'On duty' : 'Off duty'}{driver.activeJobs !== undefined ? ` &bull; ${driver.activeJobs} active` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {canManage && order.status === 'pending' && (
                <button
                  type="button"
                  className="rounded-lg bg-[#B84A22] px-3 py-1.5 font-bold text-white hover:bg-[#9E3E1C] transition cursor-pointer"
                  onClick={async () => { if (await onUpdateOrderStatus(order.id, 'preparing')) onForwardToChef?.(order) }}
                >
                  Forward to Kitchen
                </button>
              )}

              {canManage && order.status === 'preparing' && (
                <button
                  type="button"
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
                  onClick={() => void onUpdateOrderStatus(order.id, 'ready')}
                >
                  Mark Ready
                </button>
              )}

              {(canManage || canDeliver) && order.status === 'ready' && (
                <button
                  type="button"
                  className={`rounded-lg px-3 py-1.5 font-semibold text-white transition cursor-pointer ${
                    order.diningType === 'takeaway'
                      ? order.paymentStatus === 'paid'
                        ? 'bg-emerald-700 hover:bg-emerald-800'
                        : 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-stone-900 hover:bg-stone-800'
                  }`}
                  onClick={() => {
                    if (order.diningType === 'delivery') onOpenHandover(order.id)
                    else if (order.diningType === 'takeaway') onOpenTakeawaySettlement(order)
                    else void onUpdateOrderStatus(order.id, 'delivered')
                  }}
                >
                  {order.diningType === 'delivery'
                    ? 'Kitchen handover & bag ticket'
                    : order.diningType === 'takeaway'
                    ? order.paymentStatus === 'paid'
                      ? `Handover (#${order.pickupCode || 'TK'})`
                      : `Settle & Handover (#${order.pickupCode || 'TK'})`
                    : 'Confirm Handover'}
                </button>
              )}

              {order.status === 'out-for-delivery' && (
                <p className="text-xs text-stone-500">Rider must verify the bag ticket at the doorstep to complete delivery.</p>
              )}

              {(canManage || canDeliver) && order.status === 'delivered' && order.paymentMethod === 'cash' && order.paymentStatus === 'pending' && (
                <button
                  type="button"
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                  onClick={() => void action(() => orderService.collectCash(order.id))}
                >
                  Confirm Cash Collected
                </button>
              )}

              {canCancel && ['pending', 'preparing', 'ready'].includes(order.status) && (
                <button
                  type="button"
                  className="text-red-700 underline hover:text-red-900 ml-auto cursor-pointer"
                  onClick={() => void onUpdateOrderStatus(order.id, 'cancelled')}
                >
                  Cancel Order
                </button>
              )}
            </fieldset>
          </article>
        )
      })}
    </div>
  )
}
