'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ToastProvider } from '@/components/Toast';

interface User {
  id: string;
  username: string;
  name: string;
  role: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        } else {
          router.push('/login');
        }
      })
      .catch(() => router.push('/login'));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const navItems = [
    { path: '/board', label: 'Board', icon: '📋' },
    { path: '/timeline', label: 'Timeline', icon: '📊' },
  ];

  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        color: '#94a3b8',
      }}>
        Loading...
      </div>
    );
  }

  return (
    <ToastProvider>
      <div style={{
        display: 'flex',
        minHeight: '100vh',
        background: '#0f172a',
        fontFamily: 'system-ui, sans-serif',
      }}>
        {/* Sidebar */}
        <aside style={{
          width: '240px',
          background: '#1e293b',
          borderRight: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            padding: '1.25rem',
            borderBottom: '1px solid #334155',
          }}>
            <h1 style={{
              color: '#f8fafc',
              fontSize: '1.25rem',
              fontWeight: 700,
              margin: 0,
            }}>
              Philia Space
            </h1>
            <p style={{
              color: '#64748b',
              fontSize: '0.75rem',
              margin: '0.25rem 0 0',
            }}>
              {user.name} ({user.role})
            </p>
          </div>

          <nav style={{ flex: 1, padding: '0.75rem' }}>
            {navItems.map((item) => (
              <a
                key={item.path}
                href={item.path}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '8px',
                  marginBottom: '0.25rem',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  fontWeight: pathname === item.path ? 600 : 400,
                  background: pathname === item.path ? '#3b82f6' : 'transparent',
                  color: pathname === item.path ? '#fff' : '#cbd5e1',
                }}
              >
                <span>{item.icon}</span>
                {item.label}
              </a>
            ))}
          </nav>

          <div style={{
            padding: '0.75rem',
            borderTop: '1px solid #334155',
          }}>
            <button
              onClick={handleLogout}
              style={{
                width: '100%',
                padding: '0.625rem',
                background: 'transparent',
                border: '1px solid #475569',
                borderRadius: '8px',
                color: '#94a3b8',
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main style={{ flex: 1, overflow: 'auto' }}>
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
