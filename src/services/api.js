/**
 * Configuración base de la API.
 * Por defecto se usa `/api` (mismo origen en Docker o a través del proxy de Vite).
 * Para apuntar a un backend externo, define VITE_API_URL al compilar/arrancar:
 *   VITE_API_URL=https://mi-backend.com/api
 */
const configuredUrl = import.meta.env.VITE_API_URL;
const API_BASE_URL = (configuredUrl && configuredUrl.trim())
  ? configuredUrl.trim().replace(/\/+$/, '')
  : '/api';

/**
 * Configuración de headers por defecto
 */
const defaultHeaders = {
  'Content-Type': 'application/json',
};

/**
 * Obtener headers con token de autenticación
 */
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    ...defaultHeaders,
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

/**
 * Clase para manejar peticiones HTTP
 * BACKEND: Todos los endpoints deben estar bajo /api
 */
const request = async (method, endpoint, data) => {
  const options = {
    method,
    headers: getAuthHeaders(),
    ...(data !== undefined && { body: JSON.stringify(data) }),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  } catch {
    throw new Error('No se pudo conectar con el servidor. Comprueba que la API esté disponible.');
  }

  return handleResponse(response);
};

const api = {
  /** GET request (ej: '/orders') */
  get: (endpoint) => request('GET', endpoint),

  /** POST request */
  post: (endpoint, data) => request('POST', endpoint, data),

  /** PUT request */
  put: (endpoint, data) => request('PUT', endpoint, data),

  /** DELETE request */
  delete: (endpoint) => request('DELETE', endpoint),

  /** PATCH request */
  patch: (endpoint, data) => request('PATCH', endpoint, data),
};

/**
 * Manejar respuesta de la API, incluyendo respuestas que no son JSON
 * (por ejemplo, el HTML del frontend cuando la URL base es incorrecta).
 */
const handleResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error(response.ok
      ? 'El servidor devolvió una respuesta inesperada'
      : `Error ${response.status}: ${response.statusText}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('El servidor devolvió una respuesta JSON inválida');
  }

  if (!response.ok) {
    throw new Error(data.message || `Error ${response.status} en la petición`);
  }

  return data;
};

export default api;
export { API_BASE_URL };