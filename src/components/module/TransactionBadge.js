import { Badge } from "@/components/ui/badge";

function TransactionBadge({ transactionType, children, className = "" }) {
  const isRent = transactionType === "rent";

  return (
    <Badge
      className={`h-auto w-fit rounded-full px-3 py-1 text-xs font-bold ${
        isRent
          ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
      } ${className}`}
    >
      {children}
    </Badge>
  );
}

export default TransactionBadge;
