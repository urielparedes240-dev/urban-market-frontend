import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import apiClient from '../services/api';
import type { User } from '../types';

const TOKEN_KEY = 'retail_token';
const USER_KEY = 'retail_user';

function loadStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY));
  const currentUser = ref<User | null>(token.value ? loadStoredUser() : null);

  // Solo está autenticado si existen ambos (token + datos del usuario)
  const isAuthenticated = computed(() => Boolean(token.value && currentUser.value));

  const isAdmin = computed(() => currentUser.value?.role === 'admin');
  const isTrabajador = computed(() => currentUser.value?.role === 'trabajador');
  const userBranchId = computed(() => currentUser.value?.branchId || '');
  const userBranchName = computed(() => currentUser.value?.branchName || 'Sin sede');

  async function login(email: string, password: string): Promise<boolean> {
    try {
      const response = await apiClient.post('auth/login', { email, password });

      const apiUser = response.data.user;
      const jwt = response.data.token;

      const mappedUser: User = {
        id: String(apiUser.id),
        name: apiUser.name,
        email: apiUser.email,
        role: apiUser.role,
        roleTitle: apiUser.role === 'admin' ? 'Gerencia General' : 'Cajero Operativo',
        branchId: apiUser.branch_id !== null && apiUser.branch_id !== undefined ? String(apiUser.branch_id) : '',
        branchName:
          apiUser.branch?.name ||
          apiUser.branch_name ||
          (apiUser.branch_id ? `Sede #${apiUser.branch_id}` : 'Corporativo'),
        dni: apiUser.dni || '',
        phone: apiUser.phone || ''
      };

      token.value = jwt;
      currentUser.value = mappedUser;

      localStorage.setItem(TOKEN_KEY, jwt);
      localStorage.setItem(USER_KEY, JSON.stringify(mappedUser));

      return true;
    } catch (error: any) {
      console.error('Error en autenticación:', error);
      throw new Error(error.response?.data?.error || 'Credenciales incorrectas');
    }
  }

  function logout(): void {
    token.value = null;
    currentUser.value = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  return {
    currentUser,
    isAuthenticated,
    token,
    isAdmin,
    isTrabajador,
    userBranchId,
    userBranchName,
    login,
    logout
  };
});