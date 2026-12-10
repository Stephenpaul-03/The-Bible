import React from 'react';
export const StartupContext = React.createContext({ revealed: true, contentReady: true });
export function useStartup() { return React.useContext(StartupContext); }
