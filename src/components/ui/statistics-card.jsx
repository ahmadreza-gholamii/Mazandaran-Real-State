import { LuArrowDownRight, LuArrowUpRight } from "react-icons/lu"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function StatisticsCard({
  title,
  value,
  change,
  trend = "up",
  description,
  icon: Icon,
  className,
}) {
  const isPositive = trend === "up"

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {Icon ? <Icon aria-hidden="true" className="size-4 text-muted-foreground" /> : null}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        {(change || description) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            {change ? (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-medium",
                  isPositive ? "text-success" : "text-destructive",
                )}
              >
                {isPositive ? (
                  <LuArrowUpRight aria-hidden="true" className="size-3.5" />
                ) : (
                  <LuArrowDownRight aria-hidden="true" className="size-3.5" />
                )}
                {change}
              </span>
            ) : null}
            {description}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
