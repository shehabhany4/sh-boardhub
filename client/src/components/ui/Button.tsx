import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export function Button({ loading, children, disabled, ...props }: Props) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white
                 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
    >
      {loading ? 'Loading...' : children}
    </button>
  );
}