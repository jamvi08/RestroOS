import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-[background-color,border-color,box-shadow,translate] outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/35 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:border-transparent disabled:bg-[#ddd5c7] disabled:text-[#5b5d65] disabled:shadow-none aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-button hover:bg-primary-hover",
        success: "bg-success text-white hover:bg-success-hover",
        /* For the main action on a navy or coloured background */
        marigold: "bg-marigold text-navy hover:bg-[#ffd75f] focus-visible:ring-marigold/50",
        navy: "bg-navy text-white hover:bg-navy-2",
        outline: "border-[#d9d0c1] bg-white text-foreground hover:border-[#b9ae9a] hover:bg-card aria-expanded:bg-muted",
        "outline-primary": "border-primary/35 bg-white text-primary hover:border-primary hover:bg-primary-soft",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[#e8e0d2]",
        ghost: "text-foreground hover:bg-muted aria-expanded:bg-muted",
        destructive: "bg-destructive-soft text-destructive-strong hover:bg-[#f7cfc8] focus-visible:ring-destructive/30",
        danger: "bg-destructive text-white hover:bg-destructive-strong focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-5 text-base",
        sm: "h-10 rounded-md px-3.5 text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "h-14 rounded-xl px-7 text-[17px]",
        icon: "size-12",
        "icon-sm": "size-10 rounded-md [&_svg:not([class*='size-'])]:size-4",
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
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
