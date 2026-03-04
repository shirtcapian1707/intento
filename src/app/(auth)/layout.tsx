'use client';

import { AppSidebar } from '@/components/common/AppSidebar';
import { Header } from '@/components/common/Header';
import { SidebarProvider } from '@/components/ui/sidebar';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { InventoryProvider } from '@/contexts/InventoryContext';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role, isLoading } = useMockAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !role) {
      router.replace('/');
    }
  }, [role, isLoading, router]);

  if (isLoading || !role) {
    return <div className="flex h-screen w-full items-center justify-center"><p>Loading...</p></div>;
  }

  return (
    <InventoryProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex flex-1 flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto bg-background p-4 md:p-8">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </InventoryProvider>
  );
}
