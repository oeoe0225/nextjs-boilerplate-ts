import Link from "next/link"
import type { ReactNode } from "react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type CommunityShellProps = {
  title: string
  description?: string
  children: ReactNode
  sidebar: ReactNode
  aside?: ReactNode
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
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl font-semibold tracking-normal">
                {title}
              </h1>
              {description ? (
                <p className="text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            <Link
              href="/community/new"
              className={cn(buttonVariants(), "shrink-0")}
            >
              글쓰기
            </Link>
          </div>

          {children}
        </section>

        {aside ? (
          <aside className="hidden min-w-0 space-y-4 lg:block">{aside}</aside>
        ) : null}
      </div>
    </main>
  )
}
