// src/config.ts
// Single source of truth for all numeric limits and build-time constants.
// All values have safe defaults so the app builds with no .env file.

export const MAX_INPUT_CHARS: number =
  Number(import.meta.env.VITE_MAX_INPUT_CHARS) || 8000;

export const MIN_INPUT_CHARS: number =
  Number(import.meta.env.VITE_MIN_INPUT_CHARS) || 20;

export const APP_VERSION: string =
  (import.meta.env.VITE_APP_VERSION as string) || "dev";
