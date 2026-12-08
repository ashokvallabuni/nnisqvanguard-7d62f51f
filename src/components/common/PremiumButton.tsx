import React from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "cyber-glow" | "text";
  size?: "sm" | "md" | "lg" | "xl";
  to?: string;
  href?: string;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  pulse?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}

export const PremiumButton = React.forwardRef<HTMLButtonElement, PremiumButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      to,
      href,
      icon,
      iconRight,
      loading = false,
      pulse = false,
      fullWidth = false,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: "h-9 px-3.5 text-xs gap-1.5",
      md: "h-11 px-5 text-sm gap-2 min-h-[44px]",
      lg: "h-12 px-6 text-sm md:text-base gap-2.5 min-h-[48px]",
      xl: "h-14 px-8 text-base md:text-lg gap-3 min-h-[52px]",
    };

    const baseClasses =
      "relative inline-flex items-center justify-center font-sans font-semibold tracking-wide rounded-[6px] select-none transition-all duration-200 cursor-pointer overflow-hidden active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1120] disabled:opacity-50 disabled:pointer-events-none";

    const variantClasses = {
      primary:
        "bg-[#1E3A5F] hover:bg-[#152C4A] text-white shadow-xs border border-[#1E3A5F] dark:bg-[#2B5B84] dark:hover:bg-[#1E3A5F] dark:border-[#2B5B84] group",
      "cyber-glow":
        "bg-[#1E3A5F] hover:bg-[#152C4A] text-white shadow-xs border border-[#1E3A5F] dark:bg-[#2B5B84] dark:hover:bg-[#1E3A5F] dark:border-[#2B5B84] group",
      secondary:
        "bg-[#EFF6FF] dark:bg-[#172554] text-[#1E3A5F] dark:text-[#93C5FD] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#2B5B84] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A5F]/40 shadow-xs group",
      outline:
        "bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#1E3A5F] dark:hover:border-[#3B82F6] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 hover:text-[#1E3A5F] dark:hover:text-white group",
      text:
        "bg-transparent text-[#1E3A5F] dark:text-[#93C5FD] hover:text-[#152C4A] hover:underline underline-offset-4 px-2 py-1 shadow-none",
    };

    const combinedClasses = cn(
      baseClasses,
      sizeClasses[size],
      variantClasses[variant],
      fullWidth ? "w-full" : "w-full sm:w-auto",
      className
    );

    const content = (
      <>
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current" />
        ) : (
          icon && <span className="shrink-0">{icon}</span>
        )}

        <span className="relative z-10 truncate">{children}</span>

        {!loading && iconRight && (
          <span className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">{iconRight}</span>
        )}
      </>
    );

    if (to) {
      return (
        <Link to={to as any} className={combinedClasses} tabIndex={disabled ? -1 : undefined}>
          {content}
        </Link>
      );
    }

    if (href) {
      return (
        <a href={href} className={combinedClasses} tabIndex={disabled ? -1 : undefined}>
          {content}
        </a>
      );
    }

    return (
      <button ref={ref} disabled={disabled || loading} className={combinedClasses} {...props}>
        {content}
      </button>
    );
  }
);

PremiumButton.displayName = "PremiumButton";
