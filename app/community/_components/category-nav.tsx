import { PostCategory } from "@prisma/client"
import Link from "next/link"

import { CATEGORY_OPTIONS } from "@/lib/community"
import { cn } from "@/lib/utils"

type CategoryNavProps = {
  activeCategory?: PostCategory
}

export function CategoryNav({ activeCategory }: CategoryNavProps) {
  const items = [
    {
      href: "/community",
      label: "전체글",
      active: !activeCategory,
    },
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
            item.active &&
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
          )}
          aria-current={item.active ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
