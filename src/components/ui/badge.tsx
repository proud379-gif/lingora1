import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Badge primitive — shadcn/ui pattern (MIT License)
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        blue: "bg-brand-primarySoft text-brand-primary border border-brand-primary/20",
        violet: "bg-brand-secondarySoft text-brand-secondary border border-brand-secondary/20",
        mint: "bg-brand-mintSoft text-brand-mint border border-brand-mint/25",
        amber: "bg-brand-amberSoft text-[#B97A09] border border-brand-amber/30",
        pink: "bg-brand-pinkSoft text-brand-pink border border-brand-pink/25",
        neutral: "bg-brand-bg text-brand-muted border border-brand-border",
      },
    },
    defaultVariants: {
      variant: "blue",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
