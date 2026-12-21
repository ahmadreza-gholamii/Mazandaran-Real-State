"use client"

import { useEffect, useState } from "react"
import { LuCommand } from "react-icons/lu"

import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"

export function CommandMenu({
  actions = [],
  placeholder = "Type a command or search...",
  label = "Open command menu",
  groups = [],
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const sections = groups.length ? groups : [{ label: undefined, actions }]

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <LuCommand aria-hidden="true" />
        {label}
        <kbd className="ms-2 hidden rounded border bg-muted px-1.5 py-0.5 text-[0.65rem] text-muted-foreground sm:inline">
          Ctrl K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Command menu"
        description="Search and run an available command."
      >
        <CommandInput placeholder={placeholder} />
        <CommandList>
          <CommandEmpty>No matching commands.</CommandEmpty>
          {sections.map((section, index) => (
            <CommandGroup key={section.label ?? index} heading={section.label}>
              {section.actions.map((action) => (
                <CommandItem
                  key={action.value ?? action.label}
                  value={`${action.label} ${action.value ?? ""}`}
                  onSelect={() => {
                    action.onSelect?.()
                    setOpen(false)
                  }}
                >
                  {action.icon ? <action.icon aria-hidden="true" /> : null}
                  <span>{action.label}</span>
                  {action.shortcut ? (
                    <CommandShortcut>{action.shortcut}</CommandShortcut>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  )
}
