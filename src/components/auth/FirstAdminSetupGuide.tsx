'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { AppLogo } from "../icons/logo";
import { UserPlus, Database, Fingerprint } from 'lucide-react';

export function FirstAdminSetupGuide() {
  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center p-4 bg-muted">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <AppLogo />
            </div>
            <CardTitle className="font-headline text-2xl">
              ¡Bienvenido! Es hora de configurar tu administrador.
            </CardTitle>
            <CardDescription>
              Parece que es la primera vez que ejecutas la aplicación. Sigue estos 2 pasos para crear tu primer usuario administrador.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="space-y-4">
                <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <UserPlus className="h-6 w-6" />
                    </div>
                    <div>
                        <h3 className="font-semibold">Paso 1: Crear la credencial en Firebase Authentication</h3>
                        <ol className="list-decimal list-inside text-sm text-muted-foreground mt-2 space-y-1">
                            <li>Ve a la <strong>Consola de Firebase</strong> de tu proyecto.</li>
                            <li>En el menú de la izquierda, ve a <strong>Authentication</strong>.</li>
                            <li>Haz clic en el botón <strong>"Add user"</strong> (Añadir usuario).</li>
                            <li>Ingresa un email (ej: `admin@vom.app`) y una contraseña segura.</li>
                            <li>Haz clic en <strong>"Add user"</strong>. Una vez creado, copia el <strong>User UID</strong> que aparece. ¡Lo necesitarás en el siguiente paso!</li>
                        </ol>
                    </div>
                </div>

                 <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Database className="h-6 w-6" />
                    </div>
                    <div>
                        <h3 className="font-semibold">Paso 2: Crear el perfil en la Base de Datos (Firestore)</h3>
                         <ol className="list-decimal list-inside text-sm text-muted-foreground mt-2 space-y-1">
                             <li>En la misma Consola de Firebase, ve a <strong>Firestore Database</strong>.</li>
                            <li>Selecciona la colección <strong>`users`</strong>. Si no existe, créala.</li>
                            <li>Haz clic en <strong>"Add document"</strong> (Añadir documento).</li>
                            <li>Pega el <strong>User UID</strong> que copiaste en el paso anterior como el <strong>Document ID</strong>.</li>
                            <li>Añade los siguientes campos al documento:
                                <ul className="list-disc list-inside ml-4 mt-2 p-2 bg-muted rounded-md">
                                     <li>`id`: (string) - Pega el <strong>User UID</strong> otra vez.</li>
                                     <li>`username`: (string) - `admin`</li>
                                     <li>`email`: (string) - `admin@vom.app` (o el que usaste)</li>
                                     <li>`firstName`: (string) - `Administrador`</li>
                                     <li>`lastName`: (string) - `Principal`</li>
                                     <li>`role`: (string) - `admin`</li>
                                     <li>`isActive`: (boolean) - `true`</li>
                                     <li>`docType`: (string) - `C.C.`</li>
                                     <li>`docNumber`: (string) - `12345678`</li>
                                </ul>
                            </li>
                            <li>Haz clic en <strong>"Save"</strong>.</li>
                        </ol>
                    </div>
                </div>

                 <div className="flex items-start gap-4">
                     <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Fingerprint className="h-6 w-6" />
                    </div>
                    <div>
                        <h3 className="font-semibold">Paso 3: Iniciar Sesión</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                           Una vez completados los pasos anteriores, <strong>refresca esta página</strong>. El formulario de inicio de sesión aparecerá y podrás ingresar con las credenciales que creaste.
                        </p>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
