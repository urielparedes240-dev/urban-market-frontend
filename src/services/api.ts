import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
  type AxiosResponse,
  AxiosError
} from 'axios';

const apiClient: AxiosInstance = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? 'http://localhost:3000/api'
      : 'https://urban-market-backend-2izk.onrender.com/api'),
  timeout: import.meta.env.DEV ? 15000 : 45000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-System-Client': 'RETAIL-ERP-MINIMARKET-WEB'
  }
});

// Interceptor para inyección del Token JWT en peticiones
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('retail_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Interceptor para capturar expiración o rechazos 401/403
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.includes('auth/login');

    if (status === 401 && !isLoginRequest) {
      console.warn('[Retail API] Token no válido o expirado.');
      localStorage.removeItem('retail_token');
      localStorage.removeItem('retail_user');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 403) {
      console.error('[Retail API] Permiso denegado: El rol actual no tiene acceso.');
    }

    return Promise.reject(error);
  }
);

export default apiClient;