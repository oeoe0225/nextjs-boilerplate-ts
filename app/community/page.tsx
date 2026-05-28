import Link from "next/link"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import {
  COMMUNITY_POST_LIMIT,
  RECENT_COMMENT_LIMIT,
  getCategoryFromSlug,
  getCategoryLabel,
  getDisplayName,
} from "@/lib/community"
import { db } from "@/lib/db"

import { CategoryNav } from "./_components/category-nav"
import { CommunityShell } from "./_components/community-shell"
import { PostList } from "./_components/post-list"

type CommunityPageProps = {
  searchParams: Promise<{
    category?: string | string[]
  }>
}

export default async function CommunityPage({
  searchParams,
}: CommunityPageProps) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const { category: categorySlug } = await searchParams
  const category = getCategoryFromSlug(categorySlug)

  const [posts, recentComments] = await Promise.all([
    db.post.findMany({
      where: category ? { category } : undefined,
      orderBy: { createdAt: "desc" },
      take: COMMUNITY_POST_LIMIT,
      include: {
        author: { select: { name: true, email: true } },
        _count: { select: { comments: true } },
      },
    }),
    db.comment.findMany({
      orderBy: { createdAt: "desc" },
      take: RECENT_COMMENT_LIMIT,
      include: {
        author: { select: { name: true, email: true } },
        post: { select: { id: true, title: true } },
      },
    }),
  ])

  const title = category ? getCategoryLabel(category) : "전체글"

  return (
    <CommunityShell
      title={title}
      description="회원들과 글과 댓글로 이야기를 나누는 공간입니다."
      sidebar={<CategoryNav activeCategory={category} />}
      aside={
        <div className="space-y-4">
          <section className="rounded-lg border bg-background p-4">
            <h2 className="text-sm font-medium">내 정보</h2>
            <p className="mt-2 break-words text-sm text-muted-foreground">
              {getDisplayName(session.user)}
            </p>
          </section>

          <section className="rounded-lg border bg-background p-4">
            <h2 className="text-sm font-medium">최근 댓글</h2>
            <div className="mt-3 space-y-3">
              {recentComments.length === 0 ? (
                <p className="text-sm leading-6 text-muted-foreground">
                  아직 댓글이 없습니다.
                </p>
              ) : (
                recentComments.map((comment) => (
                  <Link
                    key={comment.id}
                    href={`/community/${comment.post.id}`}
                    className="block rounded-md p-2 text-sm transition-colors hover:bg-muted"
                  >
                    <span className="line-clamp-1 break-words font-medium">
                      {comment.post.title}
                    </span>
                    <span className="mt-1 line-clamp-2 break-words text-muted-foreground">
                      {comment.content}
                    </span>
                    <span className="mt-1 block break-words text-xs text-muted-foreground">
                      {getDisplayName(comment.author)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      }
    >
      <PostList posts={posts} />
    </CommunityShell>
  )
}
