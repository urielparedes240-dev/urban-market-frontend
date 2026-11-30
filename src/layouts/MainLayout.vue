<template>
  <div class="min-h-screen bg-slate-100 flex flex-col antialiased text-slate-800">
    <!-- BARRA SUPERIOR CORPORATIVA -->
    <header class="h-14 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between px-3 sm:px-4 sticky top-0 z-30 shadow-xs gap-2">
      <div class="flex items-center gap-2 sm:gap-3 min-w-0">
        <!-- Botón Toggle Sidebar (abre drawer en móvil, colapsa en desktop) -->
        <button
          type="button"
          @click="toggleSidebar"
          class="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 active:bg-slate-700 transition focus:outline-none shrink-0"
          title="Abrir / Colapsar Menú"
          aria-label="Abrir o colapsar menú lateral"
        >
          <Bars3Icon class="w-5 h-5" />
        </button>

        <!-- Brand Urba Market E.I.R.L -->
        <div class="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-retail-600 flex items-center justify-center font-black text-white text-sm sm:text-base shadow-sm shrink-0">
            UM
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-extrabold text-xs sm:text-sm text-white tracking-wide truncate">Urba Market E.I.R.L</span>
              <span class="hidden sm:inline-block text-[10px] font-bold bg-retail-950 text-retail-300 px-1.5 py-0.5 rounded border border-retail-800/60 shrink-0">
                ERP RETAIL
              </span>
            </div>
            <div class="hidden sm:flex text-[10px] text-slate-400 font-mono items-center gap-2">
              <span>RUC: 20601234567</span>
              <span>•</span>
              <span class="text-retail-400">Distribuidora & Retail</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Sede, Rol y Perfil -->
      <div class="flex items-center gap-2 sm:gap-3 shrink-0">
        <!-- Indicador de Sede -->
        <div class="hidden lg:flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 text-xs">
          <BuildingStorefrontIcon class="w-4 h-4 text-retail-400 shrink-0" />
          <span class="text-slate-400 text-[11px]">Sede:</span>
          <span class="font-bold text-white text-xs max-w-[160px] truncate">{{ authStore.userBranchName }}</span>
        </div>

        <!-- Badge de Rol Autenticado -->
        <div class="hidden md:flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
          <ShieldCheckIcon class="w-4 h-4 text-amber-400 shrink-0" />
          <span class="text-[11px] text-slate-300 hidden xl:inline">Rol:</span>
          <span class="text-white font-bold text-xs">
            {{ authStore.isAdmin ? 'Administrador' : 'Trabajador' }}
          </span>
        </div>

        <!-- Estado de Caja en Vivo para Trabajador -->
        <div v-if="authStore.isTrabajador" class="block">
          <span
            class="px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap"
            :class="posStore.isShiftOpen ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600' : 'bg-rose-950/90 text-rose-300 border-rose-600'"
          >
            <span class="w-2 h-2 rounded-full shrink-0" :class="posStore.isShiftOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'"></span>
            <span class="hidden xs:inline">{{ posStore.isShiftOpen ? 'Caja Abierta' : 'Caja Cerrada' }}</span>
            <span class="xs:hidden">{{ posStore.isShiftOpen ? 'Abierta' : 'Cerrada' }}</span>
          </span>
        </div>

        <!-- Usuario y Logout (Desktop) -->
        <div class="hidden md:flex items-center gap-2.5 pl-2 border-l border-slate-800">
          <div class="text-left text-xs leading-tight">
            <p class="font-extrabold text-white text-xs truncate max-w-[140px]">{{ authStore.currentUser?.name }}</p>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span v-if="authStore.currentUser?.dni" class="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-800 text-retail-400 border border-slate-700">
                DNI: {{ authStore.currentUser?.dni }}
              </span>
              <span class="text-[10px] text-slate-300 font-semibold hidden xl:inline">
                {{ authStore.currentUser?.roleTitle }}
              </span>
            </div>
          </div>

          <button
            type="button"
            @click="handleLogout"
            class="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-rose-600 active:bg-rose-700 rounded-lg border border-slate-700 hover:border-rose-500 transition-all cursor-pointer"
            title="Cerrar Sesión"
            aria-label="Cerrar sesión"
          >
            <ArrowRightOnRectangleIcon class="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- BACKDROP MÓVIL PARA EL DRAWER -->
    <div
      v-if="isMobileMenuOpen"
      @click="isMobileMenuOpen = false"
      class="fixed inset-0 top-14 bg-slate-900/60 backdrop-blur-xs z-30 md:hidden transition-opacity"
    />

    <!-- CUERPO CON SIDEBAR RESPONSIVE -->
    <div class="flex-1 flex relative min-w-0">
      <!-- SIDEBAR LATERAL (Drawer fijo en móvil, colapsable en desktop) -->
      <aside
        class="bg-white border-r border-slate-200 transition-all duration-200 flex flex-col justify-between shrink-0 shadow-lg md:shadow-xs fixed md:sticky top-14 left-0 h-[calc(100vh-3.5rem)] z-40 md:z-20 overflow-y-auto"
        :class="[
          isMobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full md:translate-x-0',
          isSidebarCollapsed ? 'md:w-16' : 'md:w-64'
        ]"
      >
        <div class="p-3 space-y-4">
          <!-- Banner de Perfil en Sidebar -->
          <div
            v-if="!isSidebarCollapsed || isMobileMenuOpen"
            class="p-3 rounded-xl border font-bold"
            :class="authStore.isAdmin ? 'bg-blue-50/70 border-blue-200 text-blue-900' : 'bg-retail-50/80 border-retail-200 text-retail-900'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider">
                {{ authStore.isAdmin ? 'Panel de Control Admin' : 'Terminal de Tienda' }}
              </span>
              <button
                type="button"
                @click="isMobileMenuOpen = false"
                class="md:hidden p-1 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 transition"
                aria-label="Cerrar menú"
              >
                <XMarkIcon class="w-4 h-4" />
              </button>
            </div>
            <p class="text-[11px] text-slate-600 mt-0.5 font-medium truncate">
              {{ authStore.isAdmin ? 'Supervisión de todas las sedes' : `Sede: ${authStore.userBranchName}` }}
            </p>
          </div>

          <!-- PANEL DE USUARIO EN MÓVIL -->
          <div
            class="md:hidden p-3.5 rounded-xl bg-slate-900 text-white border border-slate-800 space-y-3 shadow-md"
          >
            <div class="flex items-center justify-between border-b border-slate-800 pb-2">
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Perfil de Usuario
              </span>
              <span v-if="authStore.currentUser?.dni" class="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-800 text-retail-400 border border-slate-700">
                DNI: {{ authStore.currentUser?.dni }}
              </span>
            </div>

            <div class="space-y-1">
              <p class="font-bold text-sm text-white truncate">{{ authStore.currentUser?.name }}</p>
              <p class="text-[11px] text-slate-300 flex items-center gap-1.5 font-medium truncate">
                <span class="w-1.5 h-1.5 rounded-full bg-retail-400 shrink-0"></span>
                <span class="truncate">Sede: {{ authStore.userBranchName }}</span>
              </p>
            </div>

            <!-- Rol en Móvil -->
            <div class="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs">
              <ShieldCheckIcon class="w-4 h-4 text-amber-400 shrink-0" />
              <span class="text-slate-300">Rol:</span>
              <span class="text-white font-bold">
                {{ authStore.isAdmin ? 'Administrador' : 'Trabajador' }}
              </span>
            </div>

            <!-- Botón de Cerrar Sesión en Móvil -->
            <button
              type="button"
              @click="handleLogout"
              class="w-full mt-1.5 flex items-center justify-center gap-2 p-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs transition duration-150 shadow-sm cursor-pointer"
            >
              <ArrowRightOnRectangleIcon class="w-4 h-4 text-white" />
              <span>Cerrar Sesión</span>
            </button>
          </div>

          <!-- NAVEGACIÓN DINÁMICA: RUTA SEGÚN ROL -->
          <nav class="space-y-1">
            <!-- CASO A: MENÚ EXCLUSIVO PARA TRABAJADOR -->
            <template v-if="authStore.isTrabajador">
              <div v-if="!isSidebarCollapsed || isMobileMenuOpen" class="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Operaciones del Trabajador
              </div>

              <router-link
                to="/caja/apertura"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/caja/apertura') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Apertura / Cierre de Caja' : ''"
              >
                <BanknotesIcon class="w-5 h-5 shrink-0" :class="isActive('/caja/apertura') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Apertura / Cierre de Caja</span>
                <span
                  v-if="(!isSidebarCollapsed || isMobileMenuOpen) && !posStore.isShiftOpen"
                  class="ml-auto w-2 h-2 rounded-full bg-rose-500 shrink-0"
                  title="Caja cerrada"
                ></span>
              </router-link>

              <router-link
                to="/pos"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border relative"
                :class="[
                  isActive('/pos') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900',
                  !posStore.isShiftOpen ? 'opacity-85' : ''
                ]"
                :title="isSidebarCollapsed ? 'Punto de Venta (POS)' : ''"
              >
                <ShoppingCartIcon class="w-5 h-5 shrink-0" :class="isActive('/pos') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Punto de Venta (POS)</span>

                <span
                  v-if="(!isSidebarCollapsed || isMobileMenuOpen) && !posStore.isShiftOpen"
                  class="ml-auto px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1 shrink-0"
                >
                  <LockClosedIcon class="w-3 h-3" /> Bloqueado
                </span>
                <span
                  v-else-if="(!isSidebarCollapsed || isMobileMenuOpen) && posStore.isShiftOpen"
                  class="ml-auto px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0"
                >
                  Activo
                </span>
              </router-link>

              <div v-if="!isSidebarCollapsed || isMobileMenuOpen" class="px-2 pt-4 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Consultas
              </div>

              <router-link
                to="/inventario"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/inventario') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Catálogo & Precios' : ''"
              >
                <TagIcon class="w-5 h-5 shrink-0" :class="isActive('/inventario') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Precios y Stock de Sede</span>
              </router-link>
            </template>

            <!-- CASO B: MENÚ EXCLUSIVO PARA ADMINISTRADOR -->
            <template v-else>
              <div v-if="!isSidebarCollapsed || isMobileMenuOpen" class="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Módulos de Gestión Admin
              </div>

              <router-link
                to="/dashboard"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/dashboard') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Dashboard Global' : ''"
              >
                <ChartBarIcon class="w-5 h-5 shrink-0" :class="isActive('/dashboard') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Dashboard Global</span>
              </router-link>

              <router-link
                to="/inventario"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/inventario') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Inventario Multi-Sede' : ''"
              >
                <ArchiveBoxIcon class="w-5 h-5 shrink-0" :class="isActive('/inventario') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Inventario Multi-Sede</span>
              </router-link>

              <router-link
                to="/rrhh"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/rrhh') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'RRHH y Planillas' : ''"
              >
                <UserGroupIcon class="w-5 h-5 shrink-0" :class="isActive('/rrhh') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">RRHH y Planillas</span>
              </router-link>

              <router-link
                to="/contabilidad"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/contabilidad') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Contabilidad y SUNAT' : ''"
              >
                <DocumentTextIcon class="w-5 h-5 shrink-0" :class="isActive('/contabilidad') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Contabilidad y SUNAT</span>
              </router-link>

              <router-link
                to="/caja/apertura"
                @click="isMobileMenuOpen = false"
                class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border"
                :class="isActive('/caja/apertura') ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'text-slate-700 border-transparent hover:bg-slate-100 hover:border-slate-200 hover:text-slate-900'"
                :title="isSidebarCollapsed ? 'Auditoría de Cajas' : ''"
              >
                <ClipboardDocumentCheckIcon class="w-5 h-5 shrink-0" :class="isActive('/caja/apertura') ? 'text-retail-400' : 'text-slate-500'" />
                <span v-if="!isSidebarCollapsed || isMobileMenuOpen" class="truncate">Auditoría de Cajas</span>
              </router-link>
            </template>
          </nav>
        </div>

        <!-- Footer del Sidebar -->
        <div class="p-3 border-t border-slate-100 bg-slate-50 space-y-2">
          <div v-if="!isSidebarCollapsed || isMobileMenuOpen" class="text-[11px] text-slate-500 space-y-1">
            <div class="flex items-center justify-between">
              <span>Terminal:</span>
              <span class="font-mono font-bold text-slate-700">POS-01</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Servidor:</span>
              <span class="text-retail-600 font-bold">Online</span>
            </div>
          </div>
        </div>
      </aside>

      <!-- CONTENEDOR DE VISTAS PRINCIPALES -->
      <main class="flex-1 min-w-0 overflow-x-hidden p-3 sm:p-5 lg:p-6">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import { usePosStore } from '../stores/posStore';
import { useBranchStore } from '../stores/branchStore';
import {
  Bars3Icon,
  BuildingStorefrontIcon,
  ShieldCheckIcon,
  ArrowRightOnRectangleIcon,
  BanknotesIcon,
  ShoppingCartIcon,
  LockClosedIcon,
  TagIcon,
  ChartBarIcon,
  ArchiveBoxIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ClipboardDocumentCheckIcon,
  XMarkIcon
} from '@heroicons/vue/24/outline';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const posStore = usePosStore();
const branchStore = useBranchStore();

const isSidebarCollapsed = ref<boolean>(false);
const isMobileMenuOpen = ref<boolean>(false);

watch(() => route.fullPath, () => {
  isMobileMenuOpen.value = false;
});

function toggleSidebar() {
  if (window.innerWidth < 768) {
    isMobileMenuOpen.value = !isMobileMenuOpen.value;
  } else {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
  }
}

onMounted(async () => {
  if (authStore.isAuthenticated) {
    branchStore.fetchBranches().catch(() => {});
    if (!authStore.isAdmin && !posStore.shiftChecked) {
      await posStore.cargarTurnoActivo();
    }
  }
});

function isActive(path: string): boolean {
  return route.path.startsWith(path);
}

function handleLogout() {
  isMobileMenuOpen.value = false;
  posStore.resetState();
  branchStore.reset();
  authStore.logout();
  router.push('/login');
}
</script>
