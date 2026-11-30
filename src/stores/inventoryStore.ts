import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { RetailProduct, StockTransfer } from '../types';
import apiClient from '../services/api';

// Convierte el formato de Prisma (inventory[]) al formato del frontend (stockByBranch)
function mapBackendProduct(dbProd: any): RetailProduct {
  const stockByBranch: Record<string, number> = {};

  if (Array.isArray(dbProd.inventory)) {
    dbProd.inventory.forEach((inv: any) => {
      stockByBranch[String(inv.branch_id)] = Number(inv.stock_quantity || 0);
    });
  }

  return {
    id: String(dbProd.id),
    sku: dbProd.sku,
    barcode: dbProd.barcode || '',
    name: dbProd.name,
    brand: dbProd.brand || '',
    category: dbProd.category || 'Abarrotes',
    unit: dbProd.unit || 'Und',
    price: Number(dbProd.price),
    cost: Number(dbProd.cost),
    image: dbProd.image_url || dbProd.image || '',
    minStock: Number(dbProd.min_stock ?? 10),
    stockByBranch,
    isFastSale: Boolean(dbProd.is_fast_sale ?? false),
    status: dbProd.status === false ? 'de_baja' : 'activo',
    deactivationReason: dbProd.deactivation_reason || undefined,
    deactivationDate: dbProd.updated_at ? String(dbProd.updated_at).replace('T', ' ').substring(0, 16) : undefined
  };
}

function mapBackendTransfer(dbTrf: any): StockTransfer {
  const rawDate = dbTrf.date || dbTrf.created_at;
  const formattedDate = rawDate
    ? new Date(rawDate).toLocaleString('es-PE', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  return {
    id: String(dbTrf.id),
    code: dbTrf.code,
    originBranchId: String(dbTrf.origin_branch_id),
    destBranchId: String(dbTrf.dest_branch_id),
    date: formattedDate,
    productId: String(dbTrf.product_id),
    productName: dbTrf.product?.name || `Producto #${dbTrf.product_id}`,
    quantity: Number(dbTrf.quantity),
    status: dbTrf.status || 'COMPLETADO',
    responsible: dbTrf.responsible?.name || 'Administrador',
    guideNumber: dbTrf.guide_number || ''
  };
}

export const useInventoryStore = defineStore('inventory', () => {
  const products = ref<RetailProduct[]>([]);
  const transfers = ref<StockTransfer[]>([]);
  const selectedCategory = ref<string>('all');
  const isLoading = ref<boolean>(false);

  const totalCatalogItems = computed(() => products.value.length);

  // --- GETTERS / HELPERS ---
  function getTotalStock(product: RetailProduct): number {
    return Object.values(product.stockByBranch).reduce((acc, val) => acc + Number(val || 0), 0);
  }

  function getStockInBranch(product: RetailProduct, branchId: string): number {
    return product.stockByBranch[String(branchId)] ?? 0;
  }

  function getStockStatus(product: RetailProduct, branchId?: string): 'optimo' | 'critico' | 'agotado' {
    const stock = branchId && branchId !== 'all'
      ? getStockInBranch(product, branchId)
      : getTotalStock(product);
    if (stock <= 0) return 'agotado';
    if (stock <= product.minStock) return 'critico';
    return 'optimo';
  }

  // --- LECTURA DESDE BACKEND ---
  async function fetchProducts(includeInactive = false): Promise<void> {
    isLoading.value = true;
    try {
      const response = await apiClient.get('productos', {
        params: { includeInactive }
      });
      const list = Array.isArray(response.data) ? response.data : response.data.products || [];
      products.value = list.map(mapBackendProduct);
    } catch (error: any) {
      console.error('Error al cargar productos:', error);
      throw new Error(error.response?.data?.error || 'No se pudo cargar el catálogo de productos.');
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchTransfers(): Promise<void> {
    isLoading.value = true;
    try {
      const response = await apiClient.get('inventario/traslados');
      const list = response.data.transfers || [];
      transfers.value = list.map(mapBackendTransfer);
    } catch (error: any) {
      console.error('Error al cargar traslados:', error);
      throw new Error(error.response?.data?.error || 'No se pudo cargar el historial de traslados.');
    } finally {
      isLoading.value = false;
    }
  }

  // --- ACTUALIZACIÓN LOCAL POST-VENTA (Usado por posStore.ts) ---
  function decrementStock(branchId: string, productId: string, quantity: number): void {
    const prod = products.value.find(p => p.id === String(productId));
    const bId = String(branchId);
    if (prod && prod.stockByBranch[bId] !== undefined) {
      prod.stockByBranch[bId] = Math.max(0, prod.stockByBranch[bId] - quantity);
    }
  }

  // --- CRUD PRODUCTOS ---
  async function addProduct(
    payload: Omit<RetailProduct, 'id'>,
    initialStock?: number,
    branchId?: string
  ): Promise<RetailProduct> {
    isLoading.value = true;
    try {
      const stockMap = payload.stockByBranch && Object.keys(payload.stockByBranch).length > 0
        ? payload.stockByBranch
        : undefined;

      const response = await apiClient.post('productos', {
        sku: payload.sku,
        barcode: payload.barcode || undefined,
        name: payload.name,
        brand: payload.brand || undefined,
        category: payload.category,
        unit: payload.unit || 'Und',
        price: Number(payload.price),
        cost: Number(payload.cost),
        min_stock: Number(payload.minStock ?? 0),
        image_url: payload.image || undefined,
        stock_by_branch: stockMap,
        initial_stock: initialStock,
        branch_id: branchId ? Number(branchId) : undefined
      });

      const created = mapBackendProduct(response.data.product);
      products.value.unshift(created);
      return created;
    } catch (error: any) {
      console.error('Error al crear producto:', error);
      throw new Error(error.response?.data?.error || 'Error al registrar el producto.');
    } finally {
      isLoading.value = false;
    }
  }

  async function updateProduct(id: string, updates: Partial<RetailProduct>): Promise<RetailProduct> {
    isLoading.value = true;
    try {
      const response = await apiClient.put(`productos/${id}`, {
        sku: updates.sku,
        barcode: updates.barcode,
        name: updates.name,
        brand: updates.brand,
        category: updates.category,
        unit: updates.unit,
        price: updates.price,
        cost: updates.cost,
        min_stock: updates.minStock,
        image_url: updates.image
      });

      const updated = mapBackendProduct(response.data.product);
      const index = products.value.findIndex(p => p.id === String(id));
      if (index !== -1) {
        products.value[index] = updated;
      }
      return updated;
    } catch (error: any) {
      console.error('Error al actualizar producto:', error);
      throw new Error(error.response?.data?.error || 'Error al actualizar el producto.');
    } finally {
      isLoading.value = false;
    }
  }

  async function toggleProductStatus(id: string, reason?: string): Promise<string> {
    const prod = products.value.find(p => p.id === String(id));
    if (!prod) throw new Error('Producto no encontrado.');

    const willBeActive = prod.status === 'de_baja';

    isLoading.value = true;
    try {
      const response = await apiClient.put(`productos/${id}`, {
        status: willBeActive,
        deactivation_reason: willBeActive ? undefined : (reason || 'Dado de baja por administración')
      });

      const updated = mapBackendProduct(response.data.product);
      const index = products.value.findIndex(p => p.id === String(id));
      if (index !== -1) {
        products.value[index] = updated;
      }
      return updated.status || 'activo';
    } catch (error: any) {
      console.error('Error al cambiar estado del producto:', error);
      throw new Error(error.response?.data?.error || 'Error al cambiar el estado del producto.');
    } finally {
      isLoading.value = false;
    }
  }

  // --- AJUSTES Y TRASLADOS ---
  async function adjustStockMulti(
    productId: string,
    branchIds: string[],
    mode: 'set' | 'add' | 'subtract',
    amount: number
  ): Promise<boolean> {
    isLoading.value = true;
    try {
      const response = await apiClient.post('inventario/ajuste', {
        product_id: Number(productId),
        branch_ids: branchIds.map(id => Number(id)),
        mode,
        amount: Number(amount)
      });

      // Actualizamos localmente con los valores confirmados por el servidor
      const prod = products.value.find(p => p.id === String(productId));
      if (prod && Array.isArray(response.data.stocks)) {
        response.data.stocks.forEach((st: any) => {
          prod.stockByBranch[String(st.branch_id)] = Number(st.stock_quantity);
        });
      }
      return true;
    } catch (error: any) {
      console.error('Error al ajustar stock:', error);
      throw new Error(error.response?.data?.error || 'Error al ajustar el stock.');
    } finally {
      isLoading.value = false;
    }
  }

  async function adjustStock(branchId: string, productId: string, newStock: number): Promise<boolean> {
    return adjustStockMulti(productId, [branchId], 'set', newStock);
  }

  async function transferStock(
    originBranchId: string,
    destBranchId: string,
    productId: string,
    quantity: number,
    guideNumber?: string
  ): Promise<boolean> {
    isLoading.value = true;
    try {
      const response = await apiClient.post('inventario/traslado', {
        origin_branch_id: Number(originBranchId),
        dest_branch_id: Number(destBranchId),
        product_id: Number(productId),
        quantity: Number(quantity),
        guide_number: guideNumber
      });

      // Actualizamos stock local y agregamos el traslado al historial
      const prod = products.value.find(p => p.id === String(productId));
      if (prod) {
        const orig = String(originBranchId);
        const dest = String(destBranchId);
        prod.stockByBranch[orig] = Math.max(0, (prod.stockByBranch[orig] || 0) - Number(quantity));
        prod.stockByBranch[dest] = (prod.stockByBranch[dest] || 0) + Number(quantity);
      }

      if (response.data.transfer) {
        const mapped = mapBackendTransfer({
          ...response.data.transfer,
          product: response.data.transfer.product || (prod ? { name: prod.name } : undefined)
        });
        transfers.value.unshift(mapped);
      }

      return true;
    } catch (error: any) {
      console.error('Error en traslado de stock:', error);
      throw new Error(error.response?.data?.error || error.response?.data?.details || 'Error al realizar el traslado.');
    } finally {
      isLoading.value = false;
    }
  }

  return {
    products,
    transfers,
    selectedCategory,
    isLoading,
    totalCatalogItems,
    getTotalStock,
    getStockInBranch,
    getStockStatus,
    fetchProducts,
    fetchTransfers,
    decrementStock,
    addProduct,
    updateProduct,
    toggleProductStatus,
    adjustStock,
    adjustStockMulti,
    transferStock
  };
});
