"use client"

import { useTransition } from "react"

import { Button } from "@/components/ui/button"

type DeleteButtonProps = {
  action: () => Promise<void>
  label?: string
  message: string
}

export function DeleteButton({
  action,
  label = "삭제",
  message,
}: DeleteButtonProps) {
  const [pending, beginTransition] = useTransition()

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm(message)) {
          return
        }

        beginTransition(() => {
          void action()
        })
      }}
    >
      {pending ? "삭제 중..." : label}
    </Button>
  )
}
