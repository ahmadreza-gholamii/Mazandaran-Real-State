"use client"

import { useId, useRef, useState } from "react"
import { LuFileUp, LuX } from "react-icons/lu"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function FileUpload({
  accept,
  multiple = false,
  disabled = false,
  maxSizeMB,
  onFilesChange,
  className,
  label = "Choose file",
  dropzoneText,
  maxSizeText,
}) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState("")

  function updateFiles(fileList) {
    const incoming = Array.from(fileList || [])
    const accepted = multiple ? incoming : incoming.slice(0, 1)
    const acceptedTypes = accept
      ?.split(",")
      .map((type) => type.trim().toLowerCase())
      .filter(Boolean)
    const invalidType = acceptedTypes?.length
      ? accepted.find((file) => {
          const fileType = file.type.toLowerCase()
          const fileName = file.name.toLowerCase()
          return !acceptedTypes.some((type) => {
            if (type.startsWith(".")) return fileName.endsWith(type)
            if (type.endsWith("/*")) return fileType.startsWith(type.slice(0, -1))
            return fileType === type
          })
        })
      : null
    const tooLarge = maxSizeMB !== undefined
      ? accepted.find((file) => file.size > maxSizeMB * 1024 * 1024)
      : null

    if (invalidType) {
      const message = `${invalidType.name} is not an accepted file type.`
      setError(message)
      onFilesChange?.([], message)
      return
    }

    if (tooLarge) {
      const message = `${tooLarge.name} exceeds the ${maxSizeMB} MB limit.`
      setError(message)
      onFilesChange?.([], message)
      return
    }

    setError("")
    setFiles(accepted)
    onFilesChange?.(accepted)
  }

  function removeFile(index) {
    const nextFiles = files.filter((_, fileIndex) => fileIndex !== index)
    setFiles(nextFiles)
    onFilesChange?.(nextFiles)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div
        className={cn(
          "grid min-h-36 place-items-center rounded-lg border border-dashed p-5 text-center transition-colors",
          dragging ? "border-primary bg-accent" : "border-border bg-muted/30",
          disabled && "pointer-events-none opacity-50",
        )}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (!disabled) updateFiles(event.dataTransfer.files)
        }}
      >
        <div className="grid justify-items-center gap-2">
          <LuFileUp aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {dropzoneText ??
              `Drop ${multiple ? "files" : "a file"} here, or choose from your device.`}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-lg px-4 text-sm font-semibold"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {label}
          </Button>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            className="sr-only"
            aria-label={label}
            onChange={(event) => updateFiles(event.target.files)}
          />
        </div>
      </div>
      {maxSizeMB !== undefined ? (
        <p className="text-xs text-muted-foreground">
          {maxSizeText ?? `Maximum file size: ${maxSizeMB} MB`}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {files.length ? (
        <ul className="grid gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}`}
              className="flex min-w-0 items-center justify-between gap-3 rounded-md border bg-card px-3 py-2 text-sm"
            >
              <span className="truncate">{file.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${file.name}`}
                onClick={() => removeFile(index)}
              >
                <LuX aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
