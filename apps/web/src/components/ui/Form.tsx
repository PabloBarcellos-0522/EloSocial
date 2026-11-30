import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Campo({
  label,
  htmlFor,
  dica,
  erro,
  obrigatorio,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  dica?: string;
  erro?: string;
  obrigatorio?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {obrigatorio && <span className="ml-0.5 text-accent-600">*</span>}
      </label>
      {children}
      {erro ? (
        <p className="text-[13px] font-medium text-danger" role="alert">
          {erro}
        </p>
      ) : dica ? (
        <p className="text-[12.5px] leading-snug text-muted">{dica}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn("field", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref,
) {
  return <textarea ref={ref} className={cn("field min-h-28 resize-y leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={cn("field appearance-none bg-[length:0] pr-9", className)} {...props}>
      {children}
    </select>
  );
});

export function InputMoeda({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
        R$
      </span>
      <input
        type="number"
        step="0.01"
        min="0"
        inputMode="decimal"
        className={cn("field pl-10", className)}
        {...props}
      />
    </div>
  );
}
