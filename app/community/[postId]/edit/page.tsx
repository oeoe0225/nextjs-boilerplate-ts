import { notFound, redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"

import { updatePost } from "../../actions"
import { CategoryNav } from "../../_components/category-nav"
import { CommunityShell } from "../../_components/community-shell"
import { PostForm } from "../../_components/post-form"

type EditPostPageProps = {
  params: Promise<{
    postId: string
  }>
}

export default async function EditPostPage({ params }: EditPostPageProps) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const { postId } = await params
  const post = await db.post.findUnique({
    where: { id: postId },
    select: {
      title: true,
      content: true,
      category: true,
      authorId: true,
    },
  })

  if (!post) {
    notFound()
  }

  if (post.authorId !== session.user.id) {
    redirect(`/community/${postId}`)
  }

  return (
    <CommunityShell
      title="글 수정"
      description="작성한 글의 제목, 카테고리, 본문을 수정하세요."
      sidebar={<CategoryNav activeCategory={post.category} />}
    >
      <PostForm
        action={updatePost.bind(null, postId)}
        submitLabel="저장하기"
        defaultValues={post}
      />
    </CommunityShell>
  )
}
