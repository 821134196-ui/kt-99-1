export * from './escape';
export * from './storage';
export { clsx as cn, clsx as classNames } from 'clsx';
import { twMerge } from 'tailwind-merge';
import clsx, { type ClassValue } from 'clsx';

export function cnMerge(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  let timer: number | undefined;
  const debounced = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
  return debounced as unknown as T;
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}
