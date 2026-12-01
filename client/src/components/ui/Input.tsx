import { forwardRef, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, Props>(
  ({ label, error, ...props }, ref) => (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate-300">{label}</label>
      <input
        ref={ref}
        {...props}
        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white
                   placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';