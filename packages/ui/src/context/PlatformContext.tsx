import React, { createContext, useContext } from 'react';
import {
  isExtensionContext,
  isExtensionPopupView,
  openExtensionFullPage,
  type DiagnosticToolType,
} from '@devicepulse/diagnostic-core';

export interface PlatformContextValue {
  isExtension: boolean;
  isPopup: boolean;
  openFullPage: (tool?: DiagnosticToolType) => void;
  onNavigateTool?: (tool: DiagnosticToolType) => void;
}

const PlatformContext = createContext<PlatformContextValue>({
  isExtension: false,
  isPopup: false,
  openFullPage: () => {},
});

export interface PlatformProviderProps {
  children: React.ReactNode;
  isExtension?: boolean;
  isPopup?: boolean;
  onNavigateTool?: (tool: DiagnosticToolType) => void;
}

export function PlatformProvider({
  children,
  isExtension,
  isPopup,
  onNavigateTool,
}: PlatformProviderProps) {
  const detectedExtension = isExtension ?? isExtensionContext();
  const detectedPopup = isPopup ?? isExtensionPopupView();

  const openFullPage = (tool: DiagnosticToolType = 'webcam') => {
    if (detectedExtension) {
      openExtensionFullPage(tool, 'user_expand');
    } else if (onNavigateTool) {
      onNavigateTool(tool);
    }
  };

  return (
    <PlatformContext.Provider
      value={{
        isExtension: detectedExtension,
        isPopup: detectedPopup,
        openFullPage,
        onNavigateTool,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform(): PlatformContextValue {
  return useContext(PlatformContext);
}

