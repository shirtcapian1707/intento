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
import { placeholderImages } from '@/lib/placeholder-images.json';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';
import type { Vehicle } from '@/lib/types';
import type { Role } from '@/contexts/AuthContext';
import { FirstAdminSetupGuide } from '@/components/auth/FirstAdminSetupGuide';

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
  
  const [userCount, setUserCount] = useState<number | null>(null);
  const [isCounting, setIsCounting] = useState(true);

  // This effect checks if any user exists in the database.
  useEffect(() => {
    async function checkFirstRun() {
      if (!firestore) return;
      try {
        const coll = collection(firestore, "users");
        // We use limit(1) to just check for existence, which is allowed by our new security rule.
        const q = query(coll, limit(1)); 
        const snapshot = await getDocs(q);
        setUserCount(snapshot.size); // The number of documents found (0 or 1)
      } catch (error) {
        // This might fail due to permissions if rules are strict and no user is logged in.
        // We'll assume the collection doesn't exist and show the guide.
        console.warn("Could not count users, assuming first run.", error);
        setUserCount(0);
      } finally {
        setIsCounting(false);
      }
    }
    checkFirstRun();
  }, [firestore]);


  const vehiclesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);


  useEffect(() => {
    if (!isAuthLoading && user && userRole) {
      router.replace(`/${userRole}`);
    }
  }, [isAuthLoading, user, userRole, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!role || !username || !password || ((role === 'driver' || role === 'auxiliary') && !placa)) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'Por favor, complete todos los campos para iniciar sesión.',
      });
      return;
    }
    setIsSubmitting(true);

    try {
      if (!auth || !firestore) throw new Error('Firebase services not available');

      const usersRef = collection(firestore, 'users');
      // Add limit(1) to the query to make it comply with security rules for unauthenticated users
      const q = query(usersRef, where('username', '==', username), limit(1));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error('auth/invalid-credential');
      }

      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();

      // Verify role and vehicle
      if (userData.role !== role) {
        throw new Error('auth/invalid-credential');
      }
      if ((role === 'driver' || role === 'auxiliary') && userData.placa !== placa) {
        throw new Error('auth/invalid-credential');
      }
      
      const email = userData.email;
      if (!email) {
        console.error(`El usuario ${username} no tiene un email en Firestore.`);
        throw new Error('auth/invalid-credential');
      }
      await signInWithEmailAndPassword(auth, email, password);
      // The useEffect hook will handle redirection

    } catch (error: any) {
      console.error('Login Error:', error.code, error.message);
      let description = 'Credenciales incorrectas. Verifique todos los campos e intente de nuevo.';
      toast({
        variant: 'destructive',
        title: 'Error de inicio de sesión',
        description,
      });
      setIsSubmitting(false);
    }
  };

  const bgImage = placeholderImages.find((p) => p.id === 'login-background');
  const isLoading = isAuthLoading || isUserLoading || isSubmitting;
  
  const globalLoading = isLoading || isCounting;
  
  if (globalLoading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-muted-foreground">Cargando aplicación...</p>
      </div>
    );
  }

  // If there are no users in the DB, show the setup guide.
  if (userCount === 0) {
    return <FirstAdminSetupGuide />;
  }

  if (!isAuthLoading && user && userRole) {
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
                  Bienvenido de Vuelta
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
