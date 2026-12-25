"use client";

import { LuLanguages } from "react-icons/lu";

import { useDirection } from "@/components/providers/direction-provider";
import { Button } from "@/components/ui/button";

export function DirectionToggle({ className, ...props }) {
  const { dir, setDir } = useDirection();
  const nextDirection = dir === "rtl" ? "ltr" : "rtl";

  return (
    <Button
      type="button"
      variant="outline"
      aria-label={`Switch to ${nextDirection === "rtl" ? "Persian RTL" : "English LTR"}`}
      onClick={() => setDir(nextDirection)}
      className={className}
      {...props}
    >
      <LuLanguages aria-hidden="true" />
      {dir === "rtl" ? "English / LTR" : "فارسی / RTL"}
    </Button>
  );
}
