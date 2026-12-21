import { LuLoaderCircle } from "react-icons/lu"

import { cn } from "@/lib/utils"

export function Spinner({
  className,
  size = "default",
  label = "Loading",
  ...props
}) {
  return (
    <LuLoaderCircle
      role="status"
      aria-label={label}
      className={cn(
        "animate-spin text-current",
        size === "sm" && "size-4",
        size === "default" && "size-5",
        size === "lg" && "size-7",
        className,
      )}
      {...props}
    />
  )
}
