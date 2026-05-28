import { PostCategory } from "@prisma/client"
import { Eye, MessageCircle } from "lucide-react"
import Link from "next/link"

import {
  formatDate,
  getCategoryLabel,
  getDisplayName,
} from "@/lib/community"

type PostListItem = {
  id: string
  title: string
  content: string
  category: PostCategory
  viewCount: number
  createdAt: Date
  author: {
    name: string | null
    email: string | null
  }
  _count: {
    comments: number
  }
}

type PostListProps = {
  posts: PostListItem[]
}

export function PostList({ posts }: PostListProps) {
  if (posts.length === 0) {
    return (
      <div className="rounded-lg border bg-background p-8 text-center text-sm leading-6 text-muted-foreground">
        아직 게시글이 없습니다. 첫 글을 남겨보세요.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      {posts.map((post) => (
        <Link
          key={post.id}
          href={`/community/${post.id}`}
          className="block border-b p-4 transition-colors last:border-b-0 hover:bg-muted/50"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1 text-foreground">
              {getCategoryLabel(post.category)}
            </span>
            <span className="min-w-0 max-w-full break-words">
              {getDisplayName(post.author)}
            </span>
            <span>{formatDate(post.createdAt)}</span>
          </div>

          <h2 className="mt-3 line-clamp-1 break-words text-base font-medium">
            {post.title}
          </h2>
          <p className="mt-1 line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
            {post.content}
          </p>

          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="size-3.5" />
              {post._count.comments}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5" />
              {post.viewCount}
            </span>
          </div>
        </Link>
      ))}
    </div>
  )
}
