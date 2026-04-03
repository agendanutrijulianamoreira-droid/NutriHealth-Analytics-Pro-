import { useState, useEffect } from 'react';
import { Profile } from './types';
import { applyTheme } from './utils/theme';
import Auth from './components/Auth';
import Onboarding from './components/Onboarding';
import MainLayout from './components/MainLayout';
import { auth, db, logout, OperationType, handleFirestoreError } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          const profileDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (profileDoc.exists()) {
            const data = profileDoc.data() as Profile;
            setProfile(data);
            if (data.tema) {
              applyTheme(data.tema);
            }
          } else {
            setProfile(null);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  const handleOnboardingComplete = (newProfile: Profile) => {
    setProfile(newProfile);
    applyTheme(newProfile.tema);
  };

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-medium">Carregando NutriHealth...</p>
    </div>
  );

  if (!user) {
    return <Auth />;
  }

  if (!profile || !profile.onboardingCompleto) {
    return <Onboarding email={user.email || ''} onComplete={handleOnboardingComplete} />;
  }

  return (
    <MainLayout 
      profile={profile} 
      onLogout={handleLogout} 
      setProfile={setProfile}
    />
  );
}
