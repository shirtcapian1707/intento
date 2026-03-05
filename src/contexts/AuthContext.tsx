'use client';

import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
} from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  useFirebase,
  useFirestore,
} from '@/firebase';
import {
  doc,
  getDoc,
} from 'firebase/firestore';
import { User } from 'firebase/auth';

// Based on docs/backend.json's User entity
export interface UserProfile {
  id: string; // uid from auth
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'auxiliary' | 'driver' | 'warehouse';
  isActive: boolean;
  createdAt: any; // Can be Timestamp
  updatedAt?: any;
  docType?: string;
  docNumber?: string;
  codSds?: string;
  codInt?: string;
  placa?: string;
}

export type Role = UserProfile['role'];

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  role: Role | null;
  isLoading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isUserLoading, auth } = useFirebase();
  const firestore = useFirestore();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const logout = useCallback(async () => {
    if (auth) {
      await auth.signOut();
      setUserProfile(null);
      router.push('/');
    }
  }, [auth, router]);

  useEffect(() => {
    const syncUserProfile = async () => {
      if (isUserLoading) {
        setIsLoading(true);
        return;
      }

      if (!user) {
        setUserProfile(null);
        setIsLoading(false);
        if (pathname !== '/') {
            router.push('/');
        }
        return;
      }

      setIsLoading(true);
      if (!firestore) {
        setIsLoading(false);
        return;
      }
      
      const userDocRef = doc(firestore, 'user', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const dbProfile = userDocSnap.data();

        const normalizedProfile: UserProfile = {
          id: dbProfile.id,
          username: dbProfile.username,
          email: dbProfile.email,
          firstName: dbProfile.firstName || dbProfile.firstname,
          lastName: dbProfile.lastName || dbProfile.lastname,
          role: (dbProfile.role || dbProfile.ROL || '').toLowerCase(),
          isActive: dbProfile.isActive === true || dbProfile.isActive === 'true',
          createdAt: dbProfile.createdAt,
          updatedAt: dbProfile.updatedAt,
          docType: dbProfile.docType,
          docNumber: dbProfile.docNumber,
          codSds: dbProfile.codSds,
          codInt: dbProfile.codInt,
          placa: dbProfile.placa,
        };
        
        if (normalizedProfile.isActive === false) {
          alert("Su cuenta está inactiva. Por favor, contacte a un administrador.");
          await logout();
          setIsLoading(false);
          return;
        }

        setUserProfile(normalizedProfile);
        
        if (pathname === '/') {
          router.push(`/${normalizedProfile.role}`);
          return; 
        }

      } else {
        console.error("User exists in Auth, but not in Firestore. Logging out.");
        await logout();
      }
      setIsLoading(false);
    };

    syncUserProfile();
  }, [user, isUserLoading, firestore, router, pathname, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        role: userProfile?.role || null,
        isLoading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
