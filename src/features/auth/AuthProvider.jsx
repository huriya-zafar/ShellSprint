import { createContext, useContext, useEffect, useState } from 'react';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { auth } from '../../services/firebase.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
const toUser = (u) => u && { uid: u.uid, email: u.email, name: u.displayName || u.email };

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));
  useEffect(() => auth ? onAuthStateChanged(auth, (u) => { setUser(toUser(u)); setLoading(false); }) : undefined, []);

  const value = {
    user,
    loading,
    available: Boolean(auth),
    login: (email, password) => signInWithEmailAndPassword(auth, email, password),
    async register(name, email, password) {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      // The account exists even if saving the name fails; the email is shown instead.
      try {
        await updateProfile(result.user, { displayName: name });
        setUser(toUser(result.user));
      } catch (error) {
        console.warn('Could not save the display name', error.code);
      }
    },
    logout: () => signOut(auth),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
