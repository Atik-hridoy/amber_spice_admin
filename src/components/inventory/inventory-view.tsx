import { useEffect, useState } from 'react'
import { Boxes, ChefHat, History, Package, Plus, RefreshCw } from 'lucide-react'
import type { InventoryItem } from '../../types/admin'
import type { InventoryCategory } from '../../types/inventory-category'
import { inventoryCategoryService } from '../../services/inventory-category-service'
import { inventoryService, type InventoryItemPayload } from '../../services/inventory-service'
import { adminRequest } from '../../services/api-client'
import { AdminApiError } from '../../services/api-error'
import { InventoryCategoriesTab } from './inventory-categories-tab'
import { DishRecipesTab } from './dish-recipes-tab'
import { StockTransactionsTab } from './stock-transactions-tab'
import { InventoryItemsTab } from './inventory-items-tab'
import {
  AddIngredientModal,
  CustomRestockModal,
  DeleteIngredientModal,
  EditIngredientModal,
  WastageLogModal,
  type InventoryItemFormHandlers,
} from './inventory-item-modals'

interface InventoryViewProps {
  inventory?: InventoryItem[]
  onRestockItem?: (itemId: string, addAmount: number) => void
}

export function InventoryView({ inventory: initialInventory, onRestockItem }: InventoryViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'items' | 'recipes' | 'transactions' | 'categories'>('items')
  const [items, setItems] = useState<InventoryItem[]>(initialInventory || [])
  const [categories, setCategories] = useState<InventoryCategory[]>([])
  const [isLoadingItems, setIsLoadingItems] = useState(true)
  const [itemsError, setItemsError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // Item Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null)
  const [restockingItem, setRestockingItem] = useState<InventoryItem | null>(null)
  const [restockAmount, setRestockAmount] = useState<number>(20)

  // Wastage Modal
  const [isWastageModalOpen, setIsWastageModalOpen] = useState(false)
  const [selectedIngredientId, setSelectedIngredientId] = useState(items[0]?.id ? String(items[0].id) : '')
  const [wasteQuantity, setWasteQuantity] = useState(1.0)
  const [wasteReason, setWasteReason] = useState<'Expired' | 'Damaged in transit' | 'Kitchen prep error' | 'Storage defect / Spoilage'>('Kitchen prep error')
  const [wasteReporter, setWasteReporter] = useState('')

  // Form States for Add/Edit
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState('')
  const [formCurrentStock, setFormCurrentStock] = useState<string>('10')
  const [formMinimumStock, setFormMinimumStock] = useState<string>('5')
  const [formCostPerUnit, setFormCostPerUnit] = useState<string>('0.00')
  const [formUnit, setFormUnit] = useState<string>('kg')
  const [formSupplier, setFormSupplier] = useState<string>('')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load items and categories from real backend API
  const loadInventoryData = async () => {
    setIsLoadingItems(true)
    setItemsError(null)
    try {
      const [fetchedItems, fetchedCategories] = await Promise.all([
        inventoryService.list(),
        inventoryCategoryService.list(),
      ])
      setItems(fetchedItems)
      setCategories(fetchedCategories)
      if (fetchedItems.length > 0 && !selectedIngredientId) {
        setSelectedIngredientId(String(fetchedItems[0].id))
      }
    } catch (err) {
      const msg = err instanceof AdminApiError ? err.message : 'Failed to load inventory stock.'
      setItemsError(msg)
    } finally {
      setIsLoadingItems(false)
    }
  }

  useEffect(() => {
    loadInventoryData()
  }, [])

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormName('')
    setFormCategory(categories[0]?.name || 'Pantry')
    setFormCurrentStock('10')
    setFormMinimumStock('5')
    setFormCostPerUnit('0.00')
    setFormUnit('kg')
    setFormSupplier('')
    setFormError(null)
    setIsAddModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEditModal = (item: InventoryItem) => {
    setEditingItem(item)
    setFormName(item.name)
    setFormCategory(item.category)
    setFormCurrentStock(String(item.currentStock))
    setFormMinimumStock(String(item.minimumStock))
    setFormCostPerUnit(item.costPerUnit !== undefined ? String(item.costPerUnit) : '0.00')
    setFormUnit(item.unit || 'kg')
    setFormSupplier(item.supplier || '')
    setFormError(null)
  }

  // Submit Create Item
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = formName.trim()
    if (!trimmedName) {
      setFormError('Ingredient name is required.')
      return
    }

    const currentStockNum = parseFloat(formCurrentStock)
    const minimumStockNum = parseFloat(formMinimumStock)
    const costPerUnitNum = parseFloat(formCostPerUnit) || 0
    if (isNaN(currentStockNum) || currentStockNum < 0) {
      setFormError('Current stock must be a non-negative number.')
      return
    }
    if (isNaN(minimumStockNum) || minimumStockNum < 0) {
      setFormError('Minimum safety stock must be a non-negative number.')
      return
    }

    setIsSubmitting(true)
    setFormError(null)
    try {
      const payload: InventoryItemPayload = {
        name: trimmedName,
        category: formCategory || 'Pantry',
        currentStock: currentStockNum,
        minimumStock: minimumStockNum,
        costPerUnit: costPerUnitNum,
        unit: formUnit || 'kg',
        supplier: formSupplier.trim(),
      }
      const newItem = await inventoryService.create(payload)
      setItems((prev) => [newItem, ...prev])
      setIsAddModalOpen(false)
    } catch (err) {
      if (err instanceof AdminApiError) {
        setFormError(err.message)
      } else {
        setFormError('Failed to create ingredient. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Submit Update Item
  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem) return

    const trimmedName = formName.trim()
    if (!trimmedName) {
      setFormError('Ingredient name is required.')
      return
    }

    const currentStockNum = parseFloat(formCurrentStock)
    const minimumStockNum = parseFloat(formMinimumStock)
    const costPerUnitNum = parseFloat(formCostPerUnit) || 0
    if (isNaN(currentStockNum) || currentStockNum < 0) {
      setFormError('Current stock must be a non-negative number.')
      return
    }
    if (isNaN(minimumStockNum) || minimumStockNum < 0) {
      setFormError('Minimum safety stock must be a non-negative number.')
      return
    }

    setIsSubmitting(true)
    setFormError(null)
    try {
      const payload: Partial<InventoryItemPayload> = {
        name: trimmedName,
        category: formCategory || editingItem.category,
        currentStock: currentStockNum,
        minimumStock: minimumStockNum,
        costPerUnit: costPerUnitNum,
        unit: formUnit || editingItem.unit,
        supplier: formSupplier.trim(),
      }
      const updated = await inventoryService.update(editingItem.id, payload)
      setItems((prev) => prev.map((item) => (String(item.id) === String(updated.id) ? updated : item)))
      setEditingItem(null)
    } catch (err) {
      if (err instanceof AdminApiError) {
        setFormError(err.message)
      } else {
        setFormError('Failed to update ingredient.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Submit Delete Item
  const handleDeleteItem = async () => {
    if (!deletingItem) return
    setIsSubmitting(true)
    try {
      await inventoryService.delete(deletingItem.id)
      setItems((prev) => prev.filter((item) => String(item.id) !== String(deletingItem.id)))
      setDeletingItem(null)
    } catch (err) {
      const msg = err instanceof AdminApiError ? err.message : 'Failed to delete ingredient.'
      alert(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Wastage Modal Submit
  const handleWastageSubmit = async () => {
    if (!selectedIngredientId) return
    setIsSubmitting(true)
    setFormError(null)
    try {
      await adminRequest('inventory/wastage/', {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          item: Number(selectedIngredientId),
          quantity: wasteQuantity,
          reason: wasteReason,
        }),
      })
      await loadInventoryData()
      setIsWastageModalOpen(false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save wastage. Retry saving.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formHandlers: InventoryItemFormHandlers = {
    formName,
    setFormName,
    formCategory,
    setFormCategory,
    formCurrentStock,
    setFormCurrentStock,
    formMinimumStock,
    setFormMinimumStock,
    formCostPerUnit,
    setFormCostPerUnit,
    formUnit,
    setFormUnit,
    formSupplier,
    setFormSupplier,
    formError,
    isSubmitting,
  }

  // Quick Restock Item
  const handleQuickRestock = async (item: InventoryItem, amount: number) => {
    try {
      const updated = await inventoryService.restock(item.id, amount)
      setItems((prev) => prev.map((i) => (String(i.id) === String(updated.id) ? updated : i)))
      onRestockItem?.(String(item.id), amount)
    } catch (err) {
      const msg = err instanceof AdminApiError ? err.message : 'Could not restock ingredient.'
      alert(msg)
    }
  }

  // Custom Restock Modal Submit
  const handleCustomRestock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockingItem || restockAmount <= 0) return
    setIsSubmitting(true)
    try {
      const updated = await inventoryService.restock(restockingItem.id, restockAmount)
      setItems((prev) => prev.map((i) => (String(i.id) === String(updated.id) ? updated : i)))
      onRestockItem?.(String(restockingItem.id), restockAmount)
      setRestockingItem(null)
    } catch (err) {
      const msg = err instanceof AdminApiError ? err.message : 'Failed to restock ingredient.'
      alert(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-Tab Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('items')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeSubTab === 'items'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Stock & Ingredients</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                activeSubTab === 'items' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
              }`}
            >
              {items.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('recipes')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'recipes'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            <ChefHat className="h-4 w-4" />
            <span>Dish Recipes & BOM</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('transactions')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'transactions'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Stock Movements & COGS</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('categories')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'categories'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Boxes className="h-4 w-4" />
            <span>Categories</span>
            {categories.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  activeSubTab === 'categories' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                }`}
              >
                {categories.length}
              </span>
            )}
          </button>
        </div>

        {activeSubTab === 'items' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadInventoryData}
              title="Refresh inventory"
              disabled={isLoadingItems}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900 transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoadingItems ? 'animate-spin text-[#B84A22]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="flex items-center gap-1.5 rounded-xl bg-[#B84A22] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9B3D1B] transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Ingredient</span>
            </button>
          </div>
        )}
      </div>

      {/* SUB-TAB VIEWS */}
      {activeSubTab === 'categories' ? (
        <InventoryCategoriesTab onCategoriesUpdated={setCategories} />
      ) : activeSubTab === 'recipes' ? (
        <DishRecipesTab inventoryItems={items} onReloadInventory={loadInventoryData} />
      ) : activeSubTab === 'transactions' ? (
        <StockTransactionsTab inventoryItems={items} onReloadInventory={loadInventoryData} />
      ) : (
        <InventoryItemsTab
          items={items}
          categories={categories}
          isLoading={isLoadingItems}
          error={itemsError}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onSearchQueryChange={setSearchQuery}
          onSelectedCategoryChange={setSelectedCategory}
          onRetryLoad={loadInventoryData}
          onQuickRestock={handleQuickRestock}
          onOpenEdit={handleOpenEditModal}
          onOpenDelete={setDeletingItem}
          onOpenRestock={(item) => { setRestockingItem(item); setRestockAmount(10) }}
          onOpenWastage={() => { setFormError(null); setIsWastageModalOpen(true) }}
        />
      )}

      {/* INGREDIENT MODALS */}
      <AddIngredientModal
        open={isAddModalOpen}
        categories={categories}
        form={formHandlers}
        onSubmit={handleCreateItem}
        onClose={() => setIsAddModalOpen(false)}
      />
      <EditIngredientModal
        editingItem={editingItem}
        categories={categories}
        form={formHandlers}
        onSubmit={handleUpdateItem}
        onClose={() => setEditingItem(null)}
      />
      <DeleteIngredientModal
        deletingItem={deletingItem}
        isSubmitting={isSubmitting}
        onConfirm={handleDeleteItem}
        onClose={() => setDeletingItem(null)}
      />
      <CustomRestockModal
        restockingItem={restockingItem}
        restockAmount={restockAmount}
        isSubmitting={isSubmitting}
        onAmountChange={setRestockAmount}
        onSubmit={handleCustomRestock}
        onClose={() => setRestockingItem(null)}
      />
      <WastageLogModal
        open={isWastageModalOpen}
        items={items}
        selectedIngredientId={selectedIngredientId}
        wasteQuantity={wasteQuantity}
        wasteReason={wasteReason}
        wasteReporter={wasteReporter}
        formError={formError}
        onSelectIngredient={setSelectedIngredientId}
        onQuantityChange={setWasteQuantity}
        onReasonChange={setWasteReason}
        onReporterChange={setWasteReporter}
        onSubmit={handleWastageSubmit}
        onClose={() => setIsWastageModalOpen(false)}
      />
    </div>
  )
}
