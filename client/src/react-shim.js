// Shim to use React from CDN
export default window.React;
export const {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useContext,
  useReducer,
  createContext,
  Component,
  createElement,
  Fragment,
  StrictMode
} = window.React;

// Export JSX runtime functions (for automatic JSX transform)
// These are not directly on window.React, but we can create them
export const jsx = (type, props, key) => window.React.createElement(type, { ...props, key });
export const jsxs = jsx;
export const jsxDEV = (type, props, key) => window.React.createElement(type, { ...props, key });
