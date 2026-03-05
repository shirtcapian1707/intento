'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { AppLogo } from '@/components/icons/logo';
import placeholderImagesData from '@/lib/placeholder-images.json';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';
import type { Vehicle } from '@/lib/types';
import type { UserProfile, Role } from '@/contexts/AuthContext';

export default function LoginPage() {
  const [role, setRole] = useState<Role | ''>('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [placa, setPlaca] = useState('');
  
  const { isLoading: isAuthLoading, user, role: userRole } = useAuth();
  const { auth, firestore, isUserLoading } = useFirebase();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const vehiclesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);


  useEffect(() => {
    if (!isAuthLoading && user && userRole) {
      router.replace(`/${userRole}`);
    }
  }, [isAuthLoading, user, userRole, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!role || !username || !password) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'Por favor, complete Rol, Usuario y Contraseña.',
      });
      return;
    }
    
    if ((role === 'driver' || role === 'auxiliary') && !placa) {
      toast({
        variant: 'destructive',
        title: 'Móvil requerida',
        description: 'Por favor, seleccione su móvil asignada.',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (!auth || !firestore) throw new Error('Servicios de Firebase no disponibles.');

      // 1. Find user by username in Firestore
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where("username", "==", username), limit(1));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error('USER_NOT_FOUND');
      }

      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data() as UserProfile;

      // 2. Validate role and vehicle (placa) BEFORE attempting auth
      if (userData.role !== role) {
        throw new Error('ROLE_MISMATCH');
      }
      
      if ((role === 'driver' || role === 'auxiliary') && userData.placa !== placa) {
        throw new Error('PLACA_MISMATCH');
      }

      if (userData.isActive === false) {
        throw new Error('USER_INACTIVE');
      }

      // 3. Attempt to sign in with Firebase Auth using the email from Firestore
      const email = userData.email;
      if (!email) {
          throw new Error('EMAIL_NOT_FOUND');
      }

      await signInWithEmailAndPassword(auth, email, password);
      
      // 4. If auth is successful, AuthProvider will handle redirection.

    } catch (error: any) {
      console.error('Login Error:', error);
      
      let title = 'Error de inicio de sesión';
      let description = 'Ocurrió un error inesperado. Intente de nuevo.';

      if (error.code?.includes('auth/wrong-password') || error.code?.includes('auth/invalid-credential')) {
        description = 'La contraseña es incorrecta.';
      } else if (error.message === 'USER_NOT_FOUND') {
        description = 'El usuario ingresado no existe.';
      } else if (error.message === 'ROLE_MISMATCH') {
        description = 'El rol seleccionado no coincide con su perfil.';
      } else if (error.message === 'PLACA_MISMATCH') {
        description = 'La móvil seleccionada no coincide con la que tiene asignada.';
      } else if (error.message === 'USER_INACTIVE') {
        title = 'Cuenta Inactiva';
        description = 'Su cuenta está inactiva. Por favor, contacte a un administrador.';
      } else if (error.message === 'EMAIL_NOT_FOUND') {
          description = 'El perfil de usuario está incompleto (falta email). Contacte a un administrador.';
      } else if (error.code?.includes('auth/')) {
        description = 'El usuario o la contraseña no son correctos.';
      }
      
      toast({
        variant: 'destructive',
        title: title,
        description,
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const bgImage = placeholderImagesData.placeholderImages.find((p) => p.id === 'login-background');
  const isLoading = isAuthLoading || isUserLoading || isSubmitting;
  
  if (isLoading && !user) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-muted-foreground">Cargando aplicación...</p>
      </div>
    );
  }

  if (user && userRole) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-muted-foreground">Iniciando sesión, redirigiendo...</p>
      </div>
    );
  }

  return (
    <>
      <div className="relative min-h-screen w-full">
        {bgImage && (
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover"
            data-ai-hint={bgImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center p-4">
          <Card className="w-full max-w-md shadow-2xl">
            <form onSubmit={handleLogin}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4">
                  <AppLogo />
                </div>
                <CardTitle className="font-headline text-2xl">
                  Bienvenido a Casa
                </CardTitle>
                <CardDescription>
                  Ingrese sus credenciales para acceder a su panel.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="role">Rol</Label>
                  <Select onValueChange={(value) => setRole(value as Role)} value={role}>
                    <SelectTrigger id="role">
                        <SelectValue placeholder="Seleccione su rol" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="auxiliary">Auxiliar</SelectItem>
                        <SelectItem value="driver">Conductor</SelectItem>
                        <SelectItem value="warehouse">Almacén</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="username">Usuario</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="nombre.de.usuario"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 text-xs"
                      onClick={() => setIsResetDialogOpen(true)}
                      disabled={isLoading}
                    >
                      Olvidé mi contraseña
                    </Button>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                
                {(role === 'driver' || role === 'auxiliary') && (
                    <div className="space-y-2">
                        <Label htmlFor="placa">Móvil Asignada</Label>
                        <Select onValueChange={setPlaca} value={placa}>
                            <SelectTrigger id="placa">
                                <SelectValue placeholder={isLoadingVehicles ? "Cargando móviles..." : "Seleccione su móvil"} />
                            </SelectTrigger>
                            <SelectContent>
                                {vehicles?.map(v => <SelectItem key={v.id} value={v.licensePlate}>{v.licensePlate} ({v.cardIdentifier})</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                )}

              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    'Iniciar Sesión'
                  )}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
      <ForgotPasswordDialog
        isOpen={isResetDialogOpen}
        onOpenChange={setIsResetDialogOpen}
      />
    </>
  );
}
