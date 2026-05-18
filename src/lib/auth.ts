const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8080';

export interface User {
  id: string;
  discord_id: string;
  name: string;
  avatar: string;
  email: string;
  roles: string[];
  created_at: string;
}

export async function getCurrentUser(token: string): Promise<User | null> {
  try {
    const res = await fetch(`${AUTH_SERVICE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.data as User;
  } catch {
    return null;
  }
}

export async function loginWithDiscord(code: string) {
  const res = await fetch(`${AUTH_SERVICE_URL}/auth/discord/callback?code=${code}`);
  if (!res.ok) return null;
  return res.json();
}

export async function refreshToken(refreshToken: string) {
  const res = await fetch(`${AUTH_SERVICE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) return null;
  return res.json();
}
