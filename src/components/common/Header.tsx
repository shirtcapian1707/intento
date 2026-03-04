'use client';

import {
  Bell,
  Menu,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSidebar } from '../ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { useIsMobile } from '@/hooks/use-mobile';

export function Header() {
  const { toggleSidebar } = useSidebar();
  const { role, logout } = useMockAuth();
  const isMobile = useIsMobile();
  const avatarImage = placeholderImages.find(p => p.id === 'user-avatar');

  const roleNames = {
    admin: 'Administrador',
    auxiliary: 'Auxiliar',
    driver: 'Conductor',
    warehouse: 'Almacén',
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6">
      {isMobile && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="md:hidden"
        >
          <Menu className="h-6 w-6" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
      )}
      <div className="flex-1">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          {role ? `Panel de ${roleNames[role]}` : 'Dashboard'}
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="rounded-full">
          <Bell className="h-5 w-5" />
          <span className="sr-only">Toggle notifications</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 rounded-full p-1 pr-2">
              <Avatar className="h-8 w-8">
                {avatarImage && (
                  <AvatarImage
                    src={avatarImage.imageUrl}
                    alt={avatarImage.description}
                    data-ai-hint={avatarImage.imageHint}
                  />
                )}
                <AvatarFallback>UP</AvatarFallback>
              </Avatar>
              <span className="hidden md:inline">Usuario Prueba</span>
              <ChevronDown className="h-4 w-4 hidden md:inline" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Configuración</DropdownMenuItem>
            <DropdownMenuItem>Soporte</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout}>Cerrar Sesión</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
