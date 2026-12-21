import { LuSearch, LuX } from "react-icons/lu"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function SearchInput({
  value,
  onChange,
  onClear,
  className,
  placeholder = "Search...",
  ...props
}) {
  const hasValue = Boolean(value)

  return (
    <div className="relative">
      <LuSearch
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={props["aria-label"] ?? placeholder}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={cn("ps-9 pe-10", className)}
        {...props}
      />
      {hasValue && onClear ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute end-1 top-1/2 -translate-y-1/2"
          aria-label="Clear search"
          onClick={onClear}
        >
          <LuX aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}
