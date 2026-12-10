import React from 'react';
export type StartupPart = 'main' | 'home' | 'tabs';
export const StartupContext = React.createContext<{ revealed: boolean; contentReady: boolean; markReady: (part: StartupPart) => void }>({ revealed: true, contentReady: true, markReady: () => {} });
export function useStartup() { return React.useContext(StartupContext); }
