"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner";
import { LuCircleCheck as CircleCheckIcon, LuInfo as InfoIcon, LuTriangleAlert as TriangleAlertIcon, LuOctagonX as OctagonXIcon, LuLoaderCircle as Loader2Icon } from "react-icons/lu"

import { useDirection } from "@/components/providers/direction-provider"

const Toaster = ({
  ...props
}) => {
  const { theme = "system" } = useTheme()
  const { dir } = useDirection()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)"
        }
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      position={dir === "rtl" ? "bottom-left" : "bottom-right"}
      {...props}
    />
  );
}

export { Toaster }
