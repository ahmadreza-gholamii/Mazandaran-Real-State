import { cloneElement, isValidElement, useId } from "react"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export function FormField({
  label,
  description,
  error,
  htmlFor,
  children,
  className,
  labelClassName,
  descriptionClassName,
}) {
  const generatedId = useId()
  const controlId = htmlFor || generatedId
  const descriptionId = `${controlId}-description`
  const errorId = `${controlId}-error`
  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id || controlId,
        "aria-invalid": Boolean(error) || children.props["aria-invalid"],
        "aria-describedby": [
          children.props["aria-describedby"],
          description ? descriptionId : null,
          error ? errorId : null,
        ]
          .filter(Boolean)
          .join(" ") || undefined,
      })
    : children

  return (
    <div className={cn("grid gap-2", className)}>
      {label ? (
        <Label className={labelClassName} htmlFor={controlId}>
          {label}
        </Label>
      ) : null}
      {control}
      {description ? (
        <p
          id={descriptionId}
          className={cn("text-sm text-muted-foreground", descriptionClassName)}
        >
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
