import Link from "next/link";
import { Suspense } from "react";

import { Brand, BrandMark } from "@/components/shell/brand";
import { MobileNav, MobileNavView, SidebarNav, SidebarNavView } from "@/components/shell/nav";
import { SearchBox } from "@/components/shell/search-box";
import { UserMenu } from "@/components/shell/user-menu";
import { getCurrentUser } from "@/lib/auth";

async function CurrentUserMenu() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto bg-board px-4 py-6 lg:flex">
        <Link href="/" className="px-2 text-chalk" aria-label="Atlas Educação, ir para o feed">
          <Brand />
        </Link>
        {/* usePathname só resolve na requisição: o esqueleto mostra a navegação sem item marcado. */}
        <Suspense fallback={<SidebarNavView pathname={null} />}>
          <SidebarNav />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-line bg-surface/95 px-5 backdrop-blur lg:px-10">
          <Link href="/" className="text-brand lg:hidden" aria-label="Atlas Educação, ir para o feed">
            <BrandMark className="size-7" />
          </Link>
          <SearchBox />
          <div className="ml-auto">
            <Suspense fallback={<div className="skeleton size-10 rounded-full" />}>
              <CurrentUserMenu />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 pt-8 pb-28 lg:px-10 lg:pb-16">{children}</main>
      </div>

      <Suspense fallback={<MobileNavView pathname={null} />}>
        <MobileNav />
      </Suspense>
    </div>
  );
}
