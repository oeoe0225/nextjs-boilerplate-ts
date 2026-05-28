import type { PostCategory } from "@prisma/client"

export const COMMUNITY_POST_LIMIT = 30
export const RECENT_COMMENT_LIMIT = 5
export const POST_TITLE_MAX_LENGTH = 120
export const POST_CONTENT_MAX_LENGTH = 10_000
export const COMMENT_CONTENT_MAX_LENGTH = 2_000

export const CATEGORY_OPTIONS = [
  {
    value: "FREE" as PostCategory,
    slug: "free",
    label: "자유게시판",
    description: "자유롭게 이야기를 나누는 공간",
  },
  {
    value: "QUESTION" as PostCategory,
    slug: "question",
    label: "질문게시판",
    description: "궁금한 것을 묻고 답하는 공간",
  },
  {
    value: "NOTICE" as PostCategory,
    slug: "notice",
    label: "공지사항",
    description: "중요한 소식을 확인하는 공간",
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

  return CATEGORY_OPTIONS.some((category) => category.value === value)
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
    timeZone: "Asia/Seoul",
  }).format(date)
}

export function getDisplayName(user: {
  name?: string | null
  email?: string | null
}) {
  return user.name ?? user.email ?? "익명"
}
