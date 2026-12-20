import {
  AlertCircle,
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import type { InventoryItem } from '../../types/admin'
import type { InventoryCategory } from '../../types/inventory-category'

const COMMON_UNITS = ['kg', 'ltr', 'bags', 'packs', 'bottles', 'cans', 'boxes', 'grams', 'bunches']

export const DEFAULT_CATEGORY_FALLBACKS = [
  'Meat & Poultry',
  'Spices & Seasoning',
  'Dairy',
  'Produce',
  'Pantry',
]

export interface InventoryItemFormHandlers {
  formName: string
  formCategory: string
  formCurrentStock: string
  formMinimumStock: string
  formCostPerUnit: string
  formUnit: string
  formSupplier: string
  setFormName: (v: string) => void
  setFormCategory: (v: string) => void
  setFormCurrentStock: (v: string) => void
  setFormMinimumStock: (v: string) => void
  setFormCostPerUnit: (v: string) => void
  setFormUnit: (v: string) => void
  setFormSupplier: (v: string) => void
  formError: string | null
  isSubmitting: boolean
}

/* Shared form field grid used by both Add and Edit modals */
function ItemFormFields({
  categories,
  form,
  isEdit,
}: {
  categories: InventoryCategory[]
  form: InventoryItemFormHandlers
  isEdit: boolean
}) {
  return (
    <>
      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          Ingredient Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          required
          value={form.formName}
          onChange={(e) => form.setFormName(e.target.value)}
          placeholder={isEdit ? undefined : 'e.g. Basmati Rice, Chicken Breast, Saffron'}
          className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#B84A22] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Category</label>
          <select
            value={form.formCategory}
            onChange={(e) => form.setFormCategory(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          >
            {categories.length > 0 ? (
              categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))
            ) : (
              <>
                {DEFAULT_CATEGORY_FALLBACKS.map((fallback) => (
                  <option key={fallback} value={fallback}>
                    {fallback}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Measurement Unit</label>
          <select
            value={form.formUnit}
            onChange={(e) => form.setFormUnit(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          >
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Current Stock <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={form.formCurrentStock}
            onChange={(e) => form.setFormCurrentStock(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Safety Minimum Stock <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={form.formMinimumStock}
            onChange={(e) => form.setFormMinimumStock(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Cost per Unit (€) <span className="text-stone-400 font-normal">e.g. €/kg</span>
          </label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={form.formCostPerUnit}
            onChange={(e) => form.setFormCostPerUnit(e.target.value)}
            placeholder={isEdit ? undefined : '8.50'}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Supplier (Optional)
          </label>
          <input
            type="text"
            value={form.formSupplier}
            onChange={(e) => form.setFormSupplier(e.target.value)}
            placeholder={isEdit ? undefined : 'e.g. Dublin Wholesalers, Himalayan Mills'}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#B84A22] focus:bg-white focus:outline-none"
          />
        </div>
      </div>
    </>
  )
}

export function AddIngredientModal({
  open,
  categories,
  form,
  onSubmit,
  onClose,
}: {
  open: boolean
  categories: InventoryCategory[]
  form: InventoryItemFormHandlers
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#B84A22]" />
            <h3 className="text-sm font-bold text-stone-900">Add New Ingredient / Stock Item</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          {form.formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>{form.formError}</span>
            </div>
          )}

          <ItemFormFields categories={categories} form={form} isEdit={false} />

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.isSubmitting}
              className="flex items-center gap-1.5 rounded-xl bg-[#B84A22] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9B3D1B] transition disabled:opacity-50 cursor-pointer"
            >
              {form.isSubmitting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Add Ingredient</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function EditIngredientModal({
  editingItem,
  categories,
  form,
  onSubmit,
  onClose,
}: {
  editingItem: InventoryItem | null
  categories: InventoryCategory[]
  form: InventoryItemFormHandlers
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) {
  if (!editingItem) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-[#B84A22]" />
            <h3 className="text-sm font-bold text-stone-900">Edit Ingredient: {editingItem.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          {form.formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>{form.formError}</span>
            </div>
          )}

          <ItemFormFields categories={categories} form={form} isEdit />

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.isSubmitting}
              className="flex items-center gap-1.5 rounded-xl bg-[#B84A22] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9B3D1B] transition disabled:opacity-50 cursor-pointer"
            >
              {form.isSubmitting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Update Ingredient</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function DeleteIngredientModal({
  deletingItem,
  isSubmitting,
  onConfirm,
  onClose,
}: {
  deletingItem: InventoryItem | null
  isSubmitting: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  if (!deletingItem) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 text-red-600">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900">Delete Ingredient?</h3>
            <p className="text-xs text-stone-500">This action cannot be undone.</p>
          </div>
        </div>

        <p className="mt-4 text-xs text-stone-600 leading-relaxed">
          Are you sure you want to remove <strong className="text-stone-900">"{deletingItem.name}"</strong> from inventory?
          Current recorded stock of {deletingItem.currentStock} {deletingItem.unit} will be removed.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-red-700 transition disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export function CustomRestockModal({
  restockingItem,
  restockAmount,
  isSubmitting,
  onAmountChange,
  onSubmit,
  onClose,
}: {
  restockingItem: InventoryItem | null
  restockAmount: number
  isSubmitting: boolean
  onAmountChange: (v: number) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) {
  if (!restockingItem) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <PackagePlus className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-bold text-stone-900">Restock: {restockingItem.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-amber-50 p-3 border border-amber-200 text-xs text-amber-900">
            <p>
              Current stock: <strong>{restockingItem.currentStock} {restockingItem.unit}</strong>
            </p>
            <p>
              Safety minimum: <strong>{restockingItem.minimumStock} {restockingItem.unit}</strong>
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Amount to Add ({restockingItem.unit})
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={restockAmount}
              onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-stone-900 focus:border-[#B84A22] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {[5, 10, 25, 50].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onAmountChange(preset)}
                className="flex-1 rounded-lg border border-stone-200 bg-white py-1 text-[11px] font-semibold text-stone-600 hover:border-amber-400 hover:text-amber-800 cursor-pointer"
              >
                +{preset}
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || restockAmount <= 0}
              className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-amber-700 transition disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <PackagePlus className="h-3.5 w-3.5" />
                  <span>Confirm Restock</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

type WastageReason = 'Expired' | 'Damaged in transit' | 'Kitchen prep error' | 'Storage defect / Spoilage'

export function WastageLogModal({
  open,
  items,
  selectedIngredientId,
  wasteQuantity,
  wasteReason,
  wasteReporter,
  formError,
  onSelectIngredient,
  onQuantityChange,
  onReasonChange,
  onReporterChange,
  onSubmit,
  onClose,
}: {
  open: boolean
  items: InventoryItem[]
  selectedIngredientId: string
  wasteQuantity: number
  wasteReason: WastageReason
  wasteReporter: string
  formError: string | null
  onSelectIngredient: (v: string) => void
  onQuantityChange: (v: number) => void
  onReasonChange: (v: WastageReason) => void
  onReporterChange: (v: string) => void
  onSubmit: () => void
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-red-600" />
            <h3 className="text-sm font-bold text-stone-900">Record Kitchen Ingredient Wastage</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!selectedIngredientId) return
            void onSubmit()
          }}
          className="mt-4 space-y-4 text-xs"
        >
          <div>
            <label className="font-medium text-stone-700 block mb-1">Select Ingredient</label>
            <select
              value={selectedIngredientId}
              onChange={(e) => onSelectIngredient(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] p-2.5 text-stone-900 focus:outline-none"
            >
              {items.map((i) => (
                <option key={i.id} value={String(i.id)}>
                  {i.name} (Current: {i.currentStock} {i.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-stone-700 block mb-1">Wasted Quantity</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={wasteQuantity}
                onChange={(e) => onQuantityChange(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] p-2.5 text-stone-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700 block mb-1">Reason</label>
              <select
                value={wasteReason}
                onChange={(e) => onReasonChange(e.target.value as WastageReason)}
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] p-2.5 text-stone-900 focus:outline-none"
              >
                <option value="Kitchen prep error">Kitchen prep error</option>
                <option value="Expired">Expired</option>
                <option value="Damaged in transit">Damaged in transit</option>
                <option value="Storage defect / Spoilage">Storage defect / Spoilage</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-stone-700 block mb-1">Reported by</label>
            <input
              type="text"
              value={wasteReporter}
              onChange={(e) => onReporterChange(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#FAF9F5] p-2.5 text-stone-900 focus:outline-none"
            />
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-red-600 px-5 py-2 font-bold text-white shadow-xs hover:bg-red-700 cursor-pointer"
            >
              Record & Deduct
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
