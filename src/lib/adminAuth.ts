const ADMIN_AUTH_KEY = 'commerce-admin-authenticated';
const ADMIN_USERNAME = 'commerce';
const ADMIN_PASSWORD = 'bank';

export function isAdminAuthenticated() {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
}

export function loginAdmin(username: string, password: string) {
  const authenticated = username === ADMIN_USERNAME && password === ADMIN_PASSWORD;

  if (authenticated && typeof window !== 'undefined') {
    window.localStorage.setItem(ADMIN_AUTH_KEY, 'true');
  }

  return authenticated;
}

export function logoutAdmin() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(ADMIN_AUTH_KEY);
}
