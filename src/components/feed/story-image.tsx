"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/** Abaixo disto a "imagem" é um pixel de rastreamento ou uma miniatura inútil. */
const MIN_WIDTH = 80;

/**
 * Imagem da matéria, servida pelo site de origem. Some se a origem falhar ou
 * mandar um pixel, em vez de deixar um ícone quebrado ou um bloco vazio no cartão.
 */
export function StoryImage({ src, className }: { src: string; className?: string }) {
  const [hidden, setHidden] = useState(false);
  const image = useRef<HTMLImageElement>(null);

  // A imagem pode terminar de carregar antes da hidratação, quando onLoad já não dispara.
  useEffect(() => {
    const element = image.current;
    if (element?.complete && element.naturalWidth < MIN_WIDTH) setHidden(true);
  }, []);

  if (hidden) return null;
  return (
    // As imagens vêm de domínios de terceiros que mudam sem aviso, por isso <img> e não next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={image}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHidden(true)}
      onLoad={(event) => event.currentTarget.naturalWidth < MIN_WIDTH && setHidden(true)}
      className={cn("w-full rounded-control bg-sunken object-cover", className)}
    />
  );
}
