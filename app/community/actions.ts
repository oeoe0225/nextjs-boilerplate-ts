"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import {
  validateCommentInput,
  validatePostInput,
} from "@/lib/community"
import { db } from "@/lib/db"

export type ActionState = { error?: string }

async function requireUser() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  return session.user
}

export async function createPost(
  previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const validation = validatePostInput(formData)

  if (!validation.data) {
    return { error: validation.error }
  }

  const post = await db.post.create({
    data: {
      title: validation.data.title,
      content: validation.data.content,
      category: validation.data.category,
      authorId: user.id,
    },
    select: {
      id: true,
    },
  })

  revalidatePath("/community")
  redirect(`/community/${post.id}`)
}

export async function updatePost(
  postId: string,
  previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const validation = validatePostInput(formData)

  if (!validation.data) {
    return { error: validation.error }
  }

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { authorId: true },
  })

  if (!post) {
    return { error: "게시글을 찾을 수 없습니다." }
  }

  if (post.authorId !== user.id) {
    return { error: "이 게시글을 수정할 권한이 없습니다." }
  }

  await db.post.update({
    where: { id: postId },
    data: {
      title: validation.data.title,
      content: validation.data.content,
      category: validation.data.category,
    },
  })

  revalidatePath("/community")
  revalidatePath(`/community/${postId}`)
  redirect(`/community/${postId}`)
}

export async function deletePost(postId: string) {
  const user = await requireUser()
  const post = await db.post.findUnique({
    where: { id: postId },
    select: { authorId: true },
  })

  if (!post || post.authorId !== user.id) {
    redirect(`/community/${postId}`)
  }

  await db.post.delete({
    where: { id: postId },
  })

  revalidatePath("/community")
  redirect("/community")
}

export async function createComment(
  postId: string,
  previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const validation = validateCommentInput(formData)

  if (!validation.data) {
    return { error: validation.error }
  }

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { id: true },
  })

  if (!post) {
    return { error: "게시글을 찾을 수 없습니다." }
  }

  await db.comment.create({
    data: {
      content: validation.data.content,
      postId,
      authorId: user.id,
    },
  })

  revalidatePath(`/community/${postId}`)
  return {}
}

export async function updateComment(
  commentId: string,
  previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const validation = validateCommentInput(formData)

  if (!validation.data) {
    return { error: validation.error }
  }

  const comment = await db.comment.findUnique({
    where: { id: commentId },
    select: {
      authorId: true,
      postId: true,
    },
  })

  if (!comment) {
    return { error: "댓글을 찾을 수 없습니다." }
  }

  if (comment.authorId !== user.id) {
    return { error: "이 댓글을 수정할 권한이 없습니다." }
  }

  await db.comment.update({
    where: { id: commentId },
    data: {
      content: validation.data.content,
    },
  })

  revalidatePath(`/community/${comment.postId}`)
  return {}
}

export async function deleteComment(commentId: string) {
  const user = await requireUser()
  const comment = await db.comment.findUnique({
    where: { id: commentId },
    select: {
      authorId: true,
      postId: true,
    },
  })

  if (!comment || comment.authorId !== user.id) {
    return
  }

  await db.comment.delete({
    where: { id: commentId },
  })

  revalidatePath(`/community/${comment.postId}`)
}
