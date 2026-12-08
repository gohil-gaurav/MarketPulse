import { useContext } from 'react';
import { SocketContext } from '@/context/socketContextValue';

export function useNotifications() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside SocketProvider');
  }
  return ctx;
}
