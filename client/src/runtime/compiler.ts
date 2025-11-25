import { transform } from 'sucrase';
import * as React from 'react';

export interface CompilationResult {
  success: boolean;
  component?: React.ComponentType;
  error?: {
    message: string;
    stack?: string;
  };
}

export function compileComponent(code: string): CompilationResult {
  try {
    // Step 1: Transform JSX + TypeScript → JS using Sucrase
    // Include 'typescript' and 'imports' to handle export default
    const { code: transformedCode } = transform(code, {
      transforms: ['jsx', 'typescript', 'imports'],
      jsxRuntime: 'classic', // Use React.createElement
      production: false,
    });

    // Step 2: Wrap with React context and capture exports
    // This is CRITICAL: creates isolated scope and injects React
    // Note: Don't use IIFE, return a function that we can call with parameters
    const wrappedCode = `
      var exports = {};
      var module = { exports: exports };

      ${transformedCode}

      // Return the default export or the App function
      return exports.default || module.exports.default || exports.App || App;
    `;

    // Step 3: Create executable function with React parameters
    console.log('Transformed code sample:', transformedCode.substring(0, 200));
    const componentFactory = new Function('React', 'useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', wrappedCode);
    console.log('componentFactory type:', typeof componentFactory);
    console.log('componentFactory:', componentFactory);

    // Step 4: Execute with React hooks as parameters
    // Use window.React from CDN
    const WindowReact = (window as any).React;
    if (!WindowReact) {
      throw new Error('React is not available on window. Make sure React CDN is loaded.');
    }

    const component = componentFactory(
      WindowReact,
      WindowReact.useState,
      WindowReact.useEffect,
      WindowReact.useRef,
      WindowReact.useMemo,
      WindowReact.useCallback
    );

    if (!component) {
      throw new Error('No component was exported. Make sure to export default function App()');
    }

    return {
      success: true,
      component,
    };
  } catch (error: any) {
    console.error('Compilation error:', error);
    return {
      success: false,
      error: {
        message: error.message || 'Unknown compilation error',
        stack: error.stack,
      },
    };
  }
}
