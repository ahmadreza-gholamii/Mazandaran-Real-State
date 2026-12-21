"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { LuImage } from "react-icons/lu"

import { FileUpload } from "@/components/ui/file-upload"
import { cn } from "@/lib/utils"

export function ImageUpload({
  value,
  onValueChange,
  accept = "image/*",
  className,
  ...props
}) {
  const [internalValue, setInternalValue] = useState(null)
  const imageValue = value === undefined ? internalValue : value
  const [internalPreviewUrl, setInternalPreviewUrl] = useState("")
  const objectUrlRef = useRef(null)
  const previewUrl =
    typeof imageValue === "string" ? imageValue : internalPreviewUrl

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  function handleFilesChange(files) {
    const nextFile = files[0] ?? null
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = nextFile ? URL.createObjectURL(nextFile) : null
    setInternalPreviewUrl(objectUrlRef.current ?? "")
    if (value === undefined) setInternalValue(nextFile)
    onValueChange?.(nextFile)
  }

  return (
    <div className={cn("space-y-3", className)}>
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt="Selected image preview"
          width={640}
          height={360}
          unoptimized
          className="max-h-56 w-full rounded-lg border object-cover"
        />
      ) : (
        <div className="grid min-h-32 place-items-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground">
          <LuImage aria-hidden="true" className="size-7" />
        </div>
      )}
      <FileUpload
        accept={accept}
        multiple={false}
        onFilesChange={handleFilesChange}
        {...props}
      />
      {typeof File !== "undefined" && imageValue instanceof File ? (
        <p className="text-xs text-muted-foreground">{imageValue.name}</p>
      ) : null}
    </div>
  )
}
