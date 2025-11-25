import { useState, useEffect } from 'react';
import { moduleRegistry } from '../runtime/module-registry';

export function CodePreview() {
  const [code, setCode] = useState<string>('');

  useEffect(() => {
    // Subscribe to component updates
    const unsubscribe = moduleRegistry.subscribe(() => {
      const entry = moduleRegistry.getCurrentComponent();
      setCode(entry?.code || '');
    });

    // Initialize with current code
    const entry = moduleRegistry.getCurrentComponent();
    setCode(entry?.code || '');

    return unsubscribe;
  }, []);

  if (!code) {
    return (
      <div className="bg-gray-800 rounded-lg p-4 text-gray-400 text-center">
        No code to display
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 overflow-auto max-h-96">
      <pre className="text-sm text-gray-100 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}
