'use client';
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export type Role = 'admin' | 'auxiliary' | 'driver' | 'warehouse' | null;

interface MockAuthContextType {
  role: Role;
  login: (role: Role) => void;
  logout: () => void;
  isLoading: boolean;
}

const MockAuthContext = createContext<MockAuthContextType | undefined>(undefined);

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    try {
      const storedRole = localStorage.getItem('vom_role') as Role;
      if (storedRole) {
        setRole(storedRole);
        if (pathname === '/') {
          router.replace(`/${storedRole}`);
        }
      } else if (pathname !== '/') {
        router.replace('/');
      }
    } catch (error) {
      console.error('Could not access localStorage.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (newRole: Role) => {
    if (newRole) {
      localStorage.setItem('vom_role', newRole);
      setRole(newRole);
    }
  };

  const logout = () => {
    localStorage.removeItem('vom_role');
    setRole(null);
    router.push('/');
  };

  return (
    <MockAuthContext.Provider value={{ role, login, logout, isLoading }}>
      {isLoading ? <div className="flex h-screen w-full items-center justify-center"><p>Loading...</p></div> : children}
    </MockAuthContext.Provider>
  );
}

export function useMockAuth() {
  const context = useContext(MockAuthContext);
  if (context === undefined) {
    throw new Error('useMockAuth must be used within a MockAuthProvider');
  }
  return context;
}
