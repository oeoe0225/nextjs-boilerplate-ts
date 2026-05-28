import { Prisma } from "@prisma/client"
import { Edit, Eye, MessageCircle } from "lucide-react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"
import { auth } from "@/lib/auth"
import {
  formatDate,
  getCategoryLabel,
  getDisplayName,
} from "@/lib/community"
import { db } from "@/lib/db"
import { cn } from "@/lib/utils"

import {
  createComment,
  deleteComment,
  deletePost,
  updateComment,
} from "../actions"
import { CategoryNav } from "../_components/category-nav"
import { CommentSection } from "../_components/comment-section"
import { CommunityShell } from "../_components/community-shell"
import { DeleteButton } from "../_components/delete-button"

type PostDetailPageProps = {
  params: Promise<{
    postId: string
  }>
}

export default async function PostDetailPage({
  params,
}: PostDetailPageProps) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const { postId } = await params
  const post = await db.post
    .update({
      where: { id: postId },
      data: { viewCount: { increment: 1 } },
      include: {
        author: { select: { name: true, email: true } },
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            author: { select: { name: true, email: true } },
          },
        },
        _count: { select: { comments: true } },
      },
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

  if (!post) {
    notFound()
  }

  const isOwner = post.authorId === session.user.id

  return (
    <CommunityShell
      title={getCategoryLabel(post.category)}
      description="게시글을 읽고 댓글을 남겨보세요."
      sidebar={<CategoryNav activeCategory={post.category} />}
    >
      <article className="space-y-4 rounded-lg border bg-background p-5">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1 text-foreground">
              {getCategoryLabel(post.category)}
            </span>
            <span className="min-w-0 max-w-full break-words">
              {getDisplayName(post.author)}
            </span>
            <span>{formatDate(post.createdAt)}</span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-normal">
              {post.title}
            </h1>

            {isOwner ? (
              <div className="flex shrink-0 gap-2">
                <Link
                  href={`/community/${post.id}/edit`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <Edit className="size-4" />
                  수정
                </Link>
                <DeleteButton
                  action={deletePost.bind(null, post.id)}
                  message="게시글을 삭제할까요?"
                />
              </div>
            ) : null}
          </div>

          <div className="flex gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="size-3.5" />
              {post._count.comments}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5" />
              {post.viewCount}
            </span>
          </div>
        </header>

        <div className="whitespace-pre-wrap break-words border-t pt-5 text-sm leading-7">
          {post.content}
        </div>
      </article>

      <CommentSection
        comments={post.comments}
        currentUserId={session.user.id}
        createAction={createComment.bind(null, post.id)}
        updateAction={updateComment}
        deleteAction={deleteComment}
      />
    </CommunityShell>
  )
}
