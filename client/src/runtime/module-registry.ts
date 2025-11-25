import * as React from 'react';

export interface ComponentEntry {
  component: React.ComponentType;
  code: string;
  timestamp: number;
  conversationId: string;
}

class ModuleRegistry {
  private currentComponent: ComponentEntry | null = null;
  private previousComponent: ComponentEntry | null = null;
  private listeners: Set<() => void> = new Set();

  registerComponent(entry: ComponentEntry) {
    // Keep previous working component as fallback
    if (this.currentComponent) {
      this.previousComponent = this.currentComponent;
    }

    this.currentComponent = entry;
    this.notifyListeners();
  }

  getCurrentComponent(): ComponentEntry | null {
    return this.currentComponent;
  }

  getPreviousComponent(): ComponentEntry | null {
    return this.previousComponent;
  }

  // Revert to previous component on error
  revertToPrevious() {
    if (this.previousComponent) {
      this.currentComponent = this.previousComponent;
      this.notifyListeners();
    }
  }

  // Subscribe to component updates (observer pattern)
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach((listener) => listener());
  }
}

// Singleton instance
export const moduleRegistry = new ModuleRegistry();
