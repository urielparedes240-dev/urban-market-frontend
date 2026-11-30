<template>
  <div class="space-y-6">
    <!-- Header Admin Dashboard con Filtros de Período y Sede -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-inner shrink-0">
          <ChartBarIcon class="w-6 h-6 text-retail-400" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Dashboard Global de Cadena</h1>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Gerencia General
            </span>
            <span
              v-if="selectedBranch !== 'all'"
              class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200"
            >
              Filtrado por: {{ currentBranchName }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">
            Métricas de ventas consolidadas en tiempo real desde PostgreSQL, rendimiento por sucursal y top de rotación.
          </p>
        </div>
      </div>

      <!-- Filtros: Período y Sede -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
          <BuildingStorefrontIcon class="w-4 h-4 text-slate-500 shrink-0" />
          <span class="text-xs font-semibold text-slate-600">Sede:</span>
          <select
            v-model="selectedBranch"
            class="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer pr-1"
          >
            <option value="all">Todas las Sedes (Consolidado)</option>
            <option v-for="b in branchStore.branches" :key="b.id" :value="b.id">
              {{ b.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
          <CalendarIcon class="w-4 h-4 text-slate-500 shrink-0" />
          <span class="text-xs font-semibold text-slate-600">Período:</span>
          <select
            v-model="selectedPeriod"
            class="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer pr-1"
          >
            <option value="today">Hoy (Tiempo Real)</option>
            <option value="week">Últimos 7 días</option>
            <option value="month">Últimos 30 días</option>
            <option value="all">Histórico Completo</option>
          </select>
        </div>

        <button
          type="button"
          @click="fetchMetrics"
          :disabled="isLoading"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-slate-400 transition cursor-pointer disabled:opacity-50"
        >
          <ArrowPathIcon class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>Actualizar</span>
        </button>

        <button
          v-if="selectedBranch !== 'all' || selectedPeriod !== 'week'"
          type="button"
          @click="resetFilters"
          class="text-xs font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg border border-rose-200 transition cursor-pointer"
        >
          Limpiar Filtros
        </button>
      </div>
    </div>

    <!-- TARJETAS DE KPIS CONSOLIDADOS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
          <span class="truncate pr-2">{{ selectedBranch === 'all' ? 'Ventas Cadena' : 'Ventas en ' + currentBranchName }}</span>
          <BanknotesIcon class="w-5 h-5 text-retail-600 shrink-0" />
        </div>
        <p class="text-2xl font-bold text-slate-900 font-mono mt-2">S/ {{ kpis.ventasTotales.toFixed(2) }}</p>
        <div class="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-600 font-medium">
          <span>{{ periodLabel }}</span>
          <span class="text-slate-400">• {{ selectedBranch === 'all' ? `${kpis.sedesOperativas} sedes activas` : '1 sede' }}</span>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
          <span>Tickets Emitidos</span>
          <ReceiptPercentIcon class="w-5 h-5 text-blue-600 shrink-0" />
        </div>
        <p class="text-2xl font-bold text-slate-900 font-mono mt-2">{{ kpis.ticketsEmitidos }} transacciones</p>
        <div class="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
          <span>Ticket promedio: <strong>S/ {{ kpis.ticketPromedio.toFixed(2) }}</strong></span>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
          <span>Margen Bruto Real</span>
          <ArrowTrendingUpIcon class="w-5 h-5 text-purple-600 shrink-0" />
        </div>
        <p class="text-2xl font-bold text-slate-900 font-mono mt-2">{{ kpis.margenBrutoPct.toFixed(1) }}%</p>
        <div class="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-600 font-medium">
          <span>Calculado sobre costo unitario</span>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
          <span>Cajas en Operación</span>
          <BuildingStorefrontIcon class="w-5 h-5 text-amber-600 shrink-0" />
        </div>
        <p class="text-2xl font-bold text-slate-900 font-mono mt-2">
          {{ kpis.cajasAbiertas }} {{ kpis.cajasAbiertas === 1 ? 'Caja Abierta' : 'Cajas Abiertas' }}
        </p>
        <div class="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
          <span>{{ kpis.cajasAbiertas > 0 ? 'Turnos activos en vivo' : 'Sin turnos abiertos actualmente' }}</span>
        </div>
      </div>
    </div>

    <!-- COMPARATIVO POR SEDE Y TOP PRODUCTOS -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Barras de Ventas por Sede -->
      <div class="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 class="text-sm font-bold text-slate-900">
              {{ selectedBranch === 'all' ? 'Ventas Consolidadas por Sucursal' : 'Rendimiento de ' + currentBranchName }}
            </h2>
            <p class="text-xs text-slate-500">
              {{ selectedBranch === 'all' ? 'Comparativo real de ingresos y volumen de comprobantes por tienda.' : 'Detalle de rendimiento de la sucursal seleccionada.' }}
            </p>
          </div>
          <span class="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            Total Mostrado: S/ {{ kpis.ventasTotales.toFixed(2) }}
          </span>
        </div>

        <div v-if="isLoading && ventasPorSede.length === 0" class="py-10 text-center text-xs text-slate-400">
          Cargando métricas desde el servidor...
        </div>

        <div v-else-if="filteredVentasPorSede.length === 0" class="py-10 text-center text-xs text-slate-400">
          No hay sedes registradas para el filtro actual.
        </div>

        <div v-else class="space-y-4 pt-1">
          <div
            v-for="sede in filteredVentasPorSede"
            :key="sede.id"
            class="p-3 rounded-xl border transition"
            :class="selectedBranch === sede.id ? 'border-retail-500 bg-retail-50/40 ring-1 ring-retail-500' : 'border-slate-100 hover:bg-slate-50'"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-slate-900">{{ sede.name }}</span>
                <span class="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{{ sede.district }}</span>
                <span
                  v-if="sede.openShifts > 0"
                  class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"
                >
                  {{ sede.openShifts }} caja(s) activa(s)
                </span>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-slate-500">{{ sede.tickets }} tickets</span>
                <span class="font-mono font-bold text-slate-900 text-sm">S/ {{ sede.total.toFixed(2) }}</span>
              </div>
            </div>

            <!-- Barra visual de porcentaje respecto al total cadena -->
            <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
              <div
                class="bg-retail-600 h-full rounded-full transition-all duration-500"
                :style="{ width: `${getSharePercent(sede.total)}%` }"
              ></div>
            </div>

            <div class="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>{{ getSharePercent(sede.total).toFixed(1) }}% de la cadena</span>
              <span>Ticket prom: S/ {{ sede.tickets > 0 ? (sede.total / sede.tickets).toFixed(2) : '0.00' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Top de Productos más Vendidos -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 class="text-sm font-bold text-slate-900">Top Productos (Rotación)</h2>
            <p class="text-[11px] text-slate-500">{{ selectedBranch === 'all' ? 'Cadena completa' : currentBranchName }}</p>
          </div>
          <span class="text-[10px] text-slate-400 font-mono uppercase">{{ periodLabel }}</span>
        </div>

        <div v-if="isLoading && topProductos.length === 0" class="py-10 text-center text-xs text-slate-400">
          Calculando rotación...
        </div>

        <div v-else-if="topProductos.length === 0" class="py-10 text-center text-xs text-slate-400">
          Sin ventas registradas en este período.
        </div>

        <div v-else class="divide-y divide-slate-100">
          <div v-for="(p, idx) in topProductos" :key="p.id" class="py-2.5 flex items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-mono font-bold flex items-center justify-center text-[10px] shrink-0">
                {{ idx + 1 }}
              </span>
              <div class="min-w-0">
                <p class="font-bold text-slate-800 truncate">{{ p.name }}</p>
                <span class="text-[10px] text-slate-400">{{ p.category }} • {{ p.unit }}</span>
              </div>
            </div>
            <div class="text-right shrink-0">
              <span class="font-mono font-bold text-slate-900">S/ {{ p.salesAmount.toFixed(2) }}</span>
              <p class="text-[10px] text-slate-500">{{ p.unitsSold }} unds</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useBranchStore } from '../stores/branchStore';
import { useToastStore } from '../stores/toastStore';
import apiClient from '../services/api';
import {
  ChartBarIcon,
  BanknotesIcon,
  ReceiptPercentIcon,
  ArrowTrendingUpIcon,
  BuildingStorefrontIcon,
  CalendarIcon,
  ArrowPathIcon
} from '@heroicons/vue/24/outline';

interface BranchSalesMetric {
  id: string;
  code: string;
  name: string;
  district: string;
  total: number;
  tickets: number;
  openShifts: number;
}

interface TopProductMetric {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  salesAmount: number;
  unitsSold: number;
}

const branchStore = useBranchStore();
const toastStore = useToastStore();

const selectedBranch = ref<string>('all');
const selectedPeriod = ref<'today' | 'week' | 'month' | 'all'>('week');
const isLoading = ref<boolean>(false);

const kpis = ref({
  ventasTotales: 0,
  ticketsEmitidos: 0,
  ticketPromedio: 0,
  margenBrutoPct: 0,
  cajasAbiertas: 0,
  sedesOperativas: 0,
  totalCadenaVentas: 0
});

const ventasPorSede = ref<BranchSalesMetric[]>([]);
const topProductos = ref<TopProductMetric[]>([]);

const currentBranchName = computed(() => {
  if (selectedBranch.value === 'all') return 'Todas las Sedes';
  return branchStore.getBranchName(selectedBranch.value);
});

const periodLabel = computed(() => {
  if (selectedPeriod.value === 'today') return 'Hoy';
  if (selectedPeriod.value === 'week') return 'Últimos 7 días';
  if (selectedPeriod.value === 'month') return 'Últimos 30 días';
  return 'Histórico';
});

const filteredVentasPorSede = computed(() => {
  if (selectedBranch.value === 'all') return ventasPorSede.value;
  return ventasPorSede.value.filter(s => String(s.id) === String(selectedBranch.value));
});

function getSharePercent(branchTotal: number): number {
  if (kpis.value.totalCadenaVentas <= 0) return 0;
  return Math.min(100, (branchTotal / kpis.value.totalCadenaVentas) * 100);
}

async function fetchMetrics() {
  isLoading.value = true;
  try {
    const response = await apiClient.get('dashboard/metricas', {
      params: {
        period: selectedPeriod.value,
        branch_id: selectedBranch.value
      }
    });

    const m = response.data.metricas_del_dia || {};
    kpis.value = {
      ventasTotales: Number(m.ventas_totales || 0),
      ticketsEmitidos: Number(m.tickets_emitidos || 0),
      ticketPromedio: Number(m.ticket_promedio || 0),
      margenBrutoPct: Number(m.margen_bruto_pct || 0),
      cajasAbiertas: Number(m.cajas_abiertas || 0),
      sedesOperativas: Number(m.sedes_operativas || branchStore.branches.length || 0),
      totalCadenaVentas: Number(m.total_cadena_ventas || 0)
    };

    ventasPorSede.value = Array.isArray(response.data.ventas_por_sede)
      ? response.data.ventas_por_sede.map((s: any) => ({
          id: String(s.id),
          code: s.code || '',
          name: s.name,
          district: s.district || s.name,
          total: Number(s.total || 0),
          tickets: Number(s.tickets || 0),
          openShifts: Number(s.open_shifts || 0)
        }))
      : [];

    topProductos.value = Array.isArray(response.data.top_5_productos)
      ? response.data.top_5_productos.map((p: any, i: number) => ({
          id: String(p.id || i),
          name: p.name || p.producto || 'Producto',
          sku: p.sku || '',
          category: p.category || 'General',
          unit: p.unit || 'Und',
          salesAmount: Number(p.salesAmount || 0),
          unitsSold: Number(p.unitsSold ?? p.cantidad_vendida ?? 0)
        }))
      : [];
  } catch (err: any) {
    console.error('Error cargando métricas del dashboard:', err);
    toastStore.error('Error en Dashboard', err.response?.data?.error || 'No se pudieron cargar las métricas reales.');
  } finally {
    isLoading.value = false;
  }
}

watch([selectedBranch, selectedPeriod], () => {
  fetchMetrics();
});

onMounted(async () => {
  await branchStore.fetchBranches().catch(() => []);
  await fetchMetrics();
});

function resetFilters() {
  selectedBranch.value = 'all';
  selectedPeriod.value = 'week';
}
</script>
