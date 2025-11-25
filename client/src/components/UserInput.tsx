import { useState, FormEvent } from 'react';

interface UserInputProps {
  onSubmit: (prompt: string) => void;
  disabled: boolean;
  status?: string;
}

export function UserInput({ onSubmit, disabled, status }: UserInputProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !disabled) {
      onSubmit(prompt.trim());
      setPrompt('');
    }
  };

  const isGenerating = status && ['thinking', 'generating', 'retrying'].includes(status);

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-4">
        <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
          What component would you like to create?
        </label>
        <textarea
          id="prompt"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          placeholder="Example: Create a counter with increment and decrement buttons"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={disabled || isGenerating}
        />
      </div>
      <button
        type="submit"
        disabled={disabled || isGenerating || !prompt.trim()}
        className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isGenerating ? 'Generating...' : 'Generate Component'}
      </button>
      {!disabled && (
        <p className="mt-2 text-xs text-gray-500">
          Try: "a todo list", "a color picker", "a timer with start/stop buttons"
        </p>
      )}
    </form>
  );
}
