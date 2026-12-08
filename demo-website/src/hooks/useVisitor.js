import { useContext } from 'react';
import { VisitorContext } from '@/context/visitorContextValue';

export function useVisitor() {
  const ctx = useContext(VisitorContext);
  if (!ctx) {
    throw new Error('useVisitor must be used inside VisitorProvider.');
  }
  return ctx;
}
