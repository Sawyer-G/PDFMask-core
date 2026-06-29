'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { UnsavedChangesModal } from '@/components/modal/UnsavedChangesModal';

type UnsavedChangesContextValue = {
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (value: boolean) => void;
  requestNavigation: (action: () => void) => void;
};

const UnsavedChangesContext = createContext<UnsavedChangesContextValue | undefined>(undefined);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [hasUnsavedChanges, setHasUnsavedChangesState] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      event.preventDefault();
      // eslint-disable-next-line no-param-reassign
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const requestNavigation = useCallback(
    (action: () => void) => {
      if (!hasUnsavedChanges) {
        action();
        return;
      }
      setPendingAction(() => action);
      setModalOpen(true);
    },
    [hasUnsavedChanges]
  );

  const handleLeave = useCallback(() => {
    setModalOpen(false);
    const action = pendingAction;
    setPendingAction(null);
    setHasUnsavedChangesState(false);
    action?.();
  }, [pendingAction]);

  const handleStay = useCallback(() => {
    setModalOpen(false);
    setPendingAction(null);
  }, []);

  const value = useMemo(
    () => ({
      hasUnsavedChanges,
      setHasUnsavedChanges: setHasUnsavedChangesState,
      requestNavigation,
    }),
    [hasUnsavedChanges, requestNavigation]
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      <UnsavedChangesModal open={modalOpen} onLeave={handleLeave} onStay={handleStay} />
    </UnsavedChangesContext.Provider>
  );
}

export function useUnsavedChangesPrompt() {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error('useUnsavedChangesPrompt must be used within UnsavedChangesProvider');
  }
  return context;
}

export function useOptionalUnsavedChangesPrompt() {
  return useContext(UnsavedChangesContext);
}

