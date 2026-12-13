import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // The main action, as on the home page: a black pill (Figma "Charte graphique").
        default:
          "bg-primary font-semibold text-primary-foreground hover:bg-ink-hover",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        // White with a light border. On hover the border turns ink: the page's cards are the
        // same warm white as `accent`, so a background change would hide the button.
        outline: "border border-input bg-white hover:border-ink",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        // "Add to …" buttons in the AI apps' own colours (secondary: small, normal case).
        claude: "bg-[#d97757] font-semibold text-white hover:bg-[#c2643f]",
        chatgpt: "bg-black font-semibold text-white hover:bg-neutral-800",
        // Muse: a neutral colour and icon, not Meta's brand.
        muse: "bg-indigo-600 font-semibold text-white hover:bg-indigo-700",
        // A secondary action under the main button: plain text, no frame, not underlined.
        link: "text-[15px]! font-normal text-foreground hover:text-primary",
      },
      size: {
        default: "h-12 rounded-full px-8 py-2 text-base has-[>svg]:px-6",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-2 rounded-full px-4 has-[>svg]:px-3.5",
        lg: "h-11 rounded-full px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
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
