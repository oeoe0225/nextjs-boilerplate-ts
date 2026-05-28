import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"

import { createPost } from "../actions"
import { CategoryNav } from "../_components/category-nav"
import { CommunityShell } from "../_components/community-shell"
import { PostForm } from "../_components/post-form"

export default async function NewPostPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  return (
    <CommunityShell
      title="글쓰기"
      description="카테고리를 고르고 새 글을 작성하세요."
      sidebar={<CategoryNav />}
    >
      <PostForm action={createPost} submitLabel="등록하기" />
    </CommunityShell>
  )
}
