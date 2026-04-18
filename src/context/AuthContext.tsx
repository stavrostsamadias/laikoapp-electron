import React, { createContext, useContext, useState, useEffect } from 'react';
import { getDBConnection } from '../services/DatabaseService';

interface User {
  id: number;
  fullname: string;
  email: string;
  role: 'ADMIN' | 'USER';
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (fullname: string, email: string, password: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      console.log('[Auth] Initializing AuthProvider...');
      try {
        await getDBConnection();
        console.log('[Auth] DB Connection obtained.');
        // Table creation is now handled centrally by electron/main.ts
        console.log('[Auth] initDB completed.');
        
        // Auto-login logic
        console.log('[Auth] Auto-logging in with "stayrostsamadias@yahoo.com"...');
        const success = await login('stayrostsamadias@yahoo.com', 'Manufactory_39');
        if (success) {
          console.log('[Auth] Auto-login SUCCESS');
        } else {
          console.warn('[Auth] Auto-login DB FAILED - Using hard-coded bypass for admin');
          setUser({
            id: 1,
            fullname: 'ΣΤΑΥΡΟΣ ΤΣΑΜΑΔΙΑΣ (Bypass)',
            email: 'stayrostsamadias@yahoo.com',
            role: 'ADMIN',
            avatar: undefined
          });
        }
        
        setIsLoading(false);
      } catch (e) {
        console.error('[Auth] Init Error:', e);
        // Emergency bypass on total failure
        setUser({
           id: 999,
           fullname: 'ΛΑΪΚΟ (Επείγον)',
           email: 'laiko',
           role: 'USER',
           avatar: undefined
        });
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const login = async (email: string, password: string) => {
    console.log('[Auth] Login attempt:', email);
    try {
      const db = await getDBConnection();
      const results = await db.executeSql(
        'SELECT * FROM Users WHERE email = ? AND password = ?',
        [email, password]
      );
      
      const rowsLength = results[0]?.rows?.length || 0;
      console.log('[Auth] Query results length:', rowsLength);
      
      if (rowsLength > 0) {
        const userData = results[0].rows.item(0);
        console.log('[Auth] User found:', userData.email, 'Role:', userData.role);
        setUser({
          id: userData.id,
          fullname: userData.fullname,
          email: userData.email,
          role: userData.role || 'USER',
          avatar: userData.avatar
        });
        return true;
      }
      return false;
    } catch (e) {
      console.error('[Auth] Login Error:', e);
      return false;
    }
  };

  const register = async (fullname: string, email: string, password: string) => {
    try {
      const db = await getDBConnection();
      await db.executeSql(
        'INSERT INTO Users (fullname, email, password) VALUES (?, ?, ?)',
        [fullname, email, password]
      );
      return await login(email, password);
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
