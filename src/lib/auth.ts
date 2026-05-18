const AUTHPHI_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8080';

export interface User {
  id: string;
  username: string;
  name: string;
  roles: string[];
}

export interface LoginResponse {
  success: boolean;
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export async function login(username: string, password: string): Promise<LoginResponse | null> {
  try {
    const res = await fetch(`${AUTHPHI_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (data.success && data.data) {
      return data.data as LoginResponse;
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyToken(token: string): Promise<User | null> {
  try {
    const res = await fetch(`${AUTHPHI_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.data?.user || null;
  } catch {
    return null;
  }
}
