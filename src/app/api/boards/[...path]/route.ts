import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

const BOARDPHI_URL = process.env.BOARD_SERVICE_URL || 'http://localhost:8081';

async function proxyRequest(req: NextRequest, path: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('phi_token');

  if (!token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const user = await verifyToken(token.value);
  if (!user) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }

  const url = `${BOARDPHI_URL}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token.value}`,
  };

  try {
    const response = await fetch(url, {
      method: req.method,
      headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? await req.text() : undefined,
    });

    const data = await response.text();
    return new NextResponse(data, {
      status: response.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to connect to BoardPhi service' },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace('/api/boards', '');
  return proxyRequest(req, `/boards${path || ''}`);
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace('/api/boards', '');
  return proxyRequest(req, `/boards${path || ''}`);
}

export async function PATCH(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace('/api/boards', '');
  return proxyRequest(req, `/boards${path || ''}`);
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace('/api/boards', '');
  return proxyRequest(req, `/boards${path || ''}`);
}
