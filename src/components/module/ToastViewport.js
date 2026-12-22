"use client";

import { Toaster } from "react-hot-toast";
import { useDirection } from "@/components/providers/direction-provider";

export default function ToastViewport() {
  const { dir } = useDirection();

  return (
    <Toaster
      position={dir === "rtl" ? "bottom-left" : "bottom-right"}
      toastOptions={{
        style: {
          background: "var(--popover)",
          color: "var(--popover-foreground)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
        },
      }}
    />
  );
}
