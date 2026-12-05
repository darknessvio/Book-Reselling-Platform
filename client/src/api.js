import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
});

export const authConfig = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
});

export function imageUrl(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image)) return image;
  return `${api.defaults.baseURL.replace(/\/api\/?$/, '')}${image}`;
}

export function errorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (axios.isAxiosError(error) && !error.response) {
    return 'Could not reach the API. Check that the server is running and allows this page in its CORS settings.';
  }
  return 'Something went wrong. Please try again.';
}

export function fieldErrors(error) {
  return error.response?.data?.fields || {};
}

export function money(value) {
  return `${Number(value || 0).toFixed(2)} EGP`;
}
