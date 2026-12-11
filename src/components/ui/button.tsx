import type { ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-paper text-ink hover:bg-fg",
        quiet: "bg-transparent text-muted hover:bg-subtle hover:text-fg",
        toggle:
          "bg-transparent text-muted hover:bg-subtle hover:text-fg data-[on=true]:bg-subtle data-[on=true]:text-fg",
      },
    },
    defaultVariants: { variant: "quiet" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant }), "press", className)} {...props} />
  );
}
