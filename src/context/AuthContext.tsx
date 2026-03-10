import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  userData: any | null;
  loading: boolean;
  isAdmin: boolean;
  loginAdmin: () => void;
  logoutAdmin: () => void;
  pendingAction: (() => void) | null;
  setPendingAction: (action: (() => void) | null) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isAdmin: false,
  loginAdmin: () => {},
  logoutAdmin: () => {},
  pendingAction: null,
  setPendingAction: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    console.log('AuthProvider useEffect running');
    const adminSession = localStorage.getItem('adminSession');
    if (adminSession === 'true') {
      setIsAdminSession(true);
    }

    let unsubUser: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      if (unsubUser) unsubUser();

      if (currentUser) {
        unsubUser = onSnapshot(doc(db, 'users', currentUser.uid), (userDoc) => {
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          } else {
            setUserData(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("User Firestore error:", error);
          setLoading(false);
        });
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubUser) unsubUser();
    };
  }, []);

  const loginAdmin = useCallback(() => {
    localStorage.setItem('adminSession', 'true');
    setIsAdminSession(true);
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem('adminSession');
    setIsAdminSession(false);
  }, []);

  const isAdmin = (isAdminSession && user !== null) || userData?.role === 'admin';

  const contextValue = useMemo(() => ({
    user,
    userData,
    loading,
    isAdmin,
    loginAdmin,
    logoutAdmin,
    pendingAction,
    setPendingAction
  }), [user, userData, loading, isAdmin, loginAdmin, logoutAdmin, pendingAction, setPendingAction]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
