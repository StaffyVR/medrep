import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const RANKS = {
  EMS: 'EMS',
  COMMAND: 'Command'
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('trifinity_ems_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = (username, rank) => {
    const newUser = { username, rank, id: Math.random().toString(36).substr(2, 9) };
    setUser(newUser);
    localStorage.setItem('trifinity_ems_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('trifinity_ems_user');
  };

  const value = {
    user,
    rank: user?.rank,
    isCommand: user?.rank === RANKS.COMMAND,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
