import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Mapped to the Rentara tokens (docs/design/design.md). Pills throughout; `default` is the solid
// blue action, so use it only for things to click. Every size keeps a 44px touch target.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors outline-none select-none disabled:pointer-events-none disabled:opacity-60 aria-invalid:border-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-accent text-white hover:bg-accent-hover",
        dark: "bg-ink text-on-dark hover:bg-ink-soft",
        outline: "border-ink/20 bg-surface text-ink hover:border-accent hover:text-accent",
        ghost: "text-ink-soft hover:bg-ink/5 hover:text-ink",
        destructive: "bg-danger-soft text-danger hover:bg-danger hover:text-white",
        link: "text-ink underline-offset-4 hover:text-accent hover:underline",
      },
      size: {
        default: "min-h-11 gap-2 px-5",
        sm: "min-h-11 gap-1.5 px-4 text-[0.8rem]",
        lg: "min-h-12 gap-2 px-6 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
