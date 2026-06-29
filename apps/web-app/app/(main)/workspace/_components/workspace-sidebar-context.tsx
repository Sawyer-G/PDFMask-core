'use client';

import { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import { useViewportSize } from '@mantine/hooks';

type WorkspaceSidebarContextType = {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  sidebarWidth: number;
};

const WorkspaceSidebarContext = createContext<WorkspaceSidebarContextType | undefined>(undefined);

export function WorkspaceSidebarProvider({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { width: viewportWidth } = useViewportSize();
  const handleSetCollapsed = (collapsed: boolean) => setIsCollapsed(collapsed);

  const sidebarWidth = useMemo(() => {
    if (!viewportWidth) {
      return isCollapsed ? 64 : 256;
    }
    if (isCollapsed) {
      return Math.max(48, Math.min(64, viewportWidth * 0.12));
    }
    return Math.max(192, Math.min(280, viewportWidth * 0.24));
  }, [isCollapsed, viewportWidth]);

  return (
    <WorkspaceSidebarContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed: handleSetCollapsed,
        sidebarWidth,
      }}
    >
      {children}
    </WorkspaceSidebarContext.Provider>
  );
}

export function useWorkspaceSidebar() {
  const context = useContext(WorkspaceSidebarContext);
  if (context === undefined) {
    throw new Error('useWorkspaceSidebar must be used within a WorkspaceSidebarProvider');
  }
  return context;
}
