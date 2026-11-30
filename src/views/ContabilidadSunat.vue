<template>
  <div class="space-y-6">
    <!-- Header Contabilidad y SUNAT -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-inner shrink-0">
          <DocumentTextIcon class="w-6 h-6 text-retail-400" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Facturación Electrónica SUNAT & Conciliación</h1>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              OSE / SUNAT Online
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">
            Auditoría real de boletas y facturas emitidas en PostgreSQL, envío en lote a SUNAT y descarga de XML/CDR.
          </p>
        </div>
      </div>

      <!-- Acciones SUNAT -->
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          @click="fetchDocuments"
          :disabled="isLoading"
          class="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold px-3 py-2 rounded-lg text-xs border border-slate-300 hover:border-slate-400 transition cursor-pointer disabled:opacity-50"
        >
          <ArrowPathIcon class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          <span>Actualizar</span>
        </button>

        <button
          type="button"
          @click="procesarLoteSunat"
          :disabled="isSendingBatch || totalPendientes === 0"
          class="inline-flex items-center gap-1.5 bg-retail-600 hover:bg-retail-700 active:bg-retail-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-4 py-2 rounded-lg text-xs shadow-sm transition cursor-pointer"
        >
          <PaperAirplaneIcon v-if="!isSendingBatch" class="w-4 h-4" />
          <span v-else class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          <span>
            {{ isSendingBatch ? 'Enviando Lote...' : `Enviar Lote Pendiente (${totalPendientes})` }}
          </span>
        </button>
      </div>
    </div>

    <!-- TARJETAS DE CONCILIACIÓN DE INGRESOS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <span class="text-xs font-semibold text-slate-500 uppercase">Total Facturado (Con IGV)</span>
        <p class="text-2xl font-bold text-slate-900 font-mono mt-1">S/ {{ totalFacturado.toFixed(2) }}</p>
        <span class="text-[11px] text-slate-500">Boletas y Facturas filtradas</span>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <span class="text-xs font-semibold text-slate-500 uppercase">Débito Fiscal IGV (18%)</span>
        <p class="text-2xl font-bold text-blue-700 font-mono mt-1">S/ {{ totalIgv.toFixed(2) }}</p>
        <span class="text-[11px] text-blue-600 font-medium">A declarar en PDT 621</span>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <span class="text-xs font-semibold text-emerald-700 uppercase">Comprobantes Aceptados</span>
        <p class="text-2xl font-bold text-emerald-700 font-mono mt-1">{{ totalAceptados }} CDR</p>
        <span class="text-[11px] text-emerald-600">Validados con firma digital</span>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <span class="text-xs font-semibold text-amber-700 uppercase">Pendientes de Envío</span>
        <p class="text-2xl font-bold text-amber-600 font-mono mt-1">{{ totalPendientes }} docs</p>
        <span class="text-[11px] text-amber-600">
          {{ totalPendientes > 0 ? 'Listos para procesar en lote' : 'Al día con SUNAT' }}
        </span>
      </div>
    </div>

    <!-- TABLA DE COMPROBANTES EMITIDOS POR LAS TIENDAS -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Registro de Ventas Electrónicas</h2>
          <p class="text-xs text-slate-500">Comprobantes reales registrados en Supabase desde los terminales POS.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-full sm:w-56">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Buscar serie, RUC/DNI o cliente..."
              class="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-retail-500"
            />
            <MagnifyingGlassIcon class="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
          </div>

          <select
            v-model="filterBranch"
            class="bg-slate-50 border border-slate-200 rounded-lg text-xs py-1.5 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-retail-500 cursor-pointer"
          >
            <option value="all">Todas las Sedes</option>
            <option v-for="b in branchStore.branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>

          <select
            v-model="filterStatus"
            class="bg-slate-50 border border-slate-200 rounded-lg text-xs py-1.5 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-retail-500 cursor-pointer"
          >
            <option value="all">Estado: Todos</option>
            <option value="PENDIENTE">Solo Pendientes</option>
            <option value="ACEPTADO">Solo Aceptados</option>
            <option value="RECHAZADO">Solo Rechazados</option>
          </select>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-xs text-left">
          <thead class="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
            <tr>
              <th class="py-2.5 px-3">Serie - Número</th>
              <th class="py-2.5 px-3">Fecha / Hora</th>
              <th class="py-2.5 px-3">Sede Emisora</th>
              <th class="py-2.5 px-3">Cajero</th>
              <th class="py-2.5 px-3">Cliente / Doc</th>
              <th class="py-2.5 px-3 text-right">Base Gravada</th>
              <th class="py-2.5 px-3 text-right">IGV (18%)</th>
              <th class="py-2.5 px-3 text-right">Total (S/)</th>
              <th class="py-2.5 px-3 text-center">Estado SUNAT</th>
              <th class="py-2.5 px-3 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-slate-700">
            <tr v-if="isLoading && sales.length === 0">
              <td colspan="10" class="py-8 text-center text-slate-400">
                Cargando comprobantes electrónicos desde el servidor...
              </td>
            </tr>
            <tr v-else-if="filteredSales.length === 0">
              <td colspan="10" class="py-8 text-center text-slate-400">
                No se encontraron comprobantes electrónicos con los filtros seleccionados.
              </td>
            </tr>
            <tr v-for="sale in filteredSales" :key="sale.id" class="hover:bg-slate-50/80 transition">
              <td class="py-2.5 px-3 whitespace-nowrap">
                <span class="font-mono font-bold text-slate-900">{{ sale.ticketNumber }}</span>
                <span class="block text-[10px] text-slate-400 capitalize font-medium">{{ sale.invoiceType }}</span>
              </td>
              <td class="py-2.5 px-3 whitespace-nowrap font-mono text-slate-600">
                {{ sale.date }} {{ sale.time }}
              </td>
              <td class="py-2.5 px-3 font-medium">{{ sale.branchName }}</td>
              <td class="py-2.5 px-3">{{ sale.cashierName }}</td>
              <td class="py-2.5 px-3">
                <span class="font-mono font-semibold">{{ sale.clientDocNumber || 'Consumidor Final' }}</span>
                <p v-if="sale.clientName" class="text-[10px] text-slate-400">{{ sale.clientName }}</p>
              </td>
              <td class="py-2.5 px-3 text-right font-mono text-slate-500">
                S/ {{ sale.subtotal.toFixed(2) }}
              </td>
              <td class="py-2.5 px-3 text-right font-mono text-slate-500">
                S/ {{ sale.igv.toFixed(2) }}
              </td>
              <td class="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                S/ {{ sale.total.toFixed(2) }}
              </td>
              <td class="py-2.5 px-3 text-center whitespace-nowrap">
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-bold border"
                  :class="getSunatBadgeClass(sale.sunatStatus)"
                >
                  {{ sale.sunatStatus }}
                </span>
              </td>
              <td class="py-2.5 px-3 text-center whitespace-nowrap">
                <button
                  type="button"
                  @click="abrirPrevisualizacion(sale)"
                  class="inline-flex items-center gap-1 bg-retail-50 hover:bg-retail-100 text-retail-700 hover:text-retail-900 font-bold px-2.5 py-1 rounded-md border border-retail-200 hover:border-retail-300 transition text-[11px] cursor-pointer"
                  title="Previsualizar comprobante completo"
                >
                  <EyeIcon class="w-3.5 h-3.5" />
                  <span>Previsualizar</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL DE PREVISUALIZACIÓN DE COMPROBANTE -->
    <div v-if="showPreviewModal && previewSale" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-5 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div class="flex items-center gap-2">
            <EyeIcon class="w-5 h-5 text-retail-600" />
            <div>
              <h3 class="font-bold text-sm text-slate-900">Previsualización de Comprobante Electrónico</h3>
              <p class="text-[10px] text-slate-500">Revisa la representación impresa oficial antes de imprimir o descargar XML.</p>
            </div>
          </div>
          <button @click="showPreviewModal = false" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="border border-slate-300 rounded-xl p-4 sm:p-6 bg-white space-y-4 shadow-xs print:p-0">
          <div class="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <div class="w-7 h-7 rounded-lg bg-retail-600 text-white font-black text-sm flex items-center justify-center">
                  UM
                </div>
                <span class="font-black text-base text-slate-900 tracking-wide">Urba Market E.I.R.L</span>
              </div>
              <p class="text-[11px] text-slate-600 font-medium">Comercio Retail & Distribución</p>
              <p class="text-[10px] text-slate-500">Sede Emisora: {{ previewSale.branchName }}</p>
              <p class="text-[10px] text-slate-500">Lima, Perú • Tel: (01) 445-8920</p>
            </div>

            <div class="border-2 border-slate-800 rounded-lg p-3 text-center min-w-[200px] shrink-0 bg-slate-50">
              <p class="font-bold text-xs text-slate-900 font-mono">R.U.C. 20601234567</p>
              <p class="font-extrabold text-xs text-retail-800 uppercase py-1 border-y border-slate-300 my-1">
                {{ previewSale.invoiceType === 'factura' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA' }}
              </p>
              <p class="font-mono font-bold text-sm text-slate-900 tracking-wider">{{ previewSale.ticketNumber }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100 text-[11px]">
            <div>
              <span class="text-slate-500 block">Señor(es) / Razón Social:</span>
              <span class="font-bold text-slate-800">{{ previewSale.clientName || 'CLIENTES VARIOS / CONSUMIDOR FINAL' }}</span>
            </div>
            <div>
              <span class="text-slate-500 block">{{ previewSale.clientDocType }}:</span>
              <span class="font-mono font-bold text-slate-800">{{ previewSale.clientDocNumber || '-' }}</span>
            </div>
            <div>
              <span class="text-slate-500 block">Fecha y Hora de Emisión:</span>
              <span class="font-mono text-slate-800">{{ previewSale.date }} {{ previewSale.time }}</span>
            </div>
            <div>
              <span class="text-slate-500 block">Moneda / Forma de Pago:</span>
              <span class="font-medium text-slate-800">Soles (PEN) • {{ previewSale.paymentMethod.toUpperCase() }}</span>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left border-collapse">
              <thead class="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th class="py-2 px-2">Código</th>
                  <th class="py-2 px-2">Descripción</th>
                  <th class="py-2 px-2 text-center">Cant.</th>
                  <th class="py-2 px-2 text-right">P. Unitario</th>
                  <th class="py-2 px-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-slate-700">
                <tr v-for="it in previewSale.items" :key="it.productId">
                  <td class="py-2 px-2 font-mono text-[10px] text-slate-500">{{ it.sku || '-' }}</td>
                  <td class="py-2 px-2 font-medium text-slate-800">{{ it.productName }}</td>
                  <td class="py-2 px-2 text-center font-mono font-semibold">{{ it.quantity }}</td>
                  <td class="py-2 px-2 text-right font-mono">S/ {{ it.unitPrice.toFixed(2) }}</td>
                  <td class="py-2 px-2 text-right font-mono font-bold text-slate-900">S/ {{ it.subtotal.toFixed(2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="flex flex-col sm:flex-row justify-between items-start gap-4 border-t border-slate-200 pt-3">
            <div class="space-y-2 max-w-sm">
              <p class="text-[10px] text-slate-500">
                <strong>Importe en Letras:</strong> SON {{ numeroALetras(previewSale.total) }}
              </p>
              <div class="flex items-center gap-3 pt-1">
                <div class="w-16 h-16 bg-slate-100 border border-slate-300 rounded flex items-center justify-center font-mono text-[9px] text-slate-400 p-1 text-center shrink-0">
                  [ QR SUNAT ]
                </div>
                <div class="text-[10px] text-slate-500 font-mono space-y-0.5">
                  <p
                    class="font-bold"
                    :class="previewSale.sunatStatus === 'ACEPTADO' ? 'text-emerald-700' : 'text-amber-700'"
                  >
                    Estado OSE: {{ previewSale.sunatStatus }}
                  </p>
                  <p>Hash: {{ previewSale.sunatHash || 'Pendiente de firma en lote' }}</p>
                  <p>Cajero: {{ previewSale.cashierName }}</p>
                </div>
              </div>
            </div>

            <div class="w-full sm:w-64 space-y-1.5 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <div class="flex justify-between text-slate-600">
                <span>Op. Gravadas (Base):</span>
                <span class="font-mono">S/ {{ previewSale.subtotal.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-slate-600">
                <span>I.G.V. (18%):</span>
                <span class="font-mono">S/ {{ previewSale.igv.toFixed(2) }}</span>
              </div>
              <div v-if="previewSale.discountTotal > 0" class="flex justify-between text-amber-700 font-semibold">
                <span>Descuento aplicado:</span>
                <span class="font-mono">- S/ {{ previewSale.discountTotal.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-1.5">
                <span>IMPORTE TOTAL:</span>
                <span class="font-mono text-base text-retail-800">S/ {{ previewSale.total.toFixed(2) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="showPreviewModal = false"
            class="px-3.5 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg text-xs transition cursor-pointer"
          >
            Cerrar
          </button>

          <button
            type="button"
            @click="descargarXmlCdr"
            class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs flex items-center gap-1.5 border border-slate-300 transition cursor-pointer"
          >
            <DocumentArrowDownIcon class="w-4 h-4 text-slate-600" />
            <span>Descargar XML / CDR</span>
          </button>

          <button
            type="button"
            @click="imprimirComprobante"
            class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <PrinterIcon class="w-4 h-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useBranchStore } from '../stores/branchStore';
import { useToastStore } from '../stores/toastStore';
import apiClient from '../services/api';
import type { POSSaleRecord } from '../types';
import {
  DocumentTextIcon,
  EyeIcon,
  PrinterIcon,
  DocumentArrowDownIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon
} from '@heroicons/vue/24/outline';

const branchStore = useBranchStore();
const toastStore = useToastStore();

const sales = ref<POSSaleRecord[]>([]);
const isLoading = ref<boolean>(false);
const isSendingBatch = ref<boolean>(false);

const filterBranch = ref<string>('all');
const filterStatus = ref<string>('all');
const searchQuery = ref<string>('');
const showPreviewModal = ref<boolean>(false);
const previewSale = ref<POSSaleRecord | null>(null);

function mapBackendDoc(doc: any): POSSaleRecord {
  const dt = new Date(doc.date_time || Date.now());
  return {
    id: String(doc.id),
    ticketNumber: doc.ticket_number,
    invoiceType: doc.invoice_type,
    branchId: String(doc.branch_id),
    branchName: doc.branch_name || branchStore.getBranchName(doc.branch_id),
    cashierId: String(doc.cashier_id),
    cashierName: doc.cashier_name || 'Cajero',
    date: dt.toLocaleDateString('es-PE'),
    time: dt.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
    items: Array.isArray(doc.items)
      ? doc.items.map((it: any) => ({
          productId: String(it.product_id),
          productName: it.product_name || `Producto #${it.product_id}`,
          sku: it.sku || '',
          quantity: Number(it.quantity),
          unitPrice: Number(it.unit_price),
          subtotal: Number(it.subtotal)
        }))
      : [],
    subtotal: Number(doc.subtotal || 0),
    igv: Number(doc.igv || 0),
    discountTotal: Number(doc.discount_total || 0),
    total: Number(doc.total || 0),
    paymentMethod: doc.payment_method || 'efectivo',
    amountPaid: Number(doc.amount_paid || 0),
    changeGiven: Number(doc.change_given || 0),
    clientDocType: doc.client_doc_type || 'SIN_DOC',
    clientDocNumber: doc.client_doc_number || undefined,
    clientName: doc.client_name || undefined,
    sunatStatus: doc.sunat_status || 'PENDIENTE',
    sunatHash: doc.sunat_hash || '',
    shiftId: String(doc.shift_id || '')
  };
}

async function fetchDocuments() {
  isLoading.value = true;
  try {
    const response = await apiClient.get('contabilidad/sunat');
    const rawList = Array.isArray(response.data) ? response.data : response.data.documents || [];
    sales.value = rawList.map(mapBackendDoc);
  } catch (err: any) {
    console.error('Error cargando comprobantes SUNAT:', err);
    toastStore.error('Error SUNAT', err.response?.data?.error || 'No se pudieron cargar los comprobantes.');
  } finally {
    isLoading.value = false;
  }
}

async function procesarLoteSunat() {
  isSendingBatch.value = true;
  try {
    const response = await apiClient.post('contabilidad/sunat/lote', {
      branch_id: filterBranch.value !== 'all' ? Number(filterBranch.value) : undefined
    });
    const count = Number(response.data.total_procesados || 0);
    if (count > 0) {
      toastStore.success('Lote Aceptado por SUNAT', response.data.message);
      await fetchDocuments();
    } else {
      toastStore.info('Sin Pendientes', response.data.message || 'Todos los comprobantes ya fueron aceptados.');
    }
  } catch (err: any) {
    toastStore.error('Error en Envío SUNAT', err.response?.data?.error || 'No se pudo procesar el lote.');
  } finally {
    isSendingBatch.value = false;
  }
}

onMounted(async () => {
  await branchStore.fetchBranches().catch(() => []);
  await fetchDocuments();
});

const filteredSales = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return sales.value.filter((s) => {
    const matchBranch = filterBranch.value === 'all' || String(s.branchId) === String(filterBranch.value);
    const matchStatus = filterStatus.value === 'all' || s.sunatStatus === filterStatus.value;
    if (!q) return matchBranch && matchStatus;

    const matchQuery =
      s.ticketNumber.toLowerCase().includes(q) ||
      (s.clientDocNumber || '').toLowerCase().includes(q) ||
      (s.clientName || '').toLowerCase().includes(q) ||
      s.cashierName.toLowerCase().includes(q);

    return matchBranch && matchStatus && matchQuery;
  });
});

const totalFacturado = computed(() => filteredSales.value.reduce((acc, s) => acc + s.total, 0));
const totalIgv = computed(() => filteredSales.value.reduce((acc, s) => acc + s.igv, 0));
const totalAceptados = computed(() => filteredSales.value.filter((s) => s.sunatStatus === 'ACEPTADO').length);
const totalPendientes = computed(() => filteredSales.value.filter((s) => s.sunatStatus === 'PENDIENTE').length);

function getSunatBadgeClass(status: string) {
  if (status === 'ACEPTADO') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'RECHAZADO') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function abrirPrevisualizacion(sale: POSSaleRecord) {
  previewSale.value = sale;
  showPreviewModal.value = true;
}

function imprimirComprobante() {
  window.print();
}

function descargarXmlCdr() {
  if (!previewSale.value) return;
  const s = previewSale.value;
  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
  <ID>${s.ticketNumber}</ID>
  <IssueDate>${s.date}</IssueDate>
  <InvoiceTypeCode>${s.invoiceType === 'factura' ? '01' : '03'}</InvoiceTypeCode>
  <DocumentCurrencyCode>PEN</DocumentCurrencyCode>
  <AccountingSupplierParty>
    <PartyLegalEntity><RegistrationName>Urba Market E.I.R.L</RegistrationName></PartyLegalEntity>
    <CompanyID>20601234567</CompanyID>
  </AccountingSupplierParty>
  <AccountingCustomerParty>
    <DocumentType>${s.clientDocType}</DocumentType>
    <DocumentNumber>${s.clientDocNumber || '00000000'}</DocumentNumber>
    <RegistrationName>${s.clientName || 'CONSUMIDOR FINAL'}</RegistrationName>
  </AccountingCustomerParty>
  <LegalMonetaryTotal>
    <TaxExclusiveAmount currencyID="PEN">${s.subtotal.toFixed(2)}</TaxExclusiveAmount>
    <TaxAmount currencyID="PEN">${s.igv.toFixed(2)}</TaxAmount>
    <PayableAmount currencyID="PEN">${s.total.toFixed(2)}</PayableAmount>
  </LegalMonetaryTotal>
  <SunatStatus>${s.sunatStatus}</SunatStatus>
  <DigestValue>${s.sunatHash || 'PENDIENTE'}</DigestValue>
</Invoice>`;

  const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `20601234567-${s.ticketNumber}.xml`;
  a.click();
  URL.revokeObjectURL(url);

  toastStore.success('XML Descargado', `Archivo 20601234567-${s.ticketNumber}.xml generado correctamente.`);
}

function numeroALetras(monto: number): string {
  const soles = Math.floor(monto);
  const centimos = Math.round((monto - soles) * 100);
  return `${soles} Y ${String(centimos).padStart(2, '0')}/100 SOLES`;
}
</script>
