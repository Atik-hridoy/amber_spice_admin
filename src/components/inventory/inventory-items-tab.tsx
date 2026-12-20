import {
  AlertCircle,
  AlertTriangle,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
} from 'lucide-react'
import type { InventoryItem } from '../../types/admin'
import type { InventoryCategory } from '../../types/inventory-category'

interface InventoryItemsTabProps {
  items: InventoryItem[]
  categories: InventoryCategory[]
  isLoading: boolean
  error: string | null
  searchQuery: string
  selectedCategory: string
  onSearchQueryChange: (value: string) => void
  onSelectedCategoryChange: (value: string) => void
  onRetryLoad: () => void
  onQuickRestock: (item: InventoryItem, amount: number) => void
  onOpenEdit: (item: InventoryItem) => void
  onOpenDelete: (item: InventoryItem) => void
  onOpenRestock: (item: InventoryItem) => void
  onOpenWastage: () => void
}

export function InventoryItemsTab({
  items,
  categories,
  isLoading,
  error,
  searchQuery,
  selectedCategory,
  onSearchQueryChange,
  onSelectedCategoryChange,
  onRetryLoad,
  onQuickRestock,
  onOpenEdit,
  onOpenDelete,
  onOpenRestock,
  onOpenWastage,
}: InventoryItemsTabProps) {
  const categoryOptions = [
    'all',
    ...Array.from(new Set([
      ...categories.filter((c) => c.is_active).map((c) => c.name),
      ...items.map((item) => item.category),
    ])),
  ]

  const filteredInventory = items.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.supplier && item.supplier.toLowerCase().includes(searchQuery.toLowerCase()))

    return matchesCategory && matchesSearch
  })

  const lowStockItems = items.filter((i) => i.status !== 'optimal')

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="font-bold underline hover:text-red-900 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stock Health Alerts Banner */}
      {lowStockItems.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold sm:text-sm">
                {lowStockItems.length} Ingredients Require Restocking
              </p>
              <p className="text-xs text-amber-700">
                {lowStockItems.slice(0, 3).map((i) => i.name).join(', ')}
                {lowStockItems.length > 3 ? ` and ${lowStockItems.length - 3} more` : ''} are nearing or below minimum thresholds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              lowStockItems.forEach((item) => onQuickRestock(item, 25))
            }}
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition cursor-pointer"
          >
            Reorder All Low Stock
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search ingredients, spices, suppliers..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] py-2 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectedCategoryChange(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold shrink-0 transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenWastage}
            className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-red-300 hover:text-red-600 transition cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Log Wastage</span>
          </button>
        </div>
      </div>

      {/* Mobile Inventory Cards */}
      <div className="md:hidden space-y-3">
        {isLoading && items.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-400">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[#B84A22]" />
            <span>Loading ingredients from kitchen stock...</span>
          </div>
        ) : filteredInventory.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-400">
            <Package className="h-6 w-6 mx-auto mb-2 opacity-40" />
            <p className="font-semibold text-stone-700">No ingredients found</p>
          </div>
        ) : (
          filteredInventory.map((item) => {
            const currentVal = Number(item.currentStock) || 0
            const minVal = Number(item.minimumStock) || 1
            const percent = Math.min(100, Math.round((currentVal / (minVal * 2)) * 100))
            const unitCost = Number(item.costPerUnit || 0)

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-stone-900">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                        {item.category}
                      </span>
                      <span className="text-[11px] font-mono text-stone-500">
                        €{unitCost.toFixed(2)}/{item.unit}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      item.status === 'optimal'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : item.status === 'low'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    <span className="h-1 w-1 rounded-full bg-current" />
                    {item.status}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-stone-900">
                      {item.currentStock} {item.unit}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Min: {item.minimumStock} {item.unit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.status === 'optimal'
                          ? 'bg-emerald-500'
                          : item.status === 'low'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-stone-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onQuickRestock(item, 20)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700"
                  >
                    <PackagePlus className="h-3.5 w-3.5 text-[#B84A22]" />
                    <span>+20 {item.unit}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenRestock(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600"
                      title="Custom Restock"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEdit(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDelete(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop Inventory Table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold tracking-wider text-stone-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Ingredient Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Stock Level</th>
                <th className="px-5 py-3.5">Safety Min</th>
                <th className="px-5 py-3.5">Unit Cost</th>
                <th className="px-5 py-3.5">Stock Value</th>
                <th className="px-5 py-3.5">Stock Status</th>
                <th className="px-5 py-3.5">Supplier</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading && items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-stone-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[#B84A22]" />
                    <span>Loading ingredients from kitchen stock...</span>
                  </td>
                </tr>
              ) : filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-stone-400">
                    <Package className="h-6 w-6 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-stone-700">No ingredients found</p>
                    <p className="text-[11px] mt-0.5">Click "Add Ingredient" to add items to your stock inventory.</p>
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => {
                  const currentVal = Number(item.currentStock) || 0
                  const minVal = Number(item.minimumStock) || 1
                  const percent = Math.min(100, Math.round((currentVal / (minVal * 2)) * 100))
                  const unitCost = Number(item.costPerUnit || 0)
                  const stockVal = (currentVal * unitCost).toFixed(2)

                  return (
                    <tr key={item.id} className="hover:bg-stone-50/70 transition">
                      <td className="px-5 py-4 font-semibold text-stone-900">
                        {item.name}
                        <span className="block text-[10px] font-normal text-stone-400">
                          {item.lastRestocked ? `Restocked ${new Date(item.lastRestocked).toLocaleDateString()}` : 'In Stock'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          {item.category}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900">
                            {item.currentStock} {item.unit}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-24 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.status === 'optimal'
                                ? 'bg-emerald-500'
                                : item.status === 'low'
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-5 py-4 text-stone-500 font-mono">
                        {item.minimumStock} {item.unit}
                      </td>

                      <td className="px-5 py-4 font-mono font-medium text-stone-700 whitespace-nowrap">
                        €{unitCost.toFixed(2)} / {item.unit}
                      </td>

                      <td className="px-5 py-4 font-mono font-bold text-[#8D070D] whitespace-nowrap">
                        €{stockVal}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            item.status === 'optimal'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.status === 'low'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          <span className="h-1 w-1 rounded-full bg-current" />
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-stone-600">
                        <div className="flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span className="truncate max-w-[160px]">{item.supplier || 'Standard Supplier'}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => onQuickRestock(item, 20)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 shadow-2xs hover:border-[#B84A22] hover:text-[#B84A22] active:scale-95 transition cursor-pointer"
                            title="Quick restock +20"
                          >
                            <PackagePlus className="h-3 w-3" />
                            <span>+20 {item.unit}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenRestock(item)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:border-amber-400 hover:text-amber-700 transition cursor-pointer"
                            title="Custom Restock Amount"
                          >
                            <Plus className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenEdit(item)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:border-[#B84A22] hover:text-[#B84A22] transition cursor-pointer"
                            title="Edit ingredient"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenDelete(item)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:border-red-300 hover:text-red-600 transition cursor-pointer"
                            title="Delete ingredient"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
