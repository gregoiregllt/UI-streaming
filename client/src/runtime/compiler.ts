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
    // Include 'typescript' because Claude often generates TS code
    const { code: transformedCode } = transform(code, {
      transforms: ['jsx', 'typescript'],
      jsxRuntime: 'classic', // Use React.createElement
      production: false,
    });

    // Step 2: Wrap with React context
    // This is CRITICAL: creates isolated scope and injects React
    const wrappedCode = `
      (function(React, useState, useEffect, useRef, useMemo, useCallback) {
        ${transformedCode}
        return App;
      })
    `;

    // Step 3: Create executable function
    const componentFactory = new Function(`return ${wrappedCode}`)();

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
