// app/page.tsx
import Link from "next/link"

import { auth, signOut } from "@/lib/auth"
import { Button, buttonVariants } from "@/components/ui/button"

export default async function Home() {
  const session = await auth()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      {session ? (
        <>
          <p className="text-sm text-muted-foreground">
            Signed in as {session.user?.email}
          </p>
          <Link href="/community" className={buttonVariants()}>
            커뮤니티 입장
          </Link>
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
      ) : (
        <Link href="/login" className={buttonVariants()}>
          Sign in with Google
        </Link>
      )}
    </main>
  )
}
