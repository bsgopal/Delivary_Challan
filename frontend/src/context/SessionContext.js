import React, { createContext, useCallback, useEffect, useRef } from 'react';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes of inactivity
const WARNING_TIMEOUT_MS = 25 * 60 * 1000; // Show warning at 25 minutes

export const SessionContext = createContext();

export const SessionProvider = ({ children, onSessionExpire }) => {
  const timeoutRef = useRef(null);
  const warningTimeoutRef = useRef(null);
  const hasWarned = useRef(false);

  const resetTimer = useCallback(() => {
    // Clear existing timers
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    hasWarned.current = false;

    // Set warning timeout (5 min before expiry)
    warningTimeoutRef.current = setTimeout(() => {
      if (!hasWarned.current && onSessionExpire) {
        hasWarned.current = true;
        console.log('[Session] Inactivity warning: 5 minutes until logout');
      }
    }, WARNING_TIMEOUT_MS);

    // Set expiry timeout
    timeoutRef.current = setTimeout(() => {
      console.log('[Session] Session expired due to inactivity');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('loginTime');
      localStorage.removeItem('isPlatformOwner');
      localStorage.removeItem('companyName');
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }, SESSION_TIMEOUT_MS);
  }, [onSessionExpire]);

  useEffect(() => {
    // Only set up activity tracking if user is logged in
    const token = localStorage.getItem('authToken');
    if (!token) return;

    // Reset timer on these user activities
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => window.addEventListener(event, resetTimer, true));

    // Initial timer setup
    resetTimer();

    return () => {
      events.forEach(event => window.removeEventListener(event, resetTimer, true));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    };
  }, [resetTimer]);

  return <SessionContext.Provider value={{}}>{children}</SessionContext.Provider>;
};
