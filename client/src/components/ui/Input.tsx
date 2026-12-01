import { forwardRef, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, Props>(({ label, error, ...props }, ref) => (
  <div className="space-y-1.5">
    <label className="block text-sm font-medium text-slate-300">{label}</label>
    <input
      ref={ref}
      {...props}
      className={`w-full rounded-xl border bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500
        transition focus:outline-none focus:ring-2 focus:ring-indigo-500/60
        ${error ? 'border-red-500/50' : 'border-white/10 focus:border-indigo-500/50'}`}
    />
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
));
Input.displayName = 'Input';