import { AlertTriangle, CheckCircle2, X } from 'lucide-react'

export interface InventoryListItem {
  id: string
  name: string
  currentStock: number
  unit: string
}

interface StockAlertModalProps {
  open: boolean
  success: string | null
  error: string
  sending: boolean
  selectedIngredient: string
  inventoryList: InventoryListItem[]
  stockRemainingPercent: number
  stockAlertNote: string
  onSelectedIngredientChange: (v: string) => void
  onStockRemainingPercentChange: (v: number) => void
  onStockAlertNoteChange: (v: string) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function StockAlertModal({
  open,
  success,
  error,
  sending,
  selectedIngredient,
  inventoryList,
  stockRemainingPercent,
  stockAlertNote,
  onSelectedIngredientChange,
  onStockRemainingPercentChange,
  onStockAlertNoteChange,
  onSubmit,
  onClose,
}: StockAlertModalProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-sm">
                Report Stock Running Low
              </h3>
              <p className="text-[11px] text-stone-500">
                Notify Operations Staff &amp; Manager before stock runs out
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs text-center space-y-1">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 mx-auto" />
            <p className="font-bold text-sm">Stock Alert Saved</p>
            <p className="text-[11px]">{success}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 text-xs">
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <div>
              <label className="font-bold text-stone-700 block mb-1">
                Select Ingredient Running Low:
              </label>
              <select
                value={selectedIngredient || inventoryList[0]?.name || ''}
                onChange={(e) => onSelectedIngredientChange(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white p-2.5 text-stone-900 font-medium focus:outline-none focus:border-amber-500"
              >
                {!inventoryList.length && <option value="">No saved ingredients</option>}
                {inventoryList.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name} ({item.currentStock} {item.unit} remaining)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">
                Current Stock Remaining Estimate:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { percent: 25, label: '~25% Low', color: 'border-amber-400 bg-amber-50 text-amber-800' },
                  { percent: 15, label: '~15% Very Low', color: 'border-orange-400 bg-orange-50 text-orange-800' },
                  { percent: 5, label: '~5% Critical', color: 'border-rose-400 bg-rose-50 text-rose-800' },
                ].map((opt) => (
                  <button
                    key={opt.percent}
                    type="button"
                    onClick={() => onStockRemainingPercentChange(opt.percent)}
                    className={`rounded-xl border p-2 text-center font-bold text-xs transition cursor-pointer ${
                      stockRemainingPercent === opt.percent
                        ? `${opt.color} ring-2 ring-amber-500`
                        : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">
                Chef Note / Restock Urgent Request (Optional):
              </label>
              <textarea
                rows={3}
                value={stockAlertNote}
                onChange={(e) => onStockAlertNoteChange(e.target.value)}
                placeholder="e.g. Running out fast during dinner prep. Need 5 kg before 8 PM."
                className="w-full rounded-xl border border-stone-200 p-2.5 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 active:scale-98 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{sending ? 'Saving?' : 'Save Stock Alert'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
