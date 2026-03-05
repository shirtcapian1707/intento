'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';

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
import { useAuth } from '@/contexts/AuthContext';
import { AppLogo } from '@/components/icons/logo';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { isLoading: isAuthLoading, role, user } = useAuth();
  const { auth, firestore, isUserLoading } = useFirebase();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && user && role) {
      router.replace(`/${role}`);
    }
  }, [isAuthLoading, user, role, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'Por favor, ingrese su usuario y contraseña.',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      if (!auth || !firestore) throw new Error("Firebase services not available");

      // 1. Find user by username
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where("username", "==", username));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error("auth/user-not-found");
      }
      
      // 2. Get email and sign in
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      const email = userData.email;

      await signInWithEmailAndPassword(auth, email, password);
      // The useEffect hook will handle redirection upon successful login

    } catch (error: any) {
      console.error('Login Error:', error.code, error.message);
      let description = 'Ocurrió un error inesperado. Intente de nuevo.';
      if (
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/invalid-credential' ||
        error.message === 'auth/user-not-found'
      ) {
        description = 'Credenciales incorrectas. Verifique su usuario y contraseña.';
      } else if (error.code === 'auth/invalid-email') {
        description = 'El formato del correo electrónico no es válido.';
      }
      toast({
        variant: 'destructive',
        title: 'Error de inicio de sesión',
        description,
      });
      setIsSubmitting(false);
    }
  };

  const bgImage = placeholderImages.find(p => p.id === 'login-background');
  
  const isLoading = isAuthLoading || isUserLoading || isSubmitting;

  if (!isAuthLoading && user && role) {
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
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? <Loader2 className="animate-spin" /> : 'Iniciar Sesión'}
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
