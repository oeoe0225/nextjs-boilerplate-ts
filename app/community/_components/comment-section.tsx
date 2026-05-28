"use client"

import { useActionState, useState } from "react"

import { Button } from "@/components/ui/button"
import { formatDate, getDisplayName } from "@/lib/community"

import type { ActionState } from "../actions"
import { DeleteButton } from "./delete-button"

type CommentItem = {
  id: string
  content: string
  authorId: string
  createdAt: Date
  author: {
    name: string | null
    email: string | null
  }
}

type CommentSectionProps = {
  comments: CommentItem[]
  currentUserId: string
  createAction: (
    previousState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>
  updateAction: (
    commentId: string,
    previousState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>
  deleteAction: (commentId: string) => Promise<void>
}

export function CommentSection({
  comments,
  currentUserId,
  createAction,
  updateAction,
  deleteAction,
}: CommentSectionProps) {
  const [createState, createFormAction, createPending] = useActionState(
    createAction,
    {},
  )
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <section className="space-y-4 rounded-lg border bg-background p-4">
      <div>
        <h2 className="font-medium">댓글 {comments.length}</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          생각을 남기고 대화를 이어가세요.
        </p>
      </div>

      <form action={createFormAction} className="space-y-2">
        {createState.error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {createState.error}
          </p>
        ) : null}
        <textarea
          name="content"
          aria-label="댓글 내용"
          rows={3}
          maxLength={2000}
          className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="댓글을 입력하세요"
          required
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={createPending}>
            {createPending ? "등록 중..." : "댓글 등록"}
          </Button>
        </div>
      </form>

      <div className="divide-y">
        {comments.map((comment) => (
          <CommentRow
            key={comment.id}
            comment={comment}
            isOwner={comment.authorId === currentUserId}
            isEditing={editingId === comment.id}
            onEdit={() => setEditingId(comment.id)}
            onCancel={() => setEditingId(null)}
            updateAction={updateAction.bind(null, comment.id)}
            deleteAction={deleteAction.bind(null, comment.id)}
          />
        ))}
      </div>
    </section>
  )
}

function CommentRow({
  comment,
  isOwner,
  isEditing,
  onEdit,
  onCancel,
  updateAction,
  deleteAction,
}: {
  comment: CommentItem
  isOwner: boolean
  isEditing: boolean
  onEdit: () => void
  onCancel: () => void
  updateAction: (
    previousState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>
  deleteAction: () => Promise<void>
}) {
  const [state, formAction, pending] = useActionState(updateAction, {})

  return (
    <div className="space-y-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-sm">
          <span className="inline-block max-w-full break-words font-medium">
            {getDisplayName(comment.author)}
          </span>
          <span className="ml-2 text-muted-foreground">
            {formatDate(comment.createdAt)}
          </span>
        </div>

        {isOwner ? (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={isEditing ? onCancel : onEdit}
            >
              {isEditing ? "취소" : "수정"}
            </Button>
            <DeleteButton
              action={deleteAction}
              message="댓글을 삭제할까요?"
            />
          </div>
        ) : null}
      </div>

      {isEditing ? (
        <form action={formAction} className="space-y-2">
          {state.error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          <textarea
            name="content"
            aria-label="댓글 수정 내용"
            defaultValue={comment.content}
            rows={3}
            maxLength={2000}
            className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            required
          />
          <Button type="submit" disabled={pending} size="sm">
            {pending ? "저장 중..." : "댓글 저장"}
          </Button>
        </form>
      ) : (
        <p className="whitespace-pre-wrap break-words text-sm leading-6">
          {comment.content}
        </p>
      )}
    </div>
  )
}
