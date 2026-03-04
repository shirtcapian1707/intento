'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { AppLogo } from '../icons/logo';
import {
  Users,
  Car,
  LayoutDashboard,
  LogOut,
  Warehouse,
  ClipboardPenLine,
  HeartPulse,
  Package,
  Truck,
  FileText,
  Thermometer,
  Trash2,
  SprayCan,
  FlaskConical,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { Button } from '../ui/button';

const adminNav = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/vehicles', label: 'Vehículos', icon: Car },
  { href: '/admin/users', label: 'Usuarios', icon: Users },
  { href: '/admin/reports', label: 'Reportes', icon: FileText, isDisabled: false },
];

const auxiliaryNav = [
  { href: '/auxiliary', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/auxiliary/invima', label: 'Invima', icon: Package },
  { href: '/auxiliary/daily-control', label: 'Control Diario', icon: ClipboardPenLine },
  { href: '/auxiliary/biomedical', label: 'Biomédicos', icon: HeartPulse },
  { href: '/auxiliary/temperature', label: 'Temp. y Humedad', icon: Thermometer },
  { href: '/auxiliary/waste', label: 'Residuos', icon: Trash2 },
  { href: '/auxiliary/aseo', label: 'Aseo', icon: SprayCan },
  { href: '/auxiliary/oxygen', label: 'Oxígeno', icon: FlaskConical },
];

const driverNav = [
  { href: '/driver', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/driver/inspection', label: 'Inspección', icon: Truck },
];

const warehouseNav = [
  { href: '/warehouse', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/warehouse/requests', label: 'Solicitudes', icon: Warehouse },
];

const navItems: Record<string, typeof adminNav> = {
  admin: adminNav,
  auxiliary: auxiliaryNav,
  driver: driverNav,
  warehouse: warehouseNav,
};

export function AppSidebar() {
  const pathname = usePathname();
  const { role, logout } = useMockAuth();
  const currentNav = role ? navItems[role] : [];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <AppLogo
          className="group-data-[collapsible=icon]:justify-center"
          textClassName="duration-200 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:w-0"
        />
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {currentNav.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} passHref legacyBehavior>
                <SidebarMenuButton
                  isActive={pathname === item.href}
                  tooltip={item.label}
                  disabled={item.isDisabled}
                >
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={logout} tooltip="Cerrar Sesión">
              <LogOut />
              <span>Cerrar Sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
