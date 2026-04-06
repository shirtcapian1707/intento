'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  doc,
  getDoc,
} from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth';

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
import placeholderImages from '@/lib/placeholder-images.json';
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

  const { isLoading: isAuthLoading, user, userProfile, role: userRole } = useAuth();
  const { auth, firestore, isUserLoading } = useFirebase();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const shouldFetchVehicles = role === 'driver' || role === 'auxiliary';
  
  const vehiclesQuery = useMemoFirebase(
    () => (firestore && shouldFetchVehicles ? collection(firestore, 'vehicles') : null),
    [firestore, shouldFetchVehicles]
  );

  const { data: vehicles, isLoading: isLoadingVehicles } =
    useCollection<Vehicle>(vehiclesQuery);

  const sortedVehicles = useMemo(() => {
    if (!vehicles) return [];
    return [...vehicles].sort((a, b) => a.cardIdentifier.localeCompare(b.cardIdentifier, undefined, { numeric: true }));
  }, [vehicles]);

  useEffect(() => {
    if (userProfile && (role === 'driver' || role === 'auxiliary')) {
      if (userProfile.placa) {
        setPlaca(userProfile.placa);
      }
    }
  }, [userProfile, role]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!role || !username || !password) {
        toast({
            variant: 'destructive',
            title: 'Campos requeridos',
            description: 'Por favor, complete Rol, Usuario y Contraseña.',
        });
        setIsSubmitting(false);
        return;
    }
    
    if ((role === 'driver' || role === 'auxiliary') && !placa) {
        toast({
            variant: 'destructive',
            title: 'Móvil requerida',
            description: 'Por favor, seleccione su móvil asignada.',
        });
        setIsSubmitting(false);
        return;
    }

    try {
        if (!auth || !firestore) {
            throw new Error('Firebase services are not available.');
        }

        // Step 1: Find user by lowercase username to get their email
        const lowerCaseUsername = username.toLowerCase();
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('username', '==', lowerCaseUsername), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            throw new Error('USER_NOT_FOUND');
        }

        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data() as UserProfile;
        const email = userData.email;

        if (!email) {
            throw new Error('EMAIL_NOT_FOUND');
        }

        // Step 2: Attempt sign-in with the retrieved email and password
        // This will now throw a specific error if the password is wrong
        await signInWithEmailAndPassword(auth, email, password);

        // Step 3: Perform post-authentication validations using the already fetched userData
        // We need to re-fetch the document to be sure about its content post-login,
        // although in this specific flow it's not strictly necessary as we just authenticated.
        // For consistency, let's rely on the AuthProvider to handle the user profile loading.
        
        if (!userData.isActive) {
            await auth.signOut(); // Ensure logout if checks fail
            throw new Error('USER_INACTIVE');
        }

        if (userData.role !== role) {
            await auth.signOut();
            throw new Error('ROLE_MISMATCH');
        }

        if ((role === 'driver' || role === 'auxiliary') && userData.placa && userData.placa !== placa) {
            await auth.signOut();
            throw new Error('PLACA_MISMATCH');
        }

        // On success, AuthProvider will handle the redirect
        // No need to call setIsSubmitting(false) here as the page will unmount

    } catch (error: any) {
        let title = 'Error de inicio de sesión';
        let description = 'Ocurrió un error inesperado. Intente de nuevo.';

        // Handle specific custom errors
        switch(error.message) {
            case 'USER_NOT_FOUND':
                description = 'El nombre de usuario no existe.';
                break;
            case 'EMAIL_NOT_FOUND':
                description = 'El perfil de usuario no tiene un email asociado. Contacte a un administrador.';
                break;
            case 'USER_INACTIVE':
                title = 'Cuenta Inactiva';
                description = 'Su cuenta está inactiva. Por favor, contacte a un administrador.';
                break;
            case 'ROLE_MISMATCH':
                description = 'El rol seleccionado no coincide con su perfil de usuario.';
                break;
            case 'PLACA_MISMATCH':
                description = 'La móvil seleccionada no coincide con la que tiene asignada en su perfil.';
                break;
        }

        // Handle specific Firebase Auth errors
        if (error.code) {
            switch(error.code) {
                case 'auth/invalid-credential':
                case 'auth/wrong-password':
                    description = 'El usuario o la contraseña son incorrectos.';
                    break;
                case 'auth/user-not-found':
                    // This can happen if user exists in Firestore but was deleted from Auth
                    description = 'No existe una cuenta de autenticación para este usuario. Contacte a un administrador.';
                    break;
                 case 'auth/too-many-requests':
                    description = 'Acceso bloqueado temporalmente por demasiados intentos. Intente más tarde.';
                    break;
                case 'auth/invalid-email':
                     description = `El email asociado a su usuario ('${(error as any).customData?.email || '??'}') no es válido. Contacte a un administrador.`;
                     break;
                 case 'permission-denied':
                     title = "Error de Permisos";
                     description = "No se pudo verificar el usuario. Revise las reglas de seguridad de Firestore.";
                     break;
            }
        }
        
        toast({
            variant: 'destructive',
            title: title,
            description,
        });
        
        // Error occurred, so we stop submitting
        setIsSubmitting(false);
    }
  };
  
  const bgImage = placeholderImages.find((p) => p.id === 'login-background');
  const isLoading = isAuthLoading || isUserLoading || isSubmitting;

  if (isAuthLoading) {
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
                  <Select
                    onValueChange={(value) => setRole(value as Role)}
                    value={role}
                  >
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
                    <Select
                      onValueChange={setPlaca}
                      value={placa}
                      disabled={!!userProfile?.placa || !shouldFetchVehicles}
                    >
                      <SelectTrigger id="placa">
                        <SelectValue
                          placeholder={
                            isLoadingVehicles
                              ? 'Cargando móviles...'
                              : 'Seleccione su móvil'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {sortedVehicles?.map((v) => (
                          <SelectItem key={v.id} value={v.licensePlate}>
                            {v.licensePlate} ({v.cardIdentifier})
                          </SelectItem>
                        ))}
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
