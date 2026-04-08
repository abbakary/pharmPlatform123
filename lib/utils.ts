import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Currency formatting for Tanzanian Shillings
export const formatTZS = (amount: number): string => {
  return new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency: "TZS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Short format for large numbers
export const formatShortTZS = (amount: number): string => {
  if (amount >= 1000000) {
    return `TZS ${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `TZS ${(amount / 1000).toFixed(0)}K`;
  }
  return `TZS ${amount}`;
};
