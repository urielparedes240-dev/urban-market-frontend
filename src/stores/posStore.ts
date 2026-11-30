import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  ShiftTurnReport,
  CartItem,
  POSSaleRecord,
  RetailProduct,
  ShiftTurn,
  PaymentMethod,
  InvoiceType,
  CashMovement
} from '../types';
import { useInventoryStore } from './inventoryStore';
import { useAuthStore } from './authStore';
import apiClient from '../services/api';

function formatShiftTurnForDisplay(turn: unknown): ShiftTurn {
  if (turn === 'manana' || turn === 'mañana') return 'mañana';
  if (turn === 'tarde') return 'tarde';
  if (turn === 'noche') return 'noche';
  return 'mañana';
}

function normalizeShiftTurnForApi(turn: ShiftTurn): 'manana' | 'tarde' | 'noche' {
  if (turn === 'mañana') return 'manana';
  return turn;
}

function formatDateTime(value?: string | Date | null): string {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function mapBackendMovement(mov: any): CashMovement {
  return {
    id: String(mov.id),
    time: formatDateTime(mov.time),
    type: mov.type,
    amount: Number(mov.amount || 0),
    method: mov.method || 'efectivo',
    description: mov.description || ''
  };
}

export const usePosStore = defineStore('pos', () => {
  const inventoryStore = useInventoryStore();
  const authStore = useAuthStore();

  const activeShift = ref<ShiftTurnReport | null>(null);
  const openShifts = ref<ShiftTurnReport[]>([]);
  const shiftHistory = ref<ShiftTurnReport[]>([]);
  const shiftChecked = ref<boolean>(false);

  const cart = ref<CartItem[]>([]);
  const fastDiscountPercent = ref<number>(0);
  const salesHistory = ref<POSSaleRecord[]>([]);
  const lastSale = ref<POSSaleRecord | null>(null);
  const isLoading = ref<boolean>(false);

  function mapBackendShift(dbShift: any): ShiftTurnReport {
    return {
      id: String(dbShift.id),
      cashierId: String(dbShift.cashier_id || authStore.currentUser?.id || ''),
      cashierName: dbShift.cashier_name || dbShift.cashier?.name || authStore.currentUser?.name || 'Cajero',
      branchId: String(dbShift.branch_id || authStore.userBranchId || ''),
      branchName: dbShift.branch_name || dbShift.branch?.name || authStore.userBranchName || 'Sede',
      turn: formatShiftTurnForDisplay(dbShift.turn),
      openingTime: formatDateTime(dbShift.opening_time),
      closingTime: dbShift.closing_time ? formatDateTime(dbShift.closing_time) : undefined,
      initialCash: Number(dbShift.initial_cash || 0),
      cashSales: Number(dbShift.cash_sales || 0),
      cardSales: Number(dbShift.card_sales || 0),
      yapePlinSales: Number(dbShift.yape_plin_sales || 0),
      totalSales: Number(dbShift.total_sales || 0),
      transactionsCount: Number(dbShift.transactions_count ?? dbShift._count?.sales ?? 0),
      expectedCash: Number(dbShift.expected_cash ?? dbShift.initial_cash ?? 0),
      actualCashCount: dbShift.actual_cash_count !== null && dbShift.actual_cash_count !== undefined
        ? Number(dbShift.actual_cash_count)
        : undefined,
      difference: dbShift.difference !== null && dbShift.difference !== undefined
        ? Number(dbShift.difference)
        : undefined,
      status: dbShift.status === 'closed' ? 'closed' : 'open',
      notes: dbShift.notes || '',
      movements: Array.isArray(dbShift.movements) ? dbShift.movements.map(mapBackendMovement) : []
    };
  }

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
      const response = await apiClient.get('caja/actual');
      const dbShift = response.data.shift;

      if (!dbShift) {
        activeShift.value = null;
        return null;
      }

      activeShift.value = mapBackendShift(dbShift);
      return activeShift.value;
    } catch (error: any) {
      if (error.response?.status === 404) {
        activeShift.value = null;
        return null;
      }
      console.error('Error al verificar turno activo:', error);
      return null;
    } finally {
      shiftChecked.value = true;
      isLoading.value = false;
    }
  }

  // 0B. CARGAR HISTORIAL DE TURNOS Y CAJAS ACTIVAS (Reportes Z + Auditoría Admin)
  async function cargarTurnos(branchId?: string) {
    isLoading.value = true;
    try {
      const params: Record<string, string> = {};
      if (branchId && branchId !== 'all') {
        params.branch_id = String(branchId);
      }

      const response = await apiClient.get('caja/turnos', { params });
      const list = Array.isArray(response.data.shifts)
        ? response.data.shifts.map(mapBackendShift)
        : [];

      openShifts.value = list.filter((s: ShiftTurnReport) => s.status === 'open');
      shiftHistory.value = list.filter((s: ShiftTurnReport) => s.status === 'closed');
      return list;
    } catch (error: any) {
      console.error('Error al cargar historial de turnos:', error);
      throw new Error(error.response?.data?.error || 'No se pudo cargar el historial de turnos.');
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
        turn: normalizeShiftTurnForApi(payload.turn),
        notes: payload.notes || ''
      });

      const newShift = mapBackendShift(response.data.shift);
      activeShift.value = newShift;
      shiftChecked.value = true;
      return newShift;
    } catch (error: any) {
      console.error('Error al abrir caja:', error);
      throw new Error(error.response?.data?.error || 'Error interno al aperturar la caja');
    } finally {
      isLoading.value = false;
    }
  }

  // 1B. REGISTRAR MOVIMIENTO DE CAJA (Ingreso / Retiro)
  async function registrarMovimientoCaja(payload: {
    type: 'ingreso' | 'retiro';
    amount: number;
    description: string;
  }) {
    if (!activeShift.value) throw new Error('No hay turno abierto.');

    isLoading.value = true;
    try {
      const response = await apiClient.post('caja/movimiento', {
        type: payload.type,
        amount: Number(payload.amount),
        description: payload.description.trim(),
        method: 'efectivo'
      });

      const created = mapBackendMovement(response.data.movement);
      activeShift.value.movements.unshift(created);

      const delta = payload.type === 'ingreso' ? Number(payload.amount) : -Number(payload.amount);
      activeShift.value.expectedCash = Number((activeShift.value.expectedCash + delta).toFixed(2));
      return created;
    } catch (error: any) {
      console.error('Error al registrar movimiento de caja:', error);
      throw new Error(error.response?.data?.error || 'Error al registrar el movimiento en el servidor');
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

      let closedReport: ShiftTurnReport;

      if (response.data.shift) {
        closedReport = mapBackendShift(response.data.shift);
      } else {
        const { resumen } = response.data;
        closedReport = {
          ...activeShift.value,
          closingTime: formatDateTime(new Date()),
          actualCashCount: Number(resumen.efectivo_declarado),
          expectedCash: Number(resumen.efectivo_esperado),
          difference: Number(resumen.diferencia),
          status: 'closed',
          notes: payload.notes || activeShift.value.notes
        };
      }

      shiftHistory.value.unshift(closedReport);
      openShifts.value = openShifts.value.filter(s => s.id !== closedReport.id);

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

  function resetState() {
    activeShift.value = null;
    openShifts.value = [];
    shiftHistory.value = [];
    shiftChecked.value = false;
    salesHistory.value = [];
    lastSale.value = null;
    clearCart();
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
      const saleTimestamp = dbSale.date_time || dbSale.created_at || Date.now();

      const newSale: POSSaleRecord = {
        id: String(dbSale.id),
        ticketNumber: dbSale.ticket_number,
        invoiceType: dbSale.invoice_type,
        branchId: activeShift.value.branchId,
        branchName: activeShift.value.branchName,
        cashierId: activeShift.value.cashierId,
        cashierName: activeShift.value.cashierName,
        date: new Date(saleTimestamp).toLocaleDateString('es-PE'),
        time: new Date(saleTimestamp).toLocaleTimeString('es-PE'),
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
        activeShift.value.cashSales = Number((activeShift.value.cashSales + newSale.total).toFixed(2));
        activeShift.value.expectedCash = Number((activeShift.value.expectedCash + newSale.total).toFixed(2));
      } else if (params.paymentMethod === 'tarjeta') {
        activeShift.value.cardSales = Number((activeShift.value.cardSales + newSale.total).toFixed(2));
      } else {
        activeShift.value.yapePlinSales = Number((activeShift.value.yapePlinSales + newSale.total).toFixed(2));
      }
      activeShift.value.totalSales = Number((activeShift.value.totalSales + newSale.total).toFixed(2));
      activeShift.value.transactionsCount += 1;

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
    openShifts,
    shiftHistory,
    shiftChecked,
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
    cargarTurnos,
    abrirCaja,
    registrarMovimientoCaja,
    cerrarCaja,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    resetState,
    procesarVenta
  };
});
