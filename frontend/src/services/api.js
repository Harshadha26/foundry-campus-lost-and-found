import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '';

export const api = axios.create({
  baseURL: `${baseURL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${baseURL}${imageUrl}`;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

export const itemsApi = {
  list: (params = {}) => api.get('/items', { params }).then((r) => r.data),
  locations: () => api.get('/items/locations').then((r) => r.data),
  mine: () => api.get('/items/mine').then((r) => r.data),
  getById: (id) => api.get(`/items/${id}`).then((r) => r.data),
  create: (formData) =>
    api
      .post('/items', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  update: (id, formDataOrJson) => {
    const isFormData = formDataOrJson instanceof FormData;
    return api
      .put(
        `/items/${id}`,
        formDataOrJson,
        isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
      )
      .then((r) => r.data);
  },
  updateStatus: (id, status) =>
    api.patch(`/items/${id}/status`, { status }).then((r) => r.data),
  remove: (id) => api.delete(`/items/${id}`).then((r) => r.data),
};

export const usersApi = {
  getMe: () => api.get('/users/me').then((r) => r.data),
  updateMe: (payload) => api.put('/users/me', payload).then((r) => r.data),
};
