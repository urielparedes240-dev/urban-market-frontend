import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import apiClient from '../services/api';
import type { Branch } from '../types';

function mapBackendBranch(dbBranch: any): Branch {
  return {
    id: String(dbBranch.id),
    name: dbBranch.name,
    code: dbBranch.code || `SED-${dbBranch.id}`,
    address: dbBranch.address || '',
    district: dbBranch.district || dbBranch.name || '',
    city: dbBranch.city || 'Lima',
    phone: dbBranch.phone || '',
    posTerminals: Number(dbBranch.pos_terminals ?? 1),
    activeCashiersCount: Number(dbBranch.active_cashiers_count ?? 0),
    managerName: dbBranch.manager_name || 'Sin asignar',
    status: dbBranch.status === false ? 'cerrada' : 'operativa'
  };
}

export const useBranchStore = defineStore('branch', () => {
  const branches = ref<Branch[]>([]);
  const selectedBranchFilter = ref<string>('all');
  const isLoading = ref<boolean>(false);
  const hasLoaded = ref<boolean>(false);

  const activeBranches = computed(() => {
    return branches.value.filter(b => b.status === 'operativa');
  });

  const currentFilteredBranch = computed(() => {
    if (selectedBranchFilter.value === 'all') return null;
    return branches.value.find(b => String(b.id) === String(selectedBranchFilter.value)) || null;
  });

  async function fetchBranches(force = false): Promise<Branch[]> {
    if (!force && hasLoaded.value && branches.value.length > 0) {
      return branches.value;
    }

    isLoading.value = true;
    try {
      const response = await apiClient.get('sedes');
      const list = Array.isArray(response.data)
        ? response.data
        : response.data.branches || [];
      branches.value = list.map(mapBackendBranch);
      hasLoaded.value = true;
      return branches.value;
    } catch (error: any) {
      console.error('Error al cargar sedes:', error);
      throw new Error(error.response?.data?.error || 'No se pudieron cargar las sedes desde el servidor.');
    } finally {
      isLoading.value = false;
    }
  }

  function getBranchById(id: string | number): Branch | undefined {
    return branches.value.find(b => String(b.id) === String(id));
  }

  function getBranchName(id: string | number): string {
    const b = getBranchById(id);
    return b ? b.name : `Sede #${id}`;
  }

  function setBranchFilter(branchId: string) {
    selectedBranchFilter.value = String(branchId);
  }

  function reset() {
    branches.value = [];
    selectedBranchFilter.value = 'all';
    hasLoaded.value = false;
  }

  return {
    branches,
    selectedBranchFilter,
    isLoading,
    hasLoaded,
    activeBranches,
    currentFilteredBranch,
    fetchBranches,
    getBranchById,
    getBranchName,
    setBranchFilter,
    reset
  };
});
