// Maps to Rust backend endpoints:
// POST /auth/login
// POST /auth/signup
// POST /auth/logout
// GET  /auth/me

const USERS_KEY = 'cex_users';
const SESSION_KEY = 'cex_session';

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function wait(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const authService = {
  async login({ email, password }) {
    await wait();
    const normalizedEmail = email.trim().toLowerCase();
    const users = readUsers();
    const match = users.find((u) => u.email === normalizedEmail);

    if (!match || match.password !== password) {
      throw new Error('Invalid email or password.');
    }

    const sessionUser = sanitizeUser(match);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  },

  async signup({ name, email, password }) {
    await wait();
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      throw new Error('Full name is required.');
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    const users = readUsers();
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const newUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName,
      email: normalizedEmail,
      password,
      createdAt: new Date().toISOString(),
    };

    writeUsers([...users, newUser]);
    const sessionUser = sanitizeUser(newUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  },

  async logout() {
    localStorage.removeItem(SESSION_KEY);
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
