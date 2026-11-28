import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  ShiftTurnReport,
  CartItem,
  POSSaleRecord,
  RetailProduct,
  ShiftTurn,
  PaymentMethod,
  InvoiceType
} from '../types';
import { useInventoryStore } from './inventoryStore';
import { useAuthStore } from './authStore';
import apiClient from '../services/api';

export const usePosStore = defineStore('pos', () => {
  const inventoryStore = useInventoryStore();
  const authStore = useAuthStore();

  const activeShift = ref<ShiftTurnReport | null>(null);
  const shiftHistory = ref<ShiftTurnReport[]>([]);

  const cart = ref<CartItem[]>([]);
  const fastDiscountPercent = ref<number>(0);
  const salesHistory = ref<POSSaleRecord[]>([]);
  const lastSale = ref<POSSaleRecord | null>(null);
  const isLoading = ref<boolean>(false);

  const isShiftOpen = computed(() => {
    return activeShift.value !== null && activeShift.value.status === 'open';
  });

  const cartItemsCount = computed(() => {
    return cart.value.reduce((acc, item) => acc + item.quantity, 0);
  });

  const cartRawTotal = computed(() => {
    return cart.value.reduce((acc, item) => acc + item.subtotal, 0);
  });

  const cartDiscountAmount = computed(() => {
    return Number(((cartRawTotal.value * fastDiscountPercent.value) / 100).toFixed(2));
  });

  const cartTotal = computed(() => {
    return Math.max(0, Number((cartRawTotal.value - cartDiscountAmount.value).toFixed(2)));
  });

  const cartSubtotal = computed(() => {
    return Number((cartTotal.value / 1.18).toFixed(2));
  });

  const cartIgv = computed(() => {
    return Number((cartTotal.value - cartSubtotal.value).toFixed(2));
  });

  // 0. RECUPERAR TURNO ACTIVO AL RECARGAR (Evita perder la caja con F5)
  async function cargarTurnoActivo() {
    isLoading.value = true;
    try {
      // Ajusta la ruta si tu backend usa otro nombre (ej. 'caja/estado' o 'caja/activa')
      const response = await apiClient.get('caja/actual');
      const dbShift = response.data.shift;

      if (!dbShift) {
        activeShift.value = null;
        return null;
      }

      activeShift.value = {
        id: String(dbShift.id),
        cashierId: String(dbShift.cashier_id || authStore.currentUser?.id || ''),
        cashierName: dbShift.cashier_name || authStore.currentUser?.name || 'Cajero',
        branchId: String(dbShift.branch_id || authStore.userBranchId || ''),
        branchName: dbShift.branch_name || authStore.userBranchName || 'Sede',
        turn: dbShift.turn,
        openingTime: dbShift.opening_time,
        initialCash: Number(dbShift.initial_cash),
        cashSales: Number(dbShift.cash_sales || 0),
        cardSales: Number(dbShift.card_sales || 0),
        yapePlinSales: Number(dbShift.yape_plin_sales || 0),
        totalSales: Number(dbShift.total_sales || 0),
        transactionsCount: Number(dbShift.transactions_count || 0),
        expectedCash: Number(dbShift.expected_cash),
        status: 'open',
        notes: dbShift.notes || '',
        movements: dbShift.movements || []
      };

      return activeShift.value;
    } catch (error: any) {
      if (error.response?.status === 404) {
        activeShift.value = null;
        return null;
      }
      console.error('Error al verificar turno activo:', error);
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  // 1. APERTURA DE CAJA
  async function abrirCaja(payload: {
    initialCash: number;
    turn: ShiftTurn;
    notes?: string;
  }) {
    isLoading.value = true;
    try {
      const response = await apiClient.post('caja/apertura', {
        initial_amount: payload.initialCash,
        turn: payload.turn,
        notes: payload.notes || ''
      });

      const dbShift = response.data.shift;

      const newShift: ShiftTurnReport = {
        id: String(dbShift.id),
        cashierId: String(authStore.currentUser?.id || ''),
        cashierName: authStore.currentUser?.name || 'Cajero',
        branchId: String(authStore.userBranchId || ''),
        branchName: authStore.userBranchName || 'Sede',
        turn: dbShift.turn,
        openingTime: dbShift.opening_time || new Date().toISOString(),
        initialCash: Number(dbShift.initial_cash),
        cashSales: Number(dbShift.cash_sales || 0),
        cardSales: Number(dbShift.card_sales || 0),
        yapePlinSales: Number(dbShift.yape_plin_sales || 0),
        totalSales: Number(dbShift.total_sales || 0),
        transactionsCount: 0,
        expectedCash: Number(dbShift.expected_cash),
        status: 'open',
        notes: payload.notes || '',
        movements: []
      };

      activeShift.value = newShift;
      return newShift;
    } catch (error: any) {
      console.error('Error al abrir caja:', error);
      throw new Error(error.response?.data?.error || 'Error interno al aperturar la caja');
    } finally {
      isLoading.value = false;
    }
  }

  // 2. CIERRE DE CAJA
  async function cerrarCaja(payload: {
    actualCashCount: number;
    notes?: string;
  }): Promise<ShiftTurnReport | null> {
    if (!activeShift.value) return null;

    isLoading.value = true;
    try {
      const response = await apiClient.post('caja/cierre', {
        actual_cash_count: payload.actualCashCount,
        notes: payload.notes
      });

      const { resumen } = response.data;
      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      activeShift.value.closingTime = formattedDate;
      activeShift.value.actualCashCount = Number(resumen.efectivo_declarado);
      activeShift.value.expectedCash = Number(resumen.efectivo_esperado);
      activeShift.value.difference = Number(resumen.diferencia);
      activeShift.value.status = 'closed';
      activeShift.value.notes = payload.notes || activeShift.value.notes;

      const closedReport = { ...activeShift.value };
      shiftHistory.value.unshift(closedReport);

      clearCart();
      activeShift.value = null;

      return closedReport;
    } catch (error: any) {
      console.error('Error al cerrar caja:', error);
      throw new Error(error.response?.data?.error || 'Error al cerrar la caja en el servidor');
    } finally {
      isLoading.value = false;
    }
  }

  // 3. LÓGICA DE CARRITO CON VALIDACIÓN DE STOCK
  function addToCart(product: RetailProduct, quantity: number = 1) {
    if (!isShiftOpen.value || !activeShift.value) {
      throw new Error('La caja se encuentra cerrada. Debe aperturar el turno para cobrar.');
    }

    const availableStock = inventoryStore.getStockInBranch(product, activeShift.value.branchId);
    const existingIndex = cart.value.findIndex(item => item.product.id === product.id);
    const newQty = (existingIndex !== -1 ? cart.value[existingIndex].quantity : 0) + quantity;

    if (newQty > availableStock) {
      throw new Error(`Stock insuficiente para ${product.name} (disponible: ${availableStock}).`);
    }

    if (existingIndex !== -1) {
      cart.value[existingIndex].quantity = newQty;
      cart.value[existingIndex].subtotal = Number((newQty * cart.value[existingIndex].unitPrice).toFixed(2));
    } else {
      cart.value.push({
        product,
        quantity,
        unitPrice: product.price,
        discountPercent: 0,
        subtotal: Number((quantity * product.price).toFixed(2))
      });
    }
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const item = cart.value.find(i => i.product.id === productId);
    if (!item || !activeShift.value) return;

    const availableStock = inventoryStore.getStockInBranch(item.product, activeShift.value.branchId);
    if (quantity > availableStock) {
      throw new Error(`Stock máximo disponible: ${availableStock}.`);
    }

    item.quantity = quantity;
    item.subtotal = Number((quantity * item.unitPrice).toFixed(2));
  }

  function removeFromCart(productId: string) {
    cart.value = cart.value.filter(i => i.product.id !== productId);
  }

  function clearCart() {
    cart.value = [];
    fastDiscountPercent.value = 0;
  }

  // 4. COBRO Y EMISIÓN DE COMPROBANTE
  async function procesarVenta(params: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    invoiceType: InvoiceType;
    clientDocType: 'DNI' | 'RUC' | 'SIN_DOC';
    clientDocNumber?: string;
    clientName?: string;
  }): Promise<POSSaleRecord> {
    if (!activeShift.value) throw new Error('No hay turno abierto en esta caja.');
    if (cart.value.length === 0) throw new Error('El carrito está vacío.');

    isLoading.value = true;
    try {
      const generatedTicketNumber = `TKT-${Date.now()}`;

      const payload = {
        ticket_number: generatedTicketNumber,
        items: cart.value.map(item => ({
          product_id: Number(item.product.id),
          quantity: item.quantity,
          unit_price: item.unitPrice
        })),
        discount_percent: fastDiscountPercent.value,
        discount_total: cartDiscountAmount.value,
        payment_method: params.paymentMethod,
        amount_paid: params.amountPaid,
        invoice_type: params.invoiceType,
        client_doc_type: params.clientDocType,
        client_doc_number: params.clientDocNumber,
        client_name: params.clientName
      };

      const response = await apiClient.post('ventas', payload);
      const dbSale = response.data.sale;

      const newSale: POSSaleRecord = {
        id: String(dbSale.id),
        ticketNumber: dbSale.ticket_number,
        invoiceType: dbSale.invoice_type,
        branchId: activeShift.value.branchId,
        branchName: activeShift.value.branchName,
        cashierId: activeShift.value.cashierId,
        cashierName: activeShift.value.cashierName,
        date: new Date(dbSale.created_at || Date.now()).toLocaleDateString('es-PE'),
        time: new Date(dbSale.created_at || Date.now()).toLocaleTimeString('es-PE'),
        items: cart.value.map(i => ({
          productId: i.product.id,
          productName: i.product.name,
          sku: i.product.sku,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          subtotal: i.subtotal
        })),
        subtotal: Number(dbSale.subtotal),
        igv: Number(dbSale.igv),
        discountTotal: Number(dbSale.discount_total ?? cartDiscountAmount.value),
        total: Number(dbSale.total),
        paymentMethod: dbSale.payment_method,
        amountPaid: Number(dbSale.amount_paid),
        changeGiven: Number(dbSale.change_given),
        clientDocType: dbSale.client_doc_type || params.clientDocType,
        clientDocNumber: dbSale.client_doc_number || params.clientDocNumber,
        clientName: dbSale.client_name || params.clientName,
        sunatStatus: dbSale.sunat_status || 'PENDIENTE',
        sunatHash: dbSale.sunat_hash || '',
        shiftId: activeShift.value.id
      };

      salesHistory.value.unshift(newSale);
      lastSale.value = newSale;

      if (params.paymentMethod === 'efectivo') {
        activeShift.value.cashSales += newSale.total;
      } else if (params.paymentMethod === 'tarjeta') {
        activeShift.value.cardSales += newSale.total;
      } else {
        activeShift.value.yapePlinSales += newSale.total;
      }
      activeShift.value.totalSales += newSale.total;
      activeShift.value.transactionsCount += 1;
      activeShift.value.expectedCash = activeShift.value.initialCash + activeShift.value.cashSales;

      cart.value.forEach(cartItem => {
        inventoryStore.decrementStock(activeShift.value!.branchId, cartItem.product.id, cartItem.quantity);
      });

      clearCart();
      return newSale;
    } catch (error: any) {
      console.error('Error procesando venta en API:', error);
      throw new Error(error.response?.data?.error || 'Error interno al procesar la venta en el servidor');
    } finally {
      isLoading.value = false;
    }
  }

  return {
    activeShift,
    shiftHistory,
    cart,
    fastDiscountPercent,
    salesHistory,
    lastSale,
    isLoading,
    isShiftOpen,
    cartItemsCount,
    cartDiscountAmount,
    cartTotal,
    cartSubtotal,
    cartIgv,
    cargarTurnoActivo,
    abrirCaja,
    cerrarCaja,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    procesarVenta
  };
});