"use client"

import { useEffect, useTransition } from "react"

import { incrementPostView } from "../actions"

export function ViewRecorder({ postId }: { postId: string }) {
  const [, startTransition] = useTransition()

  useEffect(() => {
    startTransition(() => {
      void incrementPostView(postId)
    })
  }, [postId])

  return null
}
