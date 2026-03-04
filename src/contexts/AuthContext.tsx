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
  getDocs,
  setDoc,
  collection,
  query,
  limit,
  serverTimestamp,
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
      
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const profile = userDocSnap.data() as UserProfile;
        if (!profile.isActive) {
          alert("Su cuenta está inactiva. Por favor, contacte a un administrador.");
          await logout();
          setIsLoading(false);
          return;
        }
        setUserProfile(profile);
        if (pathname === '/') {
          router.push(`/${profile.role}`);
        }
      } else {
        const usersCollectionRef = collection(firestore, 'users');
        const q = query(usersCollectionRef, limit(1));
        const existingUsersSnap = await getDocs(q);
        const isFirstUser = existingUsersSnap.empty;

        const newProfile: UserProfile = {
          id: user.uid,
          email: user.email || 'no-email',
          role: isFirstUser ? 'admin' : 'driver',
          username: user.email?.split('@')[0] || 'new.user',
          firstName: user.displayName?.split(' ')[0] || 'New',
          lastName: user.displayName?.split(' ')[1] || 'User',
          isActive: true,
          createdAt: serverTimestamp(),
        };

        await setDoc(userDocRef, newProfile);
        setUserProfile(newProfile);
         if (pathname === '/') {
           router.push(`/${newProfile.role}`);
        }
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
