# Community Board Design Spec

**Date:** 2026-05-28
**Status:** Draft for user review

## Overview

Add a members-only cafe-style community board to the existing Next.js boilerplate. The first version should feel like a modern private community: easy to scan, category-based, and focused on writing posts and comments without adding heavy moderation or editor complexity.

The feature builds on the existing stack:

- Next.js 16 App Router
- Auth.js v5 with Google sign-in
- Prisma
- Neon PostgreSQL
- Tailwind CSS v4 and shadcn-style components

## Scope

Included in the first version:

- Members-only access to all community pages
- Three fixed categories: Free Board, Questions, Notices
- Post list with category filtering
- Post detail page
- Post create, edit, and delete
- One-level comments
- Comment create, edit, and delete
- Author-only edit/delete permissions for posts and comments
- View count on posts
- Comment count on post list items
- Modern dashboard-style UI with sidebar navigation, dense post feed, and a supporting right panel

Excluded from the first version:

- Public read-only access
- Admin-only notice writing
- Role-based permissions
- Nested replies
- Likes, reactions, reports, bookmarks
- Rich text or Markdown editor
- Search
- File/image uploads
- Pagination beyond showing the 30 most recent posts

## Product Behavior

All community pages require authentication. If a visitor is not signed in and opens `/community`, `/community/new`, or a post detail route, the app redirects them to `/login`.

Signed-in users can read all posts and comments. Any signed-in user can create posts in all three categories, including Notices. A user can edit or delete only their own posts and comments.

Posts use a simple title and plain textarea body. Comments use a simple textarea body. Content is rendered as plain text with preserved line breaks. The app does not render user-provided HTML.

## Routes

| Route | Purpose |
| --- | --- |
| `/community` | Members-only post list |
| `/community?category=free` | Free Board filtered list |
| `/community?category=question` | Questions filtered list |
| `/community?category=notice` | Notices filtered list |
| `/community/new` | Create post |
| `/community/[postId]` | Post detail and comments |
| `/community/[postId]/edit` | Edit post |

Comment create/edit/delete can happen on the post detail page through Server Actions.

## Data Model

Add a `PostCategory` enum:

```prisma
enum PostCategory {
  FREE
  QUESTION
  NOTICE
}
```

Add `Post`:

```prisma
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
}
```

Add `Comment`:

```prisma
model Comment {
  id        String   @id @default(cuid())
  content   String
  postId    String
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  authorId  String
  author    User     @relation(fields: [authorId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Extend `User`:

```prisma
posts    Post[]
comments Comment[]
```

Recommended indexes:

```prisma
@@index([category, createdAt])
@@index([authorId])
```

For comments:

```prisma
@@index([postId, createdAt])
@@index([authorId])
```

## Architecture

Use Server Components for page data fetching and Server Actions for mutations.

Primary modules:

| File or Folder | Purpose |
| --- | --- |
| `app/community/page.tsx` | List page, auth gate, category filter |
| `app/community/new/page.tsx` | Create post page |
| `app/community/[postId]/page.tsx` | Detail page, view count, comments |
| `app/community/[postId]/edit/page.tsx` | Edit post page |
| `app/community/actions.ts` | Post and comment Server Actions |
| `app/community/_components/` | Community-specific UI components |
| `lib/community.ts` | Shared query helpers and category constants |
| `prisma/schema.prisma` | Post and Comment models |

Server Actions should always re-check authentication and authorization. UI visibility is not treated as security.

## Actions

`createPost(formData)`:

- Requires session
- Validates title, content, category
- Creates a post connected to `session.user.id`
- Redirects to the new detail page

`updatePost(postId, formData)`:

- Requires session
- Finds the post
- Rejects if `post.authorId !== session.user.id`
- Validates title, content, category
- Updates the post
- Redirects to the detail page

`deletePost(postId)`:

- Requires session
- Finds the post
- Rejects if `post.authorId !== session.user.id`
- Deletes the post
- Redirects to `/community`

`createComment(postId, formData)`:

- Requires session
- Validates non-empty content
- Creates comment connected to post and user
- Revalidates the post detail page

`updateComment(commentId, formData)`:

- Requires session
- Finds the comment
- Rejects if `comment.authorId !== session.user.id`
- Validates non-empty content
- Updates the comment
- Revalidates the post detail page

`deleteComment(commentId)`:

- Requires session
- Finds the comment
- Rejects if `comment.authorId !== session.user.id`
- Deletes the comment
- Revalidates the post detail page

## UI Design

Use a calm, modern dashboard-style community layout. The interface should prioritize scanning and repeated use over a marketing-like presentation.

`/community` layout:

- Left sidebar with category navigation: All, Free Board, Questions, Notices
- Center feed with compact post list
- Top row with current category title and a Write button
- Each post row/card shows category, title, two-line preview, author, created date, comment count, and view count
- Right panel with signed-in user summary and the 5 most recent comments

`/community/new` layout:

- Focused writing surface
- Category select
- Title input
- Plain textarea body
- Submit and cancel actions

`/community/[postId]` layout:

- Post header with category, title, author, date, view count
- Body rendered as plain text with preserved line breaks
- Author-only edit/delete controls
- Comment list
- Comment textarea for signed-in users
- Author-only comment edit/delete controls

Responsive behavior:

- Desktop: three-column layout
- Tablet: sidebar plus main content, right panel collapses below or disappears
- Mobile: category navigation becomes horizontal tabs above the feed

## Validation

Post validation:

- Title is required
- Title max length: 120 characters
- Content is required
- Content max length: 10,000 characters
- Category must be one of the fixed enum values

Comment validation:

- Content is required
- Content max length: 2,000 characters

Validation errors should be shown near the form using simple server-returned error messages. Do not add a form-state library in the first implementation.

## Error Handling

- Unauthenticated page access redirects to `/login`
- Unauthenticated mutation redirects to `/login` or returns a clear error
- Unauthorized edit/delete returns a clear error and does not mutate data
- Missing post renders `notFound()`
- Invalid form input shows a concise form error
- Delete actions should ask for confirmation before submitting, using a small client component that calls the browser `confirm()` API.

## Data Flow

List page:

1. `auth()` checks session
2. Optional `category` search param is normalized
3. Prisma fetches the 30 most recent posts, author summary, and comment count
4. UI renders feed and panels

Detail page:

1. `auth()` checks session
2. Prisma fetches post, author, and comments with authors
3. The page increments `viewCount`
4. UI renders post and comments

Mutation:

1. Form submits to Server Action
2. Action calls `auth()`
3. Action validates input
4. Action checks ownership when needed
5. Prisma mutates data
6. Action calls `revalidatePath()` and redirects or returns state

## Testing And Verification

Required verification:

- `pnpm run type-check`
- `pnpm run build`
- `prisma db push` against local/Neon development database
- Manual smoke test

Smoke test checklist:

- Signed-out user opening `/community` is redirected to `/login`
- Signed-in user can open `/community`
- User can create a Free Board post
- Post appears in list
- Post detail renders title, body, author, date, and counts
- User can add a comment
- Comment appears under the post
- User can edit and delete their own post
- User can edit and delete their own comment
- Edit/delete controls are hidden for content by another user

## Implementation Notes

Prefer local, feature-specific components under `app/community/_components/` over expanding shared UI prematurely.

Use existing `Button` and `Card` components where they fit, but avoid turning the page into a stack of decorative cards. The board should feel like a real app surface: structured, compact, and readable.

Do not add role-based access in this version. Notices are a fixed category that all signed-in users can post to.

Do not introduce Markdown or rich text. Plain text keeps rendering safe and avoids extra editor dependencies.
