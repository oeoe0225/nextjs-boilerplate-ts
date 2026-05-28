"use server"

import { Prisma } from "@prisma/client"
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

  const result = await db.post.updateMany({
    where: { id: postId, authorId: user.id },
    data: {
      title: validation.data.title,
      content: validation.data.content,
      category: validation.data.category,
    },
  })

  if (result.count === 0) {
    return { error: "게시글을 찾을 수 없거나 수정할 권한이 없습니다." }
  }

  revalidatePath("/community")
  revalidatePath(`/community/${postId}`)
  redirect(`/community/${postId}`)
}

export async function deletePost(postId: string) {
  const user = await requireUser()
  const result = await db.post.deleteMany({
    where: { id: postId, authorId: user.id },
  })

  if (result.count === 0) {
    redirect(`/community/${postId}`)
  }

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

  try {
    await db.comment.create({
      data: {
        content: validation.data.content,
        postId,
        authorId: user.id,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2003" || error.code === "P2025")
    ) {
      return { error: "게시글을 찾을 수 없습니다." }
    }

    throw error
  }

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

  const comment = await db.comment.findFirst({
    where: { id: commentId, authorId: user.id },
    select: {
      postId: true,
    },
  })

  if (!comment) {
    return { error: "댓글을 찾을 수 없거나 수정할 권한이 없습니다." }
  }

  const result = await db.comment.updateMany({
    where: { id: commentId, authorId: user.id },
    data: {
      content: validation.data.content,
    },
  })

  if (result.count === 0) {
    return { error: "댓글을 찾을 수 없거나 수정할 권한이 없습니다." }
  }

  revalidatePath(`/community/${comment.postId}`)
  return {}
}

export async function deleteComment(commentId: string) {
  const user = await requireUser()
  const comment = await db.comment.findFirst({
    where: { id: commentId, authorId: user.id },
    select: {
      postId: true,
    },
  })

  if (!comment) {
    return
  }

  const result = await db.comment.deleteMany({
    where: { id: commentId, authorId: user.id },
  })

  if (result.count > 0) {
    revalidatePath(`/community/${comment.postId}`)
  }
}

export async function incrementPostView(postId: string) {
  await requireUser()

  await db.post
    .update({
      where: { id: postId },
      data: { viewCount: { increment: 1 } },
      select: { id: true },
    })
    .catch((error: unknown) => {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return null
      }

      throw error
    })

  revalidatePath("/community")
  revalidatePath(`/community/${postId}`)
}
