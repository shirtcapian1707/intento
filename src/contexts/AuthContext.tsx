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
  const [isProfileLoading, setProfileLoading] = useState(true);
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
      // If Firebase auth is still resolving user, we don't do anything yet.
      if (isUserLoading) {
        setProfileLoading(true);
        return;
      }
      
      // If no user is logged in, reset everything.
      if (!user) {
        setUserProfile(null);
        setProfileLoading(false);
        return;
      }

      // If we already have the profile for this user, no need to fetch again.
      if (userProfile?.id === user.uid) {
        setProfileLoading(false);
        return;
      }
      
      setProfileLoading(true);
      if (!firestore) {
        setProfileLoading(false);
        return;
      }

      const userDocRef = doc(firestore, 'users', user.uid);
      try {
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userProfileData = userDocSnap.data() as UserProfile;

          if (userProfileData.isActive === false) {
            alert("Su cuenta está inactiva. Por favor, contacte a un administrador.");
            await logout();
            return;
          }

          if (!['admin', 'auxiliary', 'driver', 'warehouse'].includes(userProfileData.role)) {
              console.error(`Invalid role "${userProfileData.role}" found for user ${user.uid}. Logging out.`);
              await logout();
              return;
          }

          setUserProfile(userProfileData);
        } else {
          console.error("User exists in Auth, but not in Firestore. Logging out.");
          await logout();
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
        await logout();
      } finally {
        setProfileLoading(false);
      }
    };

    syncUserProfile();
  }, [user, isUserLoading, firestore, logout, userProfile]);

  // This separate effect handles redirection after the user and profile are loaded.
  useEffect(() => {
    if (!isProfileLoading && user && userProfile && pathname === '/') {
      router.replace(`/${userProfile.role}`);
    }
  }, [user, userProfile, isProfileLoading, pathname, router]);

  const isLoading = isUserLoading || isProfileLoading;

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
