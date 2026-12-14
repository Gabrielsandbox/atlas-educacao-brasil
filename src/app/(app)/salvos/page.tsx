import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StoryGrid, StoryGridSkeleton } from "@/components/feed/story-card";
import { PageHeader } from "@/components/market/market-ui";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getStories } from "@/lib/data/feed";

export const metadata: Metadata = { title: "Salvos" };

async function Saved() {
  const stories = await getStories({ savedOnly: true, limit: 100 });
  if (stories.length === 0) {
    return (
      <EmptyState title="Nada salvo ainda" action={<Link href="/descubra#noticias" className={buttonClass("primary")}>Ver as notícias</Link>}>
        Use o marcador em qualquer notícia do feed para guardá-la aqui.
      </EmptyState>
    );
  }
  return <StoryGrid stories={stories} now={new Date()} />;
}

export default function SavedPage() {
  return (
    <>
      <PageHeader title="Salvos" headline="O que você guardou para ler depois" />
      <Suspense fallback={<StoryGridSkeleton count={3} />}>
        <Saved />
      </Suspense>
    </>
  );
}
