import { useEffect, useState } from 'react';

export function readDraft<T extends object>(key: string, defaults: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const restored = { ...value };
      for (const key of Object.keys(defaults) as Array<keyof T>) {
        if (typeof restored[key] !== typeof defaults[key]) restored[key] = defaults[key];
      }
      return { ...defaults, ...restored };
    }
  } catch {
    // Drafts are optional when the browser disallows storage.
  }
  return defaults;
}

export function saveDraft(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current editor state remains usable without storage.
  }
}

export function useDraft<T extends object>(key: string, defaults: T) {
  const [value, setValue] = useState(() => readDraft(key, defaults));
  useEffect(() => saveDraft(key, value), [key, value]);
  return [value, setValue] as const;
}
