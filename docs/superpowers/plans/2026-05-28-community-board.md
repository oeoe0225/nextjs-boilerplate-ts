# Community Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a members-only cafe-style community board with fixed categories, posts, comments, author-only edit/delete, and a modern dashboard-style UI.

**Architecture:** Use Next.js App Router Server Components for data fetching and Server Actions for mutations. Prisma models store posts and comments in Neon/PostgreSQL, connected to the existing Auth.js `User`. Keep community-specific UI under `app/community/_components/` and shared category/query helpers in `lib/community.ts`.

**Tech Stack:** Next.js 16, React 19, TypeScript, Auth.js v5, Prisma 5, Neon PostgreSQL, Tailwind CSS v4, existing shadcn-style `Button` and `Card`.

---

## File Map

| File | Purpose |
| --- | --- |
| `prisma/schema.prisma` | Add `PostCategory`, `Post`, `Comment`, and `User` relations |
| `lib/auth.ts` | Expose the Auth.js user id on `session.user.id` |
| `types/next-auth.d.ts` | Type augmentation for `session.user.id` |
| `lib/community.ts` | Category constants, labels, validators, query helpers, formatting helpers |
| `app/community/actions.ts` | Server Actions for post/comment CRUD |
| `app/community/_components/community-shell.tsx` | Responsive community page frame |
| `app/community/_components/category-nav.tsx` | Category navigation |
| `app/community/_components/post-list.tsx` | Compact post feed |
| `app/community/_components/post-form.tsx` | Create/edit post form |
| `app/community/_components/comment-section.tsx` | Comment list and create/edit/delete forms |
| `app/community/_components/delete-button.tsx` | Client confirmation wrapper for destructive actions |
| `app/community/page.tsx` | Members-only board list page |
| `app/community/new/page.tsx` | Create post page |
| `app/community/[postId]/page.tsx` | Post detail page with comments |
| `app/community/[postId]/edit/page.tsx` | Edit post page |
| `app/page.tsx` | Add link from signed-in home page to community |

---

### Task 1: Add Prisma Community Models

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Update `User` relations**

Add `posts` and `comments` to the existing `User` model:

```prisma
model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  accounts      Account[]
  sessions      Session[]
  posts         Post[]
  comments      Comment[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}
```

- [ ] **Step 2: Add category enum and models**

Append these definitions after `VerificationToken`:

```prisma
enum PostCategory {
  FREE
  QUESTION
  NOTICE
}

model Post {
  id        String       @id @default(cuid())
  title     String
  content   String
  category  PostCategory
  viewCount Int          @default(0)
  authorId  String
  author    User         @relation(fields: [authorId], references: [id], onDelete: Cascade)
  comments  Comment[]
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt

  @@index([category, createdAt])
  @@index([authorId])
}

model Comment {
  id        String   @id @default(cuid())
  content   String
  postId    String
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  authorId  String
  author    User     @relation(fields: [authorId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([postId, createdAt])
  @@index([authorId])
}
```

- [ ] **Step 3: Format and generate Prisma Client**

Run:

```bash
corepack pnpm@10.28.0 exec prisma format
corepack pnpm@10.28.0 exec prisma generate
```

Expected:

```text
Generated Prisma Client
```

- [ ] **Step 4: Push schema to development Neon database**

Run:

```bash
corepack pnpm@10.28.0 exec prisma db push
```

Expected:

```text
Your database is now in sync with your Prisma schema.
```

- [ ] **Step 5: Verify types**

Run:

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 6: Commit**

```bash
git add prisma/schema.prisma
git commit -m "feat: add community board database models"
```

---

### Task 2: Add Session User Id Support

**Files:**
- Modify: `lib/auth.ts`
- Create: `types/next-auth.d.ts`

- [ ] **Step 1: Add Auth.js session callback**

In `lib/auth.ts`, add `callbacks` before `pages`:

```ts
export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(db),
  providers: [
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id
      return session
    },
  },
  pages: {
    signIn: "/login",
    error: "/error",
  },
})
```

- [ ] **Step 2: Create `types/next-auth.d.ts`**

```ts
import type { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
    } & DefaultSession["user"]
  }
}
```

- [ ] **Step 3: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add lib/auth.ts types/next-auth.d.ts
git commit -m "feat: expose auth user id in session"
```

---

### Task 3: Add Community Constants And Helpers

**Files:**
- Create: `lib/community.ts`

- [ ] **Step 1: Create `lib/community.ts`**

```ts
import { PostCategory } from "@prisma/client"

export const COMMUNITY_POST_LIMIT = 30
export const RECENT_COMMENT_LIMIT = 5
export const POST_TITLE_MAX_LENGTH = 120
export const POST_CONTENT_MAX_LENGTH = 10_000
export const COMMENT_CONTENT_MAX_LENGTH = 2_000

export const CATEGORY_OPTIONS = [
  {
    value: PostCategory.FREE,
    slug: "free",
    label: "자유게시판",
    description: "가볍게 이야기를 나누는 공간",
  },
  {
    value: PostCategory.QUESTION,
    slug: "question",
    label: "질문게시판",
    description: "궁금한 것을 묻고 답하는 공간",
  },
  {
    value: PostCategory.NOTICE,
    slug: "notice",
    label: "공지사항",
    description: "중요한 소식을 남기는 공간",
  },
] as const

export type CategorySlug = (typeof CATEGORY_OPTIONS)[number]["slug"]

export function getCategoryFromSlug(slug?: string | string[]) {
  const value = Array.isArray(slug) ? slug[0] : slug
  return CATEGORY_OPTIONS.find((category) => category.slug === value)?.value
}

export function getCategorySlug(category: PostCategory) {
  return CATEGORY_OPTIONS.find((option) => option.value === category)?.slug ?? "free"
}

export function getCategoryLabel(category: PostCategory) {
  return (
    CATEGORY_OPTIONS.find((option) => option.value === category)?.label ??
    "자유게시판"
  )
}

export function parseCategory(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return null
  }

  return Object.values(PostCategory).includes(value as PostCategory)
    ? (value as PostCategory)
    : null
}

export function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : ""
}

export function validatePostInput(formData: FormData) {
  const title = normalizeText(formData.get("title"))
  const content = normalizeText(formData.get("content"))
  const category = parseCategory(formData.get("category"))

  if (!category) {
    return { error: "카테고리를 선택해주세요." }
  }

  if (!title) {
    return { error: "제목을 입력해주세요." }
  }

  if (title.length > POST_TITLE_MAX_LENGTH) {
    return { error: `제목은 ${POST_TITLE_MAX_LENGTH}자 이하로 입력해주세요.` }
  }

  if (!content) {
    return { error: "본문을 입력해주세요." }
  }

  if (content.length > POST_CONTENT_MAX_LENGTH) {
    return { error: `본문은 ${POST_CONTENT_MAX_LENGTH}자 이하로 입력해주세요.` }
  }

  return { data: { title, content, category } }
}

export function validateCommentInput(formData: FormData) {
  const content = normalizeText(formData.get("content"))

  if (!content) {
    return { error: "댓글을 입력해주세요." }
  }

  if (content.length > COMMENT_CONTENT_MAX_LENGTH) {
    return { error: `댓글은 ${COMMENT_CONTENT_MAX_LENGTH}자 이하로 입력해주세요.` }
  }

  return { data: { content } }
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

export function getDisplayName(user: {
  name?: string | null
  email?: string | null
}) {
  return user.name ?? user.email ?? "익명"
}
```

- [ ] **Step 2: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add lib/community.ts
git commit -m "feat: add community board helpers"
```

---

### Task 4: Add Server Actions

**Files:**
- Create: `app/community/actions.ts`

- [ ] **Step 1: Create `app/community/actions.ts`**

```ts
"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { validateCommentInput, validatePostInput } from "@/lib/community"

export type ActionState = {
  error?: string
}

async function requireUser() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  return session.user
}

export async function createPost(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const result = validatePostInput(formData)

  if ("error" in result) {
    return { error: result.error }
  }

  const post = await db.post.create({
    data: {
      ...result.data,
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
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const result = validatePostInput(formData)

  if ("error" in result) {
    return { error: result.error }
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
    data: result.data,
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
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const result = validateCommentInput(formData)

  if ("error" in result) {
    return { error: result.error }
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
      content: result.data.content,
      postId,
      authorId: user.id,
    },
  })

  revalidatePath(`/community/${postId}`)
  return {}
}

export async function updateComment(
  commentId: string,
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const result = validateCommentInput(formData)

  if ("error" in result) {
    return { error: result.error }
  }

  const comment = await db.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  })

  if (!comment) {
    return { error: "댓글을 찾을 수 없습니다." }
  }

  if (comment.authorId !== user.id) {
    return { error: "이 댓글을 수정할 권한이 없습니다." }
  }

  await db.comment.update({
    where: { id: commentId },
    data: { content: result.data.content },
  })

  revalidatePath(`/community/${comment.postId}`)
  return {}
}

export async function deleteComment(commentId: string) {
  const user = await requireUser()
  const comment = await db.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  })

  if (!comment || comment.authorId !== user.id) {
    return
  }

  await db.comment.delete({
    where: { id: commentId },
  })

  revalidatePath(`/community/${comment.postId}`)
}
```

- [ ] **Step 2: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add app/community/actions.ts
git commit -m "feat: add community server actions"
```

---

### Task 5: Add Community UI Components

**Files:**
- Create: `app/community/_components/community-shell.tsx`
- Create: `app/community/_components/category-nav.tsx`
- Create: `app/community/_components/post-list.tsx`
- Create: `app/community/_components/post-form.tsx`
- Create: `app/community/_components/delete-button.tsx`
- Create: `app/community/_components/comment-section.tsx`

- [ ] **Step 1: Create `community-shell.tsx`**

```tsx
import Link from "next/link"
import { Button } from "@/components/ui/button"

type CommunityShellProps = {
  title: string
  description?: string
  children: React.ReactNode
  sidebar: React.ReactNode
  aside?: React.ReactNode
}

export function CommunityShell({
  title,
  description,
  children,
  sidebar,
  aside,
}: CommunityShellProps) {
  return (
    <main className="min-h-screen bg-muted/20">
      <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-4 md:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)_280px]">
        <aside className="md:sticky md:top-4 md:h-[calc(100vh-2rem)]">
          {sidebar}
        </aside>
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-normal">{title}</h1>
              {description ? (
                <p className="text-sm text-muted-foreground">{description}</p>
              ) : null}
            </div>
            <Link href="/community/new">
              <Button>글쓰기</Button>
            </Link>
          </div>
          {children}
        </section>
        {aside ? (
          <aside className="hidden space-y-4 lg:block">{aside}</aside>
        ) : null}
      </div>
    </main>
  )
}
```

- [ ] **Step 2: Create `category-nav.tsx`**

```tsx
import Link from "next/link"
import { PostCategory } from "@prisma/client"
import { CATEGORY_OPTIONS } from "@/lib/community"
import { cn } from "@/lib/utils"

type CategoryNavProps = {
  activeCategory?: PostCategory
}

export function CategoryNav({ activeCategory }: CategoryNavProps) {
  const items = [
    { href: "/community", label: "전체글", active: !activeCategory },
    ...CATEGORY_OPTIONS.map((category) => ({
      href: `/community?category=${category.slug}`,
      label: category.label,
      active: activeCategory === category.value,
    })),
  ]

  return (
    <nav className="flex gap-2 overflow-x-auto rounded-lg border bg-background p-2 md:flex-col md:overflow-visible">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "shrink-0 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            item.active && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
```

- [ ] **Step 3: Create `post-list.tsx`**

```tsx
import Link from "next/link"
import { MessageCircle, Eye } from "lucide-react"
import { PostCategory } from "@prisma/client"
import { formatDate, getCategoryLabel, getDisplayName } from "@/lib/community"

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

export function PostList({ posts }: { posts: PostListItem[] }) {
  if (posts.length === 0) {
    return (
      <div className="rounded-lg border bg-background p-8 text-center text-sm text-muted-foreground">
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
            <span>{getDisplayName(post.author)}</span>
            <span>{formatDate(post.createdAt)}</span>
          </div>
          <h2 className="mt-3 line-clamp-1 text-base font-medium">
            {post.title}
          </h2>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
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
```

- [ ] **Step 4: Create `post-form.tsx`**

```tsx
"use client"

import { useActionState } from "react"
import { PostCategory } from "@prisma/client"
import { Button } from "@/components/ui/button"
import { CATEGORY_OPTIONS } from "@/lib/community"
import type { ActionState } from "../actions"

type PostFormProps = {
  action: (
    previousState: ActionState,
    formData: FormData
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
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium">카테고리</span>
        <select
          name="category"
          defaultValue={defaultValues?.category ?? PostCategory.FREE}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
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
          defaultValue={defaultValues?.title}
          maxLength={120}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="제목을 입력하세요"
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
```

- [ ] **Step 5: Create `delete-button.tsx`**

```tsx
"use client"

import { Button } from "@/components/ui/button"

type DeleteButtonProps = {
  action: () => Promise<void>
  label?: string
  message: string
}

export function DeleteButton({
  action,
  label = "삭제",
  message,
}: DeleteButtonProps) {
  return (
    <form
      action={async () => {
        if (confirm(message)) {
          await action()
        }
      }}
    >
      <Button type="submit" variant="destructive" size="sm">
        {label}
      </Button>
    </form>
  )
}
```

- [ ] **Step 6: Create `comment-section.tsx`**

```tsx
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
    formData: FormData
  ) => Promise<ActionState>
  updateAction: (
    commentId: string,
    previousState: ActionState,
    formData: FormData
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
    {}
  )
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <section className="space-y-4 rounded-lg border bg-background p-4">
      <div>
        <h2 className="font-medium">댓글 {comments.length}</h2>
        <p className="text-sm text-muted-foreground">
          서로에게 도움이 되는 댓글을 남겨주세요.
        </p>
      </div>

      <form action={createFormAction} className="space-y-2">
        {createState.error ? (
          <p className="text-sm text-destructive">{createState.error}</p>
        ) : null}
        <textarea
          name="content"
          rows={3}
          maxLength={2000}
          className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6"
          placeholder="댓글을 입력하세요"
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
    formData: FormData
  ) => Promise<ActionState>
  deleteAction: () => Promise<void>
}) {
  const [state, formAction, pending] = useActionState(updateAction, {})

  return (
    <div className="space-y-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          <span className="font-medium">{getDisplayName(comment.author)}</span>
          <span className="ml-2 text-muted-foreground">
            {formatDate(comment.createdAt)}
          </span>
        </div>
        {isOwner ? (
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={isEditing ? onCancel : onEdit}>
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
            <p className="text-sm text-destructive">{state.error}</p>
          ) : null}
          <textarea
            name="content"
            defaultValue={comment.content}
            rows={3}
            maxLength={2000}
            className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6"
          />
          <Button type="submit" disabled={pending} size="sm">
            {pending ? "저장 중..." : "댓글 저장"}
          </Button>
        </form>
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-6">{comment.content}</p>
      )}
    </div>
  )
}
```

- [ ] **Step 7: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 8: Commit**

```bash
git add app/community/_components
git commit -m "feat: add community board UI components"
```

---

### Task 6: Add Community List Page

**Files:**
- Create: `app/community/page.tsx`

- [ ] **Step 1: Create `app/community/page.tsx`**

```tsx
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import {
  COMMUNITY_POST_LIMIT,
  RECENT_COMMENT_LIMIT,
  getCategoryFromSlug,
  getCategoryLabel,
  getDisplayName,
} from "@/lib/community"
import { CategoryNav } from "./_components/category-nav"
import { CommunityShell } from "./_components/community-shell"
import { PostList } from "./_components/post-list"

type CommunityPageProps = {
  searchParams: Promise<{
    category?: string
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
            <p className="mt-2 text-sm text-muted-foreground">
              {getDisplayName(session.user)}
            </p>
          </section>
          <section className="rounded-lg border bg-background p-4">
            <h2 className="text-sm font-medium">최근 댓글</h2>
            <div className="mt-3 space-y-3">
              {recentComments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  아직 댓글이 없습니다.
                </p>
              ) : (
                recentComments.map((comment) => (
                  <a
                    key={comment.id}
                    href={`/community/${comment.post.id}`}
                    className="block text-sm"
                  >
                    <span className="line-clamp-1 font-medium">
                      {comment.post.title}
                    </span>
                    <span className="line-clamp-1 text-muted-foreground">
                      {comment.content}
                    </span>
                  </a>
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
```

- [ ] **Step 2: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add app/community/page.tsx
git commit -m "feat: add community post list page"
```

---

### Task 7: Add Create And Edit Post Pages

**Files:**
- Create: `app/community/new/page.tsx`
- Create: `app/community/[postId]/edit/page.tsx`

- [ ] **Step 1: Create `app/community/new/page.tsx`**

```tsx
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { CategoryNav } from "../_components/category-nav"
import { CommunityShell } from "../_components/community-shell"
import { PostForm } from "../_components/post-form"
import { createPost } from "../actions"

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
```

- [ ] **Step 2: Create `app/community/[postId]/edit/page.tsx`**

```tsx
import { notFound, redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { CategoryNav } from "../../_components/category-nav"
import { CommunityShell } from "../../_components/community-shell"
import { PostForm } from "../../_components/post-form"
import { updatePost } from "../../actions"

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
```

- [ ] **Step 3: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add app/community/new app/community/[postId]/edit
git commit -m "feat: add community post create and edit pages"
```

---

### Task 8: Add Post Detail And Comments Page

**Files:**
- Create: `app/community/[postId]/page.tsx`

- [ ] **Step 1: Create `app/community/[postId]/page.tsx`**

```tsx
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Edit, Eye, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { formatDate, getCategoryLabel, getDisplayName } from "@/lib/community"
import { CategoryNav } from "../_components/category-nav"
import { CommentSection } from "../_components/comment-section"
import { CommunityShell } from "../_components/community-shell"
import { DeleteButton } from "../_components/delete-button"
import { createComment, deleteComment, deletePost, updateComment } from "../actions"

type PostDetailPageProps = {
  params: Promise<{
    postId: string
  }>
}

export default async function PostDetailPage({ params }: PostDetailPageProps) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const { postId } = await params

  const post = await db.post.update({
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
  }).catch(() => null)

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
            <span>{getDisplayName(post.author)}</span>
            <span>{formatDate(post.createdAt)}</span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="text-2xl font-semibold tracking-normal">
              {post.title}
            </h1>
            {isOwner ? (
              <div className="flex gap-2">
                <Link href={`/community/${post.id}/edit`}>
                  <Button variant="outline" size="sm">
                    <Edit className="size-4" />
                    수정
                  </Button>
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
        <div className="whitespace-pre-wrap border-t pt-5 text-sm leading-7">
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
```

- [ ] **Step 2: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add app/community/[postId]/page.tsx
git commit -m "feat: add community post detail page"
```

---

### Task 9: Link Home Page To Community

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Replace signed-in home content**

Inside the `session ? (...)` branch in `app/page.tsx`, render a community link before the sign-out form:

```tsx
<>
  <p className="text-sm text-muted-foreground">
    Signed in as {session.user?.email}
  </p>
  <a href="/community">
    <Button>커뮤니티 입장</Button>
  </a>
  <form
    action={async () => {
      "use server"
      await signOut({ redirectTo: "/" })
    }}
  >
    <Button type="submit" variant="outline">
      Sign out
    </Button>
  </form>
</>
```

- [ ] **Step 2: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: link signed-in users to community"
```

---

### Task 10: Final Verification

**Files:** None

- [ ] **Step 1: Run type-check**

```bash
corepack pnpm@10.28.0 run type-check
```

Expected: exit code 0.

- [ ] **Step 2: Run production build**

```bash
corepack pnpm@10.28.0 run build
```

Expected:

```text
Compiled successfully
```

- [ ] **Step 3: Run Prisma schema sync**

```bash
corepack pnpm@10.28.0 exec prisma db push
```

Expected:

```text
Your database is now in sync with your Prisma schema.
```

- [ ] **Step 4: Manual smoke test**

Run:

```bash
corepack pnpm@10.28.0 run dev
```

Verify:

- Signed-out `/community` redirects to `/login`
- Signed-in user opens `/community`
- User creates a Free Board post
- Post appears on `/community`
- Post detail shows title, body, author, date, view count, comment count
- User creates a comment
- Comment appears under the post
- User can edit their post
- User can delete their own comment
- User can delete their own post

- [ ] **Step 5: Commit verification notes if any docs changed**

If no files changed during verification, skip this step. If docs were updated, run:

```bash
git add README.md docs
git commit -m "docs: update community board notes"
```
