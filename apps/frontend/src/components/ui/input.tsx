import * as React from "react"
import { cn } from "cn"

// Rentara field style (docs/design/design.md): a soft rounded box with a faint ink tint; on
// focus the border and tint turn accent. Shared by Input, Textarea and SelectTrigger.
export const fieldClasses =
  "w-full min-w-0 rounded-16 border border-ink/14 bg-ink/[0.035] px-4 text-base text-ink transition-colors outline-none placeholder:text-placeholder hover:border-ink/24 focus-visible:border-accent/70 focus-visible:bg-accent/6 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:bg-danger-soft/40"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClasses, "h-12 py-2", className)}
      {...props}
    />
  )
}

export { Input }
