// В dev — пустая строка, запросы идут через proxy (localhost:8080)
// В prod — REACT_APP_API_URL из .env.production
const API_URL = process.env.REACT_APP_API_URL || '';

export function apiFetch(path, options) {
  return fetch(`${API_URL}${path}`, options);
}
