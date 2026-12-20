import {
  Bike,
  Clock,
  Flame,
  ShoppingBag,
  TableProperties,
} from 'lucide-react'
import type { AdminUser, Order, OrderStatus } from '../../types/admin'
import { orderService } from '../../services/order-service'
import { DeliveryActivityPanel } from './delivery-activity-panel'

export const statusBadgeStyles: Record<string, { label: string; bg: string; text: string; border: string }> = {
  pending: { label: 'Pending (Kitchen Fire)', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  preparing: { label: 'Cooking in Kitchen', bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  ready: { label: 'Ready at Pass', bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  'out-for-delivery': { label: 'Out for Delivery', bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  delivered: { label: 'Delivered / Completed', bg: 'bg-stone-100', text: 'text-stone-800', border: 'border-stone-300' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
}

interface OrdersTableViewProps {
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

export function OrdersTableView({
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
}: OrdersTableViewProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-[#FAFAF9] text-[11px] font-bold tracking-wider text-stone-500 uppercase">
            <tr>
              <th className="px-4 py-3">Order & Time</th>
              <th className="px-4 py-3">Customer & Type</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment & Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Courier Logistics</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map(order => {
              const badge = statusBadgeStyles[order.status] || { label: order.status, bg: 'bg-stone-100', text: 'text-stone-800', border: 'border-stone-200' }
              return (
                <tr key={order.id} className="hover:bg-stone-50/70 transition">
                  {/* Order & Time */}
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(order.id)}
                      className="font-mono text-xs font-bold text-[#1C1917] hover:text-[#B84A22] text-left transition cursor-pointer block"
                    >
                      {order.orderNumber}
                    </button>
                    <span className="text-[11px] text-stone-400 mt-0.5 block flex items-center gap-1">
                      <Clock className="h-3 w-3 inline" />
                      {order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                    {order.scheduledFor && (
                      <span className="text-[10px] text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200 inline-block mt-1">
                        Scheduled: {new Date(order.scheduledFor).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </td>

                  {/* Customer & Dining Type */}
                  <td className="px-4 py-3.5">
                    <span className="font-semibold text-stone-900 block">{order.customerName}</span>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      {order.diningType === 'delivery' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.2 text-[10px] font-bold text-amber-700 border border-amber-200">
                          <Bike className="h-3 w-3" /> Delivery
                        </span>
                      ) : order.diningType === 'dine-in' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.2 text-[10px] font-bold text-blue-700 border border-blue-200">
                          <TableProperties className="h-3 w-3" /> Table {order.tableNumber || 'Dine-In'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.2 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          <ShoppingBag className="h-3 w-3" /> Takeaway
                        </span>
                      )}

                      {order.diningType === 'takeaway' && (
                        <>
                          <span className="font-mono font-bold text-[10px] bg-stone-900 text-white px-1.5 py-0.2 rounded shadow-2xs">
                            #{order.pickupCode || 'TK'}
                          </span>
                          {order.customerArrivedAt && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-600 text-white px-1.5 py-0.2 text-[10px] font-bold animate-pulse shadow-2xs">
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              At Counter Now
                            </span>
                          )}
                          {order.pickupRack && (
                            <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                              Rack: {order.pickupRack}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    {order.deliveryAddress && (
                      <span className="text-[10px] text-stone-500 truncate max-w-[180px] block mt-0.5" title={order.deliveryAddress}>
                        {order.deliveryAddress}
                      </span>
                    )}
                  </td>

                  {/* Items */}
                  <td className="px-4 py-3.5 max-w-xs">
                    <span className="text-stone-700 line-clamp-2">
                      {order.items.map(i => `${i.quantity}× ${i.name}`).join(', ')}
                    </span>
                    <span className="text-[10px] text-stone-400 mt-0.5 block">
                      {order.items.reduce((sum, i) => sum + i.quantity, 0)} items total
                    </span>
                  </td>

                  {/* Payment & Total */}
                  <td className="px-4 py-3.5">
                    <span className="font-bold text-stone-900 text-sm block">€{order.totalAmount.toFixed(2)}</span>
                    {(order.couponCode || order.discountAmount > 0) && (
                      <div className="mt-1">
                        <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200" title={`Code: ${order.couponCode || 'PROMO'} (-€${order.discountAmount.toFixed(2)})`}>
                          🏷️ {order.couponCode || 'PROMO'} (−€{order.discountAmount.toFixed(2)})
                        </span>
                      </div>
                    )}
                    {order.diningType === 'takeaway' && order.paymentCollectedAt ? (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                          💵 Counter {order.paymentMethod === 'card' ? 'POS' : 'Cash'}
                        </span>
                        <span className="text-[10px] text-stone-500 block truncate max-w-[140px]" title={order.counterNotes ? `Staff: ${order.paymentCollectedByName || 'Staff'} · Note: ${order.counterNotes}` : `Staff: ${order.paymentCollectedByName || 'Staff'}`}>
                          by {order.paymentCollectedByName || 'Staff'}
                        </span>
                      </div>
                    ) : order.diningType === 'takeaway' && order.paymentStatus !== 'paid' ? (
                      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold uppercase bg-amber-50 text-amber-900 border border-amber-300">
                        ⚠️ Unpaid · Due
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                        order.paymentStatus === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {order.paymentStatus} &bull; {order.paymentMethod}
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      <span>{badge.label}</span>
                    </span>
                    {order.status === 'out-for-delivery' && (
                      <span className="text-[10px] text-stone-500 block mt-1">Ticket verified at doorstep</span>
                    )}
                  </td>

                  {/* Courier Logistics */}
                  <td className="px-4 py-3.5">
                    {order.diningType === 'delivery' ? (
                      <div className="space-y-1">
                        <span className="text-stone-800 font-medium block">
                          {order.assignedDriver?.name ? `Courier: ${order.assignedDriver.name}` : 'No courier assigned'}
                        </span>
                        {canManage && ['pending', 'preparing', 'ready'].includes(order.status) && (
                          <label className="block">
                            <select
                              aria-label={`Courier for ${order.orderNumber}`}
                              className="w-full rounded-lg border border-stone-200 bg-white p-1 text-[11px] focus:outline-none"
                              disabled={driversLoading || Boolean(driversError)}
                              value={order.assignedDriver?.id || ''}
                              onChange={e => { if (e.target.value) void action(() => orderService.assignDelivery(order.id, e.target.value)) }}
                            >
                              <option value="">{drivers.length ? 'Select courier...' : 'No delivery staff'}</option>
                              {drivers.map(driver => (
                                <option key={driver.id} value={driver.id}>
                                  {driver.name} &bull; {driver.onDuty ? 'On duty' : 'Off duty'}{driver.activeJobs !== undefined ? ` (${driver.activeJobs} active)` : ''}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-stone-400">N/A ({order.diningType})</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 text-right">
                    <fieldset disabled={busy || actionBusy} className="inline-flex items-center justify-end gap-1.5 disabled:opacity-50">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(order.id)}
                        className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-stone-400 transition cursor-pointer"
                      >
                        Details
                      </button>

                      {canManage && order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={async () => { if (await onUpdateOrderStatus(order.id, 'preparing')) onForwardToChef?.(order) }}
                          className="rounded-lg bg-[#B84A22] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#9E3E1C] active:scale-95 transition cursor-pointer flex items-center gap-1"
                        >
                          <Flame className="h-3 w-3 text-amber-300" />
                          <span>Forward to Kitchen</span>
                        </button>
                      )}

                      {canManage && order.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() => void onUpdateOrderStatus(order.id, 'ready')}
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
                        >
                          Mark Ready
                        </button>
                      )}

                      {(canManage || canDeliver) && order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (order.diningType === 'delivery') onOpenHandover(order.id)
                            else if (order.diningType === 'takeaway') onOpenTakeawaySettlement(order)
                            else void onUpdateOrderStatus(order.id, 'delivered')
                          }}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold text-white transition cursor-pointer ${
                            order.diningType === 'takeaway'
                              ? order.paymentStatus === 'paid'
                                ? 'bg-emerald-700 hover:bg-emerald-800'
                                : 'bg-amber-600 hover:bg-amber-700'
                              : 'bg-stone-900 hover:bg-stone-800'
                          }`}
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

                      {(canManage || canDeliver) && order.status === 'delivered' && order.paymentMethod === 'cash' && order.paymentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void action(() => orderService.collectCash(order.id))}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                        >
                          Confirm Cash Collected
                        </button>
                      )}

                      {canCancel && ['pending', 'preparing', 'ready'].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => void onUpdateOrderStatus(order.id, 'cancelled')}
                          className="text-red-700 underline text-xs px-1 hover:text-red-900 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </fieldset>

                    {order.diningType === 'delivery' && currentUser.permissions.includes('orders:view') && (
                      <div className="mt-2 text-left">
                        <DeliveryActivityPanel orderId={order.id} progress={order.deliveryProgress} canResolve={canManage} onReload={onReload} />
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
