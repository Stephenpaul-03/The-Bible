import React from 'react';
export type StartupPart = 'main' | 'home' | 'tabs';
export const StartupContext = React.createContext<{ revealed: boolean; markReady: (part: StartupPart) => void }>({ revealed: true, markReady: () => {} });
export function useStartup() { return React.useContext(StartupContext); }
