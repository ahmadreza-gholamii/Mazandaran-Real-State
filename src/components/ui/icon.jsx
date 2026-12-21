import { cn } from "@/lib/utils"

export function Icon({ icon: IconComponent, size = 16, className, ...props }) {
  if (!IconComponent) return null

  return (
    <IconComponent
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0", className)}
      size={size}
      {...props}
    />
  )
}
