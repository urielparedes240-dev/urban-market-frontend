<template>
  <div class="space-y-6">
    <!-- Header RRHH y Planillas -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-inner shrink-0">
          <UserGroupIcon class="w-6 h-6 text-retail-400" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Recursos Humanos, Planillas & Boletas</h1>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
              Gestión Laboral & AFP/EsSalud
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">
            Padrón real de colaboradores en Supabase, emisión de boletas electrónicas de pago y control de sedes.
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          @click="abrirNuevoColaborador"
          class="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:bg-black text-white font-bold px-3.5 py-2 rounded-lg text-xs shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-slate-950 cursor-pointer"
        >
          <UserPlusIcon class="w-4 h-4" />
          <span>+ Nuevo Colaborador</span>
        </button>
      </div>
    </div>

    <!-- Pestañas Principales -->
    <div class="flex border-b border-slate-200 gap-2 overflow-x-auto">
      <button
        type="button"
        @click="activeTab = 'workers'"
        class="pb-3 px-4 text-xs font-bold transition-all duration-200 border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none"
        :class="activeTab === 'workers' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'"
      >
        <UserGroupIcon class="w-4 h-4" />
        <span>Padrón de Colaboradores ({{ workers.length }})</span>
      </button>

      <button
        type="button"
        @click="activeTab = 'payslips'"
        class="pb-3 px-4 text-xs font-bold transition-all duration-200 border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none"
        :class="activeTab === 'payslips' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'"
      >
        <DocumentCheckIcon class="w-4 h-4" />
        <span>Planilla & Boletas Electrónicas ({{ payslips.length }})</span>
      </button>
    </div>

    <!-- TAB 1: PADRÓN DE COLABORADORES -->
    <div v-if="activeTab === 'workers'" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span class="text-xs font-semibold text-slate-500 uppercase">Trabajadores Activos</span>
          <p class="text-2xl font-bold text-slate-900 font-mono mt-1">{{ activeWorkersCount }} colaboradores</p>
          <span class="text-[11px] text-slate-400">{{ inactiveWorkersCount }} cesados / dados de baja</span>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span class="text-xs font-semibold text-slate-500 uppercase">Planilla Bruta Mensual</span>
          <p class="text-2xl font-bold text-emerald-700 font-mono mt-1">S/ {{ totalGrossPayroll.toFixed(2) }}</p>
          <span class="text-[11px] text-emerald-600">Sueldos básicos + Asig. familiar</span>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span class="text-xs font-semibold text-purple-700 uppercase">Aporte Empleador EsSalud (9%)</span>
          <p class="text-2xl font-bold text-purple-700 font-mono mt-1">S/ {{ totalEssaludAporte.toFixed(2) }}</p>
          <span class="text-[11px] text-purple-600 font-medium">Prestaciones de salud Ley 26790</span>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span class="text-xs font-semibold text-blue-700 uppercase">Retención AFP / ONP</span>
          <p class="text-2xl font-bold text-blue-700 font-mono mt-1">S/ {{ totalRetencionesAfp.toFixed(2) }}</p>
          <span class="text-[11px] text-blue-600 font-medium">Aportes a fondo de jubilación</span>
        </div>
      </div>

      <!-- Tabla de Trabajadores -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div class="flex flex-wrap items-center gap-3 flex-1">
            <div class="relative w-full sm:w-auto sm:min-w-[240px]">
              <input
                v-model="workerSearchQuery"
                type="text"
                placeholder="Buscar por DNI, nombre o cargo..."
                class="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-slate-400 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-retail-500 focus:outline-none transition duration-150"
              />
              <MagnifyingGlassIcon class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <select
              v-model="workerBranchFilter"
              class="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs text-slate-700 py-2 px-3 focus:ring-2 focus:ring-retail-500 focus:outline-none transition duration-150 cursor-pointer font-medium"
            >
              <option value="all">Todas las Sedes</option>
              <option v-for="b in branchStore.branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </div>

          <div class="text-xs text-slate-500">
            Mostrando <strong>{{ filteredWorkers.length }}</strong> de <strong>{{ workers.length }}</strong> colaboradores
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left border-collapse">
            <thead class="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th class="py-2.5 px-3">Colaborador / DNI</th>
                <th class="py-2.5 px-3">Cargo & Turno</th>
                <th class="py-2.5 px-3">Sede Asignada</th>
                <th class="py-2.5 px-3">Previsión (AFP/ONP)</th>
                <th class="py-2.5 px-3 text-right">Sueldo Básico</th>
                <th class="py-2.5 px-3 text-right">Asig. Fam.</th>
                <th class="py-2.5 px-3 text-right">EsSalud 9%</th>
                <th class="py-2.5 px-3 text-center">Estado</th>
                <th class="py-2.5 px-3 text-center min-w-[140px]">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700">
              <tr v-if="isLoading && workers.length === 0">
                <td colspan="9" class="py-8 text-center text-slate-400">
                  Cargando padrón de personal desde el servidor...
                </td>
              </tr>
              <tr v-else-if="filteredWorkers.length === 0">
                <td colspan="9" class="py-8 text-center text-slate-400">
                  No se encontraron colaboradores con los filtros actuales.
                </td>
              </tr>
              <tr
                v-for="w in filteredWorkers"
                :key="w.id"
                class="hover:bg-slate-50/80 transition"
                :class="w.status === 'Cesado' ? 'bg-slate-50/70 opacity-70' : ''"
              >
                <td class="py-3 px-3">
                  <span class="font-bold text-slate-900">{{ w.fullName }}</span>
                  <div class="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono mt-0.5">
                    <span>DNI: {{ w.dni }}</span>
                    <span v-if="w.phone">• {{ w.phone }}</span>
                  </div>
                </td>

                <td class="py-3 px-3">
                  <span class="font-medium text-slate-800">{{ w.jobTitle }}</span>
                  <span class="block text-[10px] text-slate-500 capitalize">Turno: {{ w.shift }}</span>
                </td>

                <td class="py-3 px-3">
                  <span class="font-semibold text-slate-800">{{ branchStore.getBranchName(w.branchId) }}</span>
                </td>

                <td class="py-3 px-3">
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-bold"
                    :class="w.pensionSystem === 'ONP' ? 'bg-blue-50 text-blue-800 border border-blue-200' : 'bg-purple-50 text-purple-800 border border-purple-200'"
                  >
                    {{ w.pensionSystem }}
                  </span>
                  <p v-if="w.cuspp" class="text-[9px] text-slate-400 font-mono mt-0.5">CUSPP: {{ w.cuspp }}</p>
                </td>

                <td class="py-3 px-3 text-right font-mono font-bold text-slate-900">
                  S/ {{ w.salary.toFixed(2) }}
                </td>

                <td class="py-3 px-3 text-right font-mono">
                  <span v-if="w.hasFamilyAllowance" class="text-emerald-700 font-semibold">+S/ 102.50</span>
                  <span v-else class="text-slate-400">-</span>
                </td>

                <td class="py-3 px-3 text-right font-mono text-purple-700 font-medium">
                  S/ {{ ((w.salary + (w.hasFamilyAllowance ? 102.50 : 0)) * 0.09).toFixed(2) }}
                </td>

                <td class="py-3 px-3 text-center whitespace-nowrap">
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                    :class="w.status === 'Activo' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-700 border border-slate-300'"
                  >
                    {{ w.status }}
                  </span>
                </td>

                <td class="py-3 px-3 text-center whitespace-nowrap">
                  <div class="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      @click="abrirModalReasignar(w)"
                      class="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border-2 border-emerald-300 hover:border-emerald-600 shadow-xs transition-all active:scale-95 cursor-pointer font-bold flex items-center justify-center"
                      title="Reasignar Sede"
                    >
                      <ArrowsRightLeftIcon class="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      @click="abrirModalEditar(w)"
                      class="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-800 hover:text-white border-2 border-blue-300 hover:border-blue-600 shadow-xs transition-all active:scale-95 cursor-pointer font-bold flex items-center justify-center"
                      title="Editar Colaborador"
                    >
                      <PencilSquareIcon class="w-4 h-4" />
                    </button>

                    <button
                      v-if="w.status !== 'Cesado'"
                      type="button"
                      @click="abrirModalBaja(w)"
                      class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-800 hover:text-white border-2 border-rose-300 hover:border-rose-600 shadow-xs transition-all active:scale-95 cursor-pointer font-bold flex items-center justify-center"
                      title="Dar de Baja"
                    >
                      <NoSymbolIcon class="w-4 h-4" />
                    </button>
                    <button
                      v-else
                      type="button"
                      @click="reactivarTrabajador(w)"
                      class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-900 text-slate-800 hover:text-white border-2 border-slate-300 hover:border-slate-900 shadow-xs transition-all active:scale-95 cursor-pointer font-bold flex items-center justify-center"
                      title="Reactivar Colaborador"
                    >
                      <CheckBadgeIcon class="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      @click="generarBoletaTrabajador(w)"
                      :disabled="isSubmitting"
                      class="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-600 text-purple-800 hover:text-white border-2 border-purple-300 hover:border-purple-600 shadow-xs transition-all active:scale-95 cursor-pointer font-bold flex items-center justify-center disabled:opacity-50"
                      title="Generar Boleta de Pago"
                    >
                      <DocumentCheckIcon class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 2: PLANILLA MENSUAL Y BOLETAS ELECTRÓNICAS -->
    <div v-else class="space-y-4">
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 class="text-sm font-bold text-slate-900">Boletas Electrónicas de Pago Emitidas</h2>
            <p class="text-xs text-slate-500">Período seleccionado: <strong>{{ selectedPeriod }}</strong> • Régimen Laboral D.L. 728</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input
              type="month"
              v-model="selectedPeriod"
              class="bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-800 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="button"
              @click="emitirTodasLasBoletas"
              :disabled="isSubmitting"
              class="inline-flex items-center gap-1.5 bg-purple-700 hover:bg-purple-800 active:bg-purple-900 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-lg text-xs shadow-sm transition-all duration-200 cursor-pointer"
            >
              <CheckBadgeIcon class="w-4 h-4" />
              <span>Emitir Planilla ({{ selectedPeriod }})</span>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left border-collapse">
            <thead class="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th class="py-2.5 px-3">Código Boleta</th>
                <th class="py-2.5 px-3">Período</th>
                <th class="py-2.5 px-3">Colaborador / DNI</th>
                <th class="py-2.5 px-3">Sede</th>
                <th class="py-2.5 px-3">Régimen Pensión</th>
                <th class="py-2.5 px-3 text-right">Básico + Asig</th>
                <th class="py-2.5 px-3 text-right text-rose-700">Desc. AFP/ONP</th>
                <th class="py-2.5 px-3 text-right text-purple-700">EsSalud 9%</th>
                <th class="py-2.5 px-3 text-right font-bold text-slate-900">Neto a Cobrar</th>
                <th class="py-2.5 px-3 text-center">Estado</th>
                <th class="py-2.5 px-3 text-center">Boleta Oficial</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700">
              <tr v-if="payslips.length === 0">
                <td colspan="11" class="py-8 text-center text-slate-400">
                  No hay boletas emitidas aún en PostgreSQL.
                </td>
              </tr>
              <tr v-for="bp in payslips" :key="bp.id" class="hover:bg-slate-50/80 transition">
                <td class="py-3 px-3 font-mono font-bold text-slate-900">{{ bp.code }}</td>
                <td class="py-3 px-3 font-mono text-slate-600">{{ bp.period }}</td>
                <td class="py-3 px-3">
                  <span class="font-bold text-slate-900">{{ bp.workerName }}</span>
                  <span class="block text-[10px] text-slate-400 font-mono">DNI: {{ bp.dni }}</span>
                </td>
                <td class="py-3 px-3">{{ bp.branchName }}</td>
                <td class="py-3 px-3">
                  <span class="font-semibold">{{ bp.pensionSystem }}</span>
                  <p class="text-[10px] text-slate-400">({{ bp.pensionRate }}%)</p>
                </td>
                <td class="py-3 px-3 text-right font-mono">S/ {{ bp.grossIncome.toFixed(2) }}</td>
                <td class="py-3 px-3 text-right font-mono font-semibold text-rose-700">- S/ {{ bp.pensionDiscount.toFixed(2) }}</td>
                <td class="py-3 px-3 text-right font-mono text-purple-700">S/ {{ bp.essaludContribution.toFixed(2) }}</td>
                <td class="py-3 px-3 text-right font-mono font-bold text-sm text-retail-800">S/ {{ bp.netPay.toFixed(2) }}</td>
                <td class="py-3 px-3 text-center">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {{ bp.status.toUpperCase() }}
                  </span>
                </td>
                <td class="py-3 px-3 text-center">
                  <button
                    type="button"
                    @click="verBoletaOficial(bp)"
                    class="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold px-2.5 py-1 rounded-md transition duration-200 text-[11px] cursor-pointer shadow-xs"
                  >
                    <EyeIcon class="w-3.5 h-3.5 text-white" />
                    <span>Ver Boleta</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- MODAL 1: REASIGNACIÓN DE SEDE -->
    <div v-if="showReassignModal && workerToReassign" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <ArrowsRightLeftIcon class="w-5 h-5 text-retail-600" />
            <h3 class="font-bold text-sm text-slate-900">Reasignar Sede de Trabajo</h3>
          </div>
          <button @click="showReassignModal = false" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="confirmarReasignacionSede" class="space-y-3.5">
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span class="text-slate-500 block text-[11px]">Colaborador:</span>
            <span class="font-bold text-sm text-slate-900">{{ workerToReassign.fullName }}</span>
            <p class="text-[11px] text-slate-500 font-mono">DNI: {{ workerToReassign.dni }} • {{ workerToReassign.jobTitle }}</p>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Sede Actual</label>
            <div class="p-2 bg-slate-100 rounded-lg text-slate-700 font-medium">
              {{ branchStore.getBranchName(workerToReassign.branchId) }}
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Nueva Sede de Destino *</label>
            <select v-model="reassignForm.newBranchId" class="w-full p-2 border border-slate-300 rounded-lg font-semibold text-slate-800" required>
              <option
                v-for="b in branchStore.branches"
                :key="b.id"
                :value="b.id"
                :disabled="b.id === workerToReassign.branchId"
              >
                {{ b.name }} ({{ b.district }})
              </option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Fecha Efectiva del Traslado *</label>
            <input type="date" v-model="reassignForm.effectiveDate" class="w-full p-2 border border-slate-300 rounded-lg font-mono" required />
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Motivo de Reasignación *</label>
            <input
              type="text"
              v-model="reassignForm.reason"
              placeholder="Ej: Cobertura por incremento de demanda"
              class="w-full p-2 border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              @click="showReassignModal = false"
              class="px-4 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg cursor-pointer transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-4 py-2 font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg shadow-sm cursor-pointer transition"
            >
              Confirmar Reasignación
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 2: EDICIÓN DE DATOS DEL TRABAJADOR -->
    <div v-if="showEditWorkerModal && editingWorker" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <PencilSquareIcon class="w-5 h-5 text-blue-600" />
            <h3 class="font-bold text-sm text-slate-900">Editar Colaborador: {{ editingWorker.fullName }}</h3>
          </div>
          <button @click="showEditWorkerModal = false" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="guardarEdicionTrabajador" class="space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Nombres y Apellidos *</label>
              <input type="text" v-model="editWorkerForm.fullName" class="w-full p-2 border border-slate-300 rounded-lg" required />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Cargo Laboral *</label>
              <input type="text" v-model="editWorkerForm.jobTitle" class="w-full p-2 border border-slate-300 rounded-lg font-semibold text-slate-800" required />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">DNI (8 dígitos) *</label>
              <input type="text" maxlength="8" v-model="editWorkerForm.dni" class="w-full p-2 border border-slate-300 rounded-lg font-mono" required />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Correo Electrónico</label>
              <input type="email" v-model="editWorkerForm.email" class="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Turno Habitual</label>
              <select v-model="editWorkerForm.shift" class="w-full p-2 border border-slate-300 rounded-lg" required>
                <option value="mañana">Mañana</option>
                <option value="tarde">Tarde</option>
                <option value="noche">Noche</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Sueldo Básico (S/.) *</label>
              <input type="number" step="50" min="0" v-model.number="editWorkerForm.salary" class="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900" required />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Sistema de Pensiones *</label>
              <select v-model="editWorkerForm.pensionSystem" class="w-full p-2 border border-slate-300 rounded-lg font-semibold" required>
                <option value="AFP Integra">AFP Integra (~12.85%)</option>
                <option value="AFP Prima">AFP Prima (~12.85%)</option>
                <option value="AFP Habitat">AFP Habitat (~12.85%)</option>
                <option value="AFP Profuturo">AFP Profuturo (~12.85%)</option>
                <option value="ONP">ONP (13.00%)</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Código CUSPP (Si es AFP)</label>
              <input type="text" v-model="editWorkerForm.cuspp" class="w-full p-2 border border-slate-300 rounded-lg font-mono" placeholder="Ej: 541280JQC92" />
            </div>
            <div class="flex items-center gap-2 pt-2 sm:pt-6">
              <input type="checkbox" id="editFamilyCheck" v-model="editWorkerForm.hasFamilyAllowance" class="rounded text-retail-600 focus:ring-retail-500" />
              <label for="editFamilyCheck" class="font-medium text-slate-800 cursor-pointer">
                Tiene Asignación Familiar (+S/ 102.50)
              </label>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              @click="showEditWorkerModal = false"
              class="px-4 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg cursor-pointer transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-4 py-2 font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg shadow-sm cursor-pointer transition"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 3: DAR DE BAJA COLABORADOR -->
    <div v-if="showDeactivateWorkerModal && workerToDeactivate" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
        <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
          <div class="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <NoSymbolIcon class="w-6 h-6" />
          </div>
          <div>
            <h3 class="font-bold text-sm text-slate-900">Dar de Baja / Cese de Colaborador</h3>
            <p class="text-[11px] text-slate-500">{{ workerToDeactivate.fullName }} ({{ workerToDeactivate.dni }})</p>
          </div>
        </div>

        <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2 text-rose-900">
          <p class="font-bold">Política Legal y Auditoría Laboral:</p>
          <p class="text-[11px] leading-relaxed">
            El colaborador <strong>NO se borrará</strong> de PostgreSQL para mantener el historial de boletas y turnos. Su estado pasará a <strong>CESADO</strong> y su cuenta de usuario (si está vinculada) quedará bloqueada.
          </p>
        </div>

        <div>
          <label class="block font-semibold text-slate-700 mb-1">Fecha de Cese Laboral *</label>
          <input type="date" v-model="deactivateWorkerForm.date" class="w-full p-2 border border-slate-300 rounded-lg font-mono" required />
        </div>

        <div>
          <label class="block font-semibold text-slate-700 mb-1">Motivo del Cese *</label>
          <select v-model="deactivateWorkerForm.reason" class="w-full p-2 border border-slate-300 rounded-lg" required>
            <option value="Renuncia voluntaria">Renuncia voluntaria del trabajador</option>
            <option value="Término de contrato">Vencimiento / Término de contrato</option>
            <option value="Mutuo disenso">Acuerdo mutuo de desvinculación</option>
            <option value="Despido justificado">Despido por causal laboral justificada</option>
          </select>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="showDeactivateWorkerModal = false"
            class="px-4 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg cursor-pointer transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="confirmarBajaTrabajador"
            :disabled="isSubmitting"
            class="px-4 py-2 font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg shadow-sm cursor-pointer transition"
          >
            Confirmar Baja de Trabajador
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 4: NUEVO COLABORADOR -->
    <div v-if="showNewWorkerModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <UserPlusIcon class="w-5 h-5 text-retail-600" />
            <h3 class="font-bold text-sm text-slate-900">Registrar Alta de Colaborador (Planilla)</h3>
          </div>
          <button @click="showNewWorkerModal = false" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="guardarNuevoColaborador" class="space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Nombres y Apellidos *</label>
              <input type="text" v-model="newWorkerForm.fullName" class="w-full p-2 border border-slate-300 rounded-lg" required />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Cargo *</label>
              <input type="text" v-model="newWorkerForm.jobTitle" class="w-full p-2 border border-slate-300 rounded-lg font-semibold text-slate-800" placeholder="Ej: Cajero Operativo" required />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">DNI (8 dígitos) *</label>
              <input type="text" maxlength="8" v-model="newWorkerForm.dni" class="w-full p-2 border border-slate-300 rounded-lg font-mono" required />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Correo Corporativo</label>
              <input type="email" v-model="newWorkerForm.email" class="w-full p-2 border border-slate-300 rounded-lg" placeholder="nombre@urbamarket.pe" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Turno</label>
              <select v-model="newWorkerForm.shift" class="w-full p-2 border border-slate-300 rounded-lg" required>
                <option value="mañana">Mañana</option>
                <option value="tarde">Tarde</option>
                <option value="noche">Noche</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Sede de Asignación *</label>
              <select v-model="newWorkerForm.branchId" class="w-full p-2 border border-slate-300 rounded-lg font-semibold" required>
                <option v-for="b in branchStore.branches" :key="b.id" :value="b.id">
                  {{ b.name }} ({{ b.district }})
                </option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Sueldo Básico (S/.) *</label>
              <input type="number" step="50" min="0" v-model.number="newWorkerForm.salary" class="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900" required />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Régimen Pensionario *</label>
              <select v-model="newWorkerForm.pensionSystem" class="w-full p-2 border border-slate-300 rounded-lg font-semibold" required>
                <option value="AFP Integra">AFP Integra (~12.85%)</option>
                <option value="AFP Prima">AFP Prima (~12.85%)</option>
                <option value="AFP Habitat">AFP Habitat (~12.85%)</option>
                <option value="AFP Profuturo">AFP Profuturo (~12.85%)</option>
                <option value="ONP">ONP (13.00%)</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">CUSPP (Si es AFP)</label>
              <input type="text" v-model="newWorkerForm.cuspp" class="w-full p-2 border border-slate-300 rounded-lg font-mono" placeholder="541280ABC99" />
            </div>
          </div>

          <div class="flex items-center gap-2">
            <input type="checkbox" id="newFamCheck" v-model="newWorkerForm.hasFamilyAllowance" class="rounded text-retail-600 focus:ring-retail-500" />
            <label for="newFamCheck" class="font-medium text-slate-800 cursor-pointer">
              Corresponde Asignación Familiar (+S/ 102.50)
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              @click="showNewWorkerModal = false"
              class="px-4 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg cursor-pointer transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-4 py-2 font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg shadow-sm cursor-pointer transition"
            >
              Registrar en Planilla
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 5: VISOR OFICIAL DE BOLETA ELECTRÓNICA DE PAGO -->
    <div v-if="showPayslipModal && selectedPayslip" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="bg-white rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div class="flex items-center gap-2">
            <DocumentCheckIcon class="w-5 h-5 text-purple-700" />
            <div>
              <h3 class="font-bold text-sm text-slate-900">Boleta Electrónica de Pago Oficial</h3>
              <p class="text-[10px] text-slate-500">Período: {{ selectedPayslip.period }} • {{ selectedPayslip.code }}</p>
            </div>
          </div>
          <button @click="showPayslipModal = false" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="border border-slate-300 rounded-xl p-4 sm:p-6 bg-white space-y-4 font-mono text-[11px] shadow-inner">
          <div class="flex flex-col sm:flex-row justify-between gap-3 border-b border-slate-300 pb-3">
            <div>
              <p class="font-bold text-sm text-slate-900">Urba Market E.I.R.L</p>
              <p class="text-[10px] text-slate-500">RUC: 20601234567 • AV. LARCO 450, MIRAFLORES</p>
              <p class="text-[10px] text-slate-500">SUCURSAL: {{ selectedPayslip.branchName.toUpperCase() }}</p>
            </div>
            <div class="sm:text-right">
              <span class="font-bold text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                BOLETA DE PAGO
              </span>
              <p class="text-[10px] text-slate-500 mt-1">PERÍODO: {{ selectedPayslip.period }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded border border-slate-200 text-[10px]">
            <div><span>TRABAJADOR: </span><strong class="text-slate-900">{{ selectedPayslip.workerName }}</strong></div>
            <div><span>DOCUMENTO: </span><strong>DNI {{ selectedPayslip.dni }}</strong></div>
            <div><span>CARGO: </span><strong>{{ selectedPayslip.jobTitle }}</strong></div>
            <div><span>FECHA EMISIÓN: </span><strong>{{ selectedPayslip.issueDate }}</strong></div>
            <div><span>SISTEMA PREVISIONAL: </span><strong class="text-purple-800">{{ selectedPayslip.pensionSystem }}</strong></div>
            <div><span>CUSPP / AFILIACIÓN: </span><strong>{{ selectedPayslip.cuspp || 'N/A' }}</strong></div>
            <div><span>DÍAS LABORADOS: </span><strong>{{ selectedPayslip.daysWorked }} DÍAS</strong></div>
            <div><span>CONDICIÓN: </span><strong class="text-emerald-700">PLANILLA CONTINUA</strong></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 border border-slate-200 rounded-lg overflow-hidden">
            <div class="p-3 bg-white space-y-2 md:border-r border-slate-200">
              <span class="font-bold text-slate-900 text-xs block border-b pb-1 text-center bg-slate-50">
                1. INGRESOS
              </span>
              <div class="space-y-1 text-[10px]">
                <div class="flex justify-between">
                  <span>Sueldo Básico:</span>
                  <span class="font-bold">S/ {{ selectedPayslip.basicSalary.toFixed(2) }}</span>
                </div>
                <div class="flex justify-between" v-if="selectedPayslip.familyAllowance > 0">
                  <span>Asig. Familiar (Ley):</span>
                  <span class="font-bold text-emerald-700">+ S/ {{ selectedPayslip.familyAllowance.toFixed(2) }}</span>
                </div>
              </div>
              <div class="border-t border-slate-200 pt-1 flex justify-between font-bold text-xs text-slate-900">
                <span>TOTAL BRUTO:</span>
                <span>S/ {{ selectedPayslip.grossIncome.toFixed(2) }}</span>
              </div>
            </div>

            <div class="p-3 bg-white space-y-2 md:border-r border-slate-200">
              <span class="font-bold text-xs block border-b pb-1 text-center bg-rose-50 text-rose-800">
                2. DESCUENTOS
              </span>
              <div class="space-y-1 text-[10px]">
                <div class="flex justify-between text-rose-800">
                  <span>{{ selectedPayslip.pensionSystem }} ({{ selectedPayslip.pensionRate }}%):</span>
                  <span class="font-bold">- S/ {{ selectedPayslip.pensionDiscount.toFixed(2) }}</span>
                </div>
                <div class="flex justify-between text-slate-500">
                  <span>Impuesto 5ta Cat.:</span>
                  <span>S/ {{ selectedPayslip.incomeTax5ta.toFixed(2) }}</span>
                </div>
              </div>
              <div class="border-t border-slate-200 pt-1 flex justify-between font-bold text-xs text-rose-800">
                <span>TOTAL DESCUENTOS:</span>
                <span>- S/ {{ selectedPayslip.totalDiscounts.toFixed(2) }}</span>
              </div>
            </div>

            <div class="p-3 bg-white space-y-2">
              <span class="font-bold text-xs block border-b pb-1 text-center bg-purple-50 text-purple-800">
                3. APORTES EMPLEADOR
              </span>
              <div class="space-y-1 text-[10px]">
                <div class="flex justify-between text-purple-900">
                  <span>EsSalud (9%):</span>
                  <span class="font-bold">S/ {{ selectedPayslip.essaludContribution.toFixed(2) }}</span>
                </div>
              </div>
              <div class="border-t border-slate-200 pt-1 flex justify-between font-bold text-xs text-purple-800">
                <span>TOTAL APORTE:</span>
                <span>S/ {{ selectedPayslip.essaludContribution.toFixed(2) }}</span>
              </div>
            </div>
          </div>

          <div class="bg-emerald-50 border border-emerald-300 p-3 rounded-xl flex items-center justify-between">
            <div>
              <span class="text-xs font-bold text-emerald-950 uppercase">NETO A PAGAR AL TRABAJADOR:</span>
              <p class="text-[10px] text-emerald-700">Abonado mediante cuenta sueldo</p>
            </div>
            <div class="text-xl font-black font-mono text-emerald-800">
              S/ {{ selectedPayslip.netPay.toFixed(2) }}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-8 pt-6 text-center text-[10px] border-t border-slate-200">
            <div class="space-y-1">
              <div class="w-32 sm:w-40 border-b border-slate-400 mx-auto"></div>
              <p class="font-bold">Urba Market E.I.R.L</p>
              <p class="text-slate-400">Firma Electrónica Empleador</p>
            </div>
            <div class="space-y-1">
              <div class="w-32 sm:w-40 border-b border-slate-400 mx-auto"></div>
              <p class="font-bold">{{ selectedPayslip.workerName }}</p>
              <p class="text-slate-400">DNI: {{ selectedPayslip.dni }} • Conformidad</p>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="showPayslipModal = false"
            class="px-4 py-2 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 rounded-lg text-xs cursor-pointer transition"
          >
            Cerrar Visor
          </button>
          <button
            type="button"
            @click="imprimirBoleta"
            class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition"
          >
            <PrinterIcon class="w-4 h-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL DE DOBLE VERIFICACIÓN -->
    <ConfirmDialog
      v-model="showConfirmModal"
      :titulo="confirmTitle"
      :mensaje="confirmMessage"
      :tipo="confirmType"
      :confirmText="confirmButtonText"
      @confirm="handleConfirmExecution"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useBranchStore } from '../stores/branchStore';
import { useToastStore } from '../stores/toastStore';
import ConfirmDialog from '../components/common/ConfirmDialog.vue';
import apiClient from '../services/api';
import type { RetailWorker, WorkerPayslip, ShiftTurn, PensionSystemType } from '../types';
import {
  UserGroupIcon,
  UserPlusIcon,
  DocumentCheckIcon,
  CheckBadgeIcon,
  MagnifyingGlassIcon,
  ArrowsRightLeftIcon,
  PencilSquareIcon,
  NoSymbolIcon,
  EyeIcon,
  PrinterIcon,
  XMarkIcon
} from '@heroicons/vue/24/outline';

const branchStore = useBranchStore();
const toastStore = useToastStore();

const activeTab = ref<'workers' | 'payslips'>('workers');
const workerSearchQuery = ref<string>('');
const workerBranchFilter = ref<string>('all');
const selectedPeriod = ref<string>(new Date().toISOString().slice(0, 7));
const isLoading = ref<boolean>(false);
const isSubmitting = ref<boolean>(false);

const workers = ref<RetailWorker[]>([]);
const payslips = ref<WorkerPayslip[]>([]);

// Modales operativos
const showReassignModal = ref<boolean>(false);
const showEditWorkerModal = ref<boolean>(false);
const showDeactivateWorkerModal = ref<boolean>(false);
const showNewWorkerModal = ref<boolean>(false);
const showPayslipModal = ref<boolean>(false);

// Modal extra de Doble Verificación
const showConfirmModal = ref<boolean>(false);
const confirmTitle = ref<string>('');
const confirmMessage = ref<string>('');
const confirmType = ref<'primary' | 'warning' | 'danger'>('primary');
const confirmButtonText = ref<string>('Sí, estoy seguro');
let pendingActionCallback: (() => Promise<void> | void) | null = null;

function requestConfirmation(options: {
  title: string;
  message?: string;
  type?: 'primary' | 'warning' | 'danger';
  confirmText?: string;
  onConfirm: () => Promise<void> | void;
}) {
  confirmTitle.value = options.title;
  confirmMessage.value = options.message || 'Por favor verifica la información antes de continuar.';
  confirmType.value = options.type || 'primary';
  confirmButtonText.value = options.confirmText || 'Sí, estoy seguro';
  pendingActionCallback = options.onConfirm;
  showConfirmModal.value = true;
}

async function handleConfirmExecution() {
  if (!pendingActionCallback) return;
  const cb = pendingActionCallback;
  pendingActionCallback = null;
  isSubmitting.value = true;
  try {
    await cb();
  } finally {
    isSubmitting.value = false;
  }
}

function formatShift(shift?: string | null): ShiftTurn {
  if (shift === 'tarde') return 'tarde';
  if (shift === 'noche') return 'noche';
  return 'mañana';
}

function mapBackendWorker(w: any): RetailWorker {
  return {
    id: String(w.id),
    dni: w.dni,
    fullName: w.full_name,
    email: w.email || w.user?.email || '',
    phone: w.user?.phone || '',
    role: w.user?.role === 'admin' ? 'admin' : 'trabajador',
    jobTitle: w.job_title || 'Cajero Operativo',
    branchId: w.branch_id ? String(w.branch_id) : '',
    shift: formatShift(w.shift),
    salary: Number(w.salary || 0),
    hireDate: new Date().toISOString().substring(0, 10),
    status: w.status === false ? 'Cesado' : 'Activo',
    pensionSystem: (w.pension_system || 'AFP Integra') as PensionSystemType,
    cuspp: w.cuspp || undefined,
    hasFamilyAllowance: Boolean(w.has_family_allowance)
  };
}

function mapBackendPayslip(p: any): WorkerPayslip {
  return {
    id: String(p.id),
    code: p.code,
    workerId: String(p.worker_id),
    workerName: p.worker_name || `Trabajador #${p.worker_id}`,
    dni: p.dni || '',
    jobTitle: p.job_title || 'Trabajador',
    branchName: p.branch_name || 'Corporativo',
    period: p.period,
    hireDate: '',
    pensionSystem: (p.pension_system || 'AFP Integra') as PensionSystemType,
    cuspp: p.cuspp || 'N/A',
    daysWorked: 30,
    basicSalary: Number(p.basic_salary || 0),
    familyAllowance: Number(p.family_allowance || 0),
    overtimeHours: 0,
    overtimeAmount: 0,
    grossIncome: Number(p.gross_income || 0),
    pensionDiscount: Number(p.pension_discount || 0),
    pensionRate: Number(p.pension_rate || 12.85),
    incomeTax5ta: 0,
    otherDiscounts: 0,
    totalDiscounts: Number(p.pension_discount || 0),
    netPay: Number(p.net_pay || 0),
    essaludContribution: Number(p.essalud_contribution || 0),
    status: String(p.status || 'emitida').toLowerCase() === 'pagada' ? 'pagada' : 'emitida',
    issueDate: p.issue_date ? String(p.issue_date).substring(0, 10) : '',
    signedElectronic: true
  };
}

async function fetchWorkers() {
  const res = await apiClient.get('rrhh/personal', { params: { includeInactive: true } });
  const list = Array.isArray(res.data) ? res.data : res.data.workers || [];
  workers.value = list.map(mapBackendWorker);
}

async function fetchPayslips() {
  const res = await apiClient.get('rrhh/boletas');
  const list = Array.isArray(res.data) ? res.data : res.data.boletas || [];
  payslips.value = list.map(mapBackendPayslip);
}

onMounted(async () => {
  isLoading.value = true;
  try {
    await Promise.all([
      branchStore.fetchBranches(),
      fetchWorkers(),
      fetchPayslips()
    ]);
  } catch (err: any) {
    toastStore.error('Error RRHH', err.response?.data?.error || 'No se pudieron cargar los datos de personal.');
  } finally {
    isLoading.value = false;
  }
});

// Selecciones para modales
const workerToReassign = ref<RetailWorker | null>(null);
const reassignForm = ref({
  newBranchId: '',
  effectiveDate: new Date().toISOString().substring(0, 10),
  reason: ''
});

const editingWorker = ref<RetailWorker | null>(null);
const editWorkerForm = ref<any>({});

const workerToDeactivate = ref<RetailWorker | null>(null);
const deactivateWorkerForm = ref({
  date: new Date().toISOString().substring(0, 10),
  reason: 'Renuncia voluntaria'
});

const selectedPayslip = ref<WorkerPayslip | null>(null);

const newWorkerForm = ref<{
  fullName: string;
  dni: string;
  email: string;
  jobTitle: string;
  branchId: string;
  shift: ShiftTurn;
  salary: number;
  pensionSystem: PensionSystemType;
  cuspp: string;
  hasFamilyAllowance: boolean;
}>({
  fullName: '',
  dni: '',
  email: '',
  jobTitle: 'Cajero Operativo',
  branchId: '',
  shift: 'mañana',
  salary: 1450.00,
  pensionSystem: 'AFP Integra',
  cuspp: '',
  hasFamilyAllowance: false
});

// Cálculos de resumen
const activeWorkersCount = computed(() => workers.value.filter(w => w.status === 'Activo').length);
const inactiveWorkersCount = computed(() => workers.value.filter(w => w.status === 'Cesado').length);

const totalGrossPayroll = computed(() => {
  return workers.value
    .filter(w => w.status === 'Activo')
    .reduce((sum, w) => sum + w.salary + (w.hasFamilyAllowance ? 102.50 : 0), 0);
});

const totalEssaludAporte = computed(() => Number((totalGrossPayroll.value * 0.09).toFixed(2)));
const totalRetencionesAfp = computed(() => {
  return Number(
    workers.value
      .filter(w => w.status === 'Activo')
      .reduce((sum, w) => {
        const gross = w.salary + (w.hasFamilyAllowance ? 102.50 : 0);
        const rate = w.pensionSystem === 'ONP' ? 0.13 : 0.1285;
        return sum + gross * rate;
      }, 0)
      .toFixed(2)
  );
});

const filteredWorkers = computed(() => {
  return workers.value.filter(w => {
    const matchBranch = workerBranchFilter.value === 'all' || String(w.branchId) === String(workerBranchFilter.value);
    const query = workerSearchQuery.value.toLowerCase().trim();
    if (!query) return matchBranch;

    const matchQuery =
      w.fullName.toLowerCase().includes(query) ||
      w.dni.includes(query) ||
      w.jobTitle.toLowerCase().includes(query);

    return matchBranch && matchQuery;
  });
});

// 1. REASIGNACIÓN DE SEDE
function abrirModalReasignar(w: RetailWorker) {
  workerToReassign.value = w;
  const availableTarget = branchStore.branches.find(b => b.id !== w.branchId);
  reassignForm.value.newBranchId = availableTarget ? availableTarget.id : (branchStore.branches[0]?.id || '');
  reassignForm.value.effectiveDate = new Date().toISOString().substring(0, 10);
  reassignForm.value.reason = 'Requerimiento de cobertura operativa en tienda';
  showReassignModal.value = true;
}

function confirmarReasignacionSede() {
  if (!workerToReassign.value) return;
  const targetBranchId = reassignForm.value.newBranchId;
  const targetBranch = branchStore.getBranchById(targetBranchId);
  const oldBranchName = branchStore.getBranchName(workerToReassign.value.branchId);
  const worker = workerToReassign.value;

  requestConfirmation({
    title: '¿Está seguro de reasignar la sede de trabajo?',
    message: `Se transferirá a "${worker.fullName}" (DNI: ${worker.dni}) de ${oldBranchName} a ${targetBranch?.name}.\n\n• Fecha Efectiva: ${reassignForm.value.effectiveDate}\n• Motivo: ${reassignForm.value.reason}`,
    type: 'primary',
    confirmText: 'Sí, confirmar reasignación',
    onConfirm: async () => {
      try {
        const res = await apiClient.put(`rrhh/personal/${worker.id}`, {
          branch_id: Number(targetBranchId)
        });
        const updated = mapBackendWorker(res.data.worker);
        const idx = workers.value.findIndex(item => item.id === worker.id);
        if (idx !== -1) workers.value[idx] = updated;
        showReassignModal.value = false;
        toastStore.success('Reasignación Guardada', `${worker.fullName} ahora pertenece a ${targetBranch?.name}.`);
      } catch (err: any) {
        toastStore.error('Error al Reasignar', err.response?.data?.error || 'No se pudo actualizar la sede.');
      }
    }
  });
}

// 2. EDICIÓN DE TRABAJADOR
function abrirModalEditar(w: RetailWorker) {
  editingWorker.value = w;
  editWorkerForm.value = { ...w };
  showEditWorkerModal.value = true;
}

function guardarEdicionTrabajador() {
  if (!editingWorker.value) return;
  const worker = editingWorker.value;
  const snapshot = { ...editWorkerForm.value };

  requestConfirmation({
    title: '¿Está seguro de guardar las modificaciones?',
    message: `Confirma los cambios para "${snapshot.fullName}":\n\n• DNI: ${snapshot.dni}\n• Cargo: ${snapshot.jobTitle}\n• Sueldo Básico: S/ ${Number(snapshot.salary).toFixed(2)}\n• Previsión: ${snapshot.pensionSystem}`,
    type: 'primary',
    confirmText: 'Sí, guardar cambios',
    onConfirm: async () => {
      try {
        const res = await apiClient.put(`rrhh/personal/${worker.id}`, {
          full_name: snapshot.fullName,
          dni: snapshot.dni,
          email: snapshot.email,
          job_title: snapshot.jobTitle,
          shift: snapshot.shift,
          salary: Number(snapshot.salary),
          pension_system: snapshot.pensionSystem,
          cuspp: snapshot.cuspp,
          has_family_allowance: Boolean(snapshot.hasFamilyAllowance)
        });
        const updated = mapBackendWorker(res.data.worker);
        const idx = workers.value.findIndex(item => item.id === worker.id);
        if (idx !== -1) workers.value[idx] = updated;
        showEditWorkerModal.value = false;
        toastStore.info('Datos Actualizados', `Ficha de ${updated.fullName} guardada en PostgreSQL.`);
      } catch (err: any) {
        toastStore.error('Error al Editar', err.response?.data?.error || 'No se pudo actualizar al colaborador.');
      }
    }
  });
}

// 3. DAR DE BAJA / REACTIVAR
function abrirModalBaja(w: RetailWorker) {
  workerToDeactivate.value = w;
  deactivateWorkerForm.value.date = new Date().toISOString().substring(0, 10);
  deactivateWorkerForm.value.reason = 'Renuncia voluntaria';
  showDeactivateWorkerModal.value = true;
}

function confirmarBajaTrabajador() {
  if (!workerToDeactivate.value) return;
  const worker = workerToDeactivate.value;
  const reason = deactivateWorkerForm.value.reason;

  requestConfirmation({
    title: `¿Está seguro de dar de baja a "${worker.fullName}"?`,
    message: `El colaborador pasará a estado CESADO en base de datos y no podrá operar en el POS.\n\n• Motivo: ${reason}`,
    type: 'danger',
    confirmText: 'Sí, confirmar cese',
    onConfirm: async () => {
      try {
        const res = await apiClient.put(`rrhh/personal/${worker.id}`, { status: false });
        const updated = mapBackendWorker(res.data.worker);
        const idx = workers.value.findIndex(item => item.id === worker.id);
        if (idx !== -1) workers.value[idx] = updated;
        showDeactivateWorkerModal.value = false;
        toastStore.warning('Cese Registrado', `${worker.fullName} fue marcado como CESADO.`);
      } catch (err: any) {
        toastStore.error('Error al Cesar', err.response?.data?.error || 'No se pudo dar de baja al trabajador.');
      }
    }
  });
}

function reactivarTrabajador(w: RetailWorker) {
  requestConfirmation({
    title: `¿Está seguro de reactivar a "${w.fullName}"?`,
    message: `El colaborador volverá a estado ACTIVO en planilla y terminales.`,
    type: 'primary',
    confirmText: 'Sí, reactivar colaborador',
    onConfirm: async () => {
      try {
        const res = await apiClient.put(`rrhh/personal/${w.id}`, { status: true });
        const updated = mapBackendWorker(res.data.worker);
        const idx = workers.value.findIndex(item => item.id === w.id);
        if (idx !== -1) workers.value[idx] = updated;
        toastStore.success('Colaborador Reactivado', `${w.fullName} está nuevamente Activo.`);
      } catch (err: any) {
        toastStore.error('Error al Reactivar', err.response?.data?.error || 'No se pudo reactivar.');
      }
    }
  });
}

// 4. NUEVO COLABORADOR
function abrirNuevoColaborador() {
  newWorkerForm.value = {
    fullName: '',
    dni: '',
    email: '',
    jobTitle: 'Cajero Operativo',
    branchId: branchStore.branches[0]?.id || '',
    shift: 'mañana',
    salary: 1450.00,
    pensionSystem: 'AFP Integra',
    cuspp: '',
    hasFamilyAllowance: false
  };
  showNewWorkerModal.value = true;
}

function guardarNuevoColaborador() {
  if (!newWorkerForm.value.fullName.trim() || newWorkerForm.value.dni.trim().length !== 8) {
    toastStore.warning('Datos incompletos', 'Ingresa nombre completo y un DNI válido de 8 dígitos.');
    return;
  }

  const snapshot = { ...newWorkerForm.value };
  const branchName = branchStore.getBranchName(snapshot.branchId);

  requestConfirmation({
    title: '¿Está seguro de registrar este nuevo trabajador?',
    message: `Se registrará a "${snapshot.fullName}" en ${branchName}.\n\n• Cargo: ${snapshot.jobTitle}\n• Sueldo Básico: S/ ${Number(snapshot.salary).toFixed(2)}\n• Previsión: ${snapshot.pensionSystem}`,
    type: 'primary',
    confirmText: 'Sí, registrar trabajador',
    onConfirm: async () => {
      try {
        const res = await apiClient.post('rrhh/personal', {
          dni: snapshot.dni.trim(),
          full_name: snapshot.fullName.trim(),
          email: snapshot.email.trim() || undefined,
          job_title: snapshot.jobTitle.trim(),
          branch_id: snapshot.branchId ? Number(snapshot.branchId) : null,
          shift: snapshot.shift,
          salary: Number(snapshot.salary),
          pension_system: snapshot.pensionSystem,
          cuspp: snapshot.cuspp.trim() || undefined,
          has_family_allowance: Boolean(snapshot.hasFamilyAllowance)
        });
        const created = mapBackendWorker(res.data.worker);
        workers.value.unshift(created);
        showNewWorkerModal.value = false;
        toastStore.success('Alta Registrada', `${created.fullName} registrado en PostgreSQL.`);
      } catch (err: any) {
        toastStore.error('Error al Registrar', err.response?.data?.error || 'No se pudo registrar el trabajador.');
      }
    }
  });
}

// 5. GENERACIÓN Y VISUALIZACIÓN DE BOLETAS ELECTRÓNICAS
async function generarBoletaTrabajador(w: RetailWorker) {
  isSubmitting.value = true;
  try {
    const res = await apiClient.post('rrhh/boletas', {
      worker_id: Number(w.id),
      period: selectedPeriod.value
    });
    const created = mapBackendPayslip(res.data.boleta);
    payslips.value.unshift(created);
    selectedPayslip.value = created;
    showPayslipModal.value = true;
    toastStore.success('Boleta Emitida', `Boleta ${created.code} generada y guardada para ${w.fullName}.`);
  } catch (err: any) {
    toastStore.error('Error al Generar Boleta', err.response?.data?.error || 'No se pudo emitir la boleta.');
  } finally {
    isSubmitting.value = false;
  }
}

function emitirTodasLasBoletas() {
  const period = selectedPeriod.value;
  requestConfirmation({
    title: `¿Emitir planilla completa del período ${period}?`,
    message: `Se generarán las boletas electrónicas en PostgreSQL para todos los colaboradores activos (${activeWorkersCount.value}) que aún no tengan boleta en ${period}.`,
    type: 'primary',
    confirmText: 'Sí, emitir planilla oficial',
    onConfirm: async () => {
      try {
        const res = await apiClient.post('rrhh/boletas/lote', { period });
        const count = Number(res.data.total_generadas || 0);
        if (count > 0) {
          await fetchPayslips();
          toastStore.success('Planilla Emitida', res.data.message);
        } else {
          toastStore.info('Planilla al Día', res.data.message);
        }
        activeTab.value = 'payslips';
      } catch (err: any) {
        toastStore.error('Error en Planilla', err.response?.data?.error || 'No se pudo emitir el lote de boletas.');
      }
    }
  });
}

function verBoletaOficial(slip: WorkerPayslip) {
  selectedPayslip.value = slip;
  showPayslipModal.value = true;
}

function imprimirBoleta() {
  window.print();
}
</script>
