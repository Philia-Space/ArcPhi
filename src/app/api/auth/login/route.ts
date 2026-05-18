import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8080';

export async function GET() {
  const loginUrl = `${AUTH_SERVICE_URL}/auth/discord`;
  redirect(loginUrl);
}
