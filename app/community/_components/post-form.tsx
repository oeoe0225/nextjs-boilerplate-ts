"use client"

import type { PostCategory } from "@prisma/client"
import { useActionState } from "react"

import { Button } from "@/components/ui/button"
import { CATEGORY_OPTIONS } from "@/lib/community"

import type { ActionState } from "../actions"

type PostFormProps = {
  action: (
    previousState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>
  submitLabel: string
  defaultValues?: {
    title: string
    content: string
    category: PostCategory
  }
}

export function PostForm({
  action,
  submitLabel,
  defaultValues,
}: PostFormProps) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="space-y-4 rounded-lg border bg-background p-4">
      {state.error ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium">카테고리</span>
        <select
          name="category"
          defaultValue={defaultValues?.category ?? CATEGORY_OPTIONS[0].value}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          required
        >
          {CATEGORY_OPTIONS.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">제목</span>
        <input
          name="title"
          type="text"
          defaultValue={defaultValues?.title}
          maxLength={120}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="제목을 입력하세요"
          required
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">본문</span>
        <textarea
          name="content"
          defaultValue={defaultValues?.content}
          maxLength={10000}
          rows={14}
          className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="내용을 입력하세요"
          required
        />
      </label>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => history.back()}>
          취소
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
