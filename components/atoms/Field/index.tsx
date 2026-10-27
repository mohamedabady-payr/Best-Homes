import { type InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(
  ({ label, hint, className, id, ...props }, ref) => {
    const inputId = id ?? `field-${label.toLowerCase().replace(/\W+/g, "-")}`;
    return (
      <label htmlFor={inputId} className="block text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500",
            className
          )}
          {...props}
        />
        {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      </label>
    );
  }
);

Field.displayName = "Field";
