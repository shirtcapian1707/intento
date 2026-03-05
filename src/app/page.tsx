'use client';

import { useState, useEffect } from 'react';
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

  const vehiclesQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'vehicles') : null),
    [firestore]
  );
  const { data: vehicles, isLoading: isLoadingVehicles } =
    useCollection<Vehicle>(vehiclesQuery);

  useEffect(() => {
    // This effect is to pre-fill the vehicle selector if a user is already
    // partially logged in and has a vehicle assigned.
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
        if (!auth || !firestore) throw new Error('Servicios de Firebase no disponibles.');

        // 1. Attempt to sign in directly with the constructed email.
        const email = `${username}@vom.app`;
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const authenticatedUser = userCredential.user;

        // 2. Fetch the user's profile from Firestore to validate role, placa, and active status.
        const userDocRef = doc(firestore, 'users', authenticatedUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
             // This is an inconsistent state, user exists in Auth but not Firestore. Sign out for safety.
            await auth.signOut();
            throw new Error('USER_PROFILE_NOT_FOUND');
        }

        const userData = userDocSnap.data() as UserProfile;
        
        // 3. Perform validations.
        if (userData.role !== role) {
            await auth.signOut();
            throw new Error('ROLE_MISMATCH');
        }
        
        if ((role === 'driver' || role === 'auxiliary') && userData.placa !== placa) {
            await auth.signOut();
            throw new Error('PLACA_MISMATCH');
        }

        if (userData.isActive === false) {
            await auth.signOut();
            throw new Error('USER_INACTIVE');
        }

        // 4. If all validations pass, the AuthProvider's useEffect will automatically handle
        // the redirection to the correct dashboard based on the now-authenticated user's role.
        // We don't need to call router.push here.

    } catch (error: any) {
        let title = 'Error de inicio de sesión';
        let description = 'Ocurrió un error inesperado. Intente de nuevo.';

        // Firebase Auth specific errors
        if (error.code) {
            switch(error.code) {
                case 'auth/user-not-found':
                case 'auth/invalid-credential':
                case 'auth/wrong-password':
                    description = 'El usuario o la contraseña son incorrectos.';
                    break;
                case 'auth/invalid-email':
                    description = 'El formato del nombre de usuario no es válido para crear un email.';
                    break;
                 case 'auth/too-many-requests':
                    description = 'Acceso bloqueado temporalmente por demasiados intentos fallidos. Intente más tarde.';
                    break;
            }
        }
        
        // Custom logic errors
        switch(error.message) {
            case 'USER_PROFILE_NOT_FOUND':
                description = 'Su perfil de usuario no se encontró en la base de datos. Contacte a un administrador.';
                break;
            case 'ROLE_MISMATCH':
                description = 'El rol seleccionado no coincide con su perfil de usuario.';
                break;
            case 'PLACA_MISMATCH':
                description = 'La móvil seleccionada no coincide con la que tiene asignada en su perfil.';
                break;
            case 'USER_INACTIVE':
                title = 'Cuenta Inactiva';
                description = 'Su cuenta está inactiva. Por favor, contacte a un administrador.';
                break;
        }
        
        toast({
            variant: 'destructive',
            title: title,
            description,
        });
        setIsSubmitting(false); // Make sure to stop loading on error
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
                      disabled={!!userProfile?.placa}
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
                        {vehicles?.map((v) => (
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
