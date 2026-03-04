'use client';

import { useState, useEffect } from 'react';
import { useFirebase } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface ForgotPasswordDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function ForgotPasswordDialog({ isOpen, onOpenChange }: ForgotPasswordDialogProps) {
  const { auth } = useFirebase();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSendResetLink = async () => {
    if (!email) {
      toast({
        variant: 'destructive',
        title: 'Email requerido',
        description: 'Por favor, ingrese su dirección de correo electrónico.',
      });
      return;
    }
    if (!auth) {
        toast({ variant: 'destructive', title: 'Error', description: 'Servicio de autenticación no disponible.' });
        return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast({
        title: 'Enlace enviado',
        description: 'Se ha enviado un enlace a su correo. Si no lo ve, por favor revise su carpeta de spam.',
      });
      onOpenChange(false);
    } catch (error: any) {
      console.error(error);
      let description = 'No se pudo enviar el enlace. Verifique que el correo electrónico sea correcto e intente de nuevo.';
      if (error.code === 'auth/invalid-email') {
        description = 'El formato del correo es inválido.';
      } else if (error.code === 'auth/user-not-found') {
        description = 'No existe un usuario con este correo electrónico.';
      }
      toast({
        variant: 'destructive',
        title: 'Error al enviar enlace',
        description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Reset state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setEmail('');
      setIsLoading(false);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Restablecer Contraseña</DialogTitle>
          <DialogDescription>
            Ingrese su correo electrónico y le enviaremos un enlace para restablecer su contraseña.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-email">Correo Electrónico</Label>
            <Input
              id="reset-email"
              type="email"
              placeholder="nombre.apellido@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" onClick={handleSendResetLink} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar Enlace
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
