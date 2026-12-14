"use client";

import { Check, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { searchCities } from "@/lib/actions/search";
import { cn } from "@/lib/cn";

type City = { id: string; nome: string; uf: string };

type Props = {
  defaultValue: string;
  /** UF escolhida no formulário: confirma se a cidade digitada já é um município conhecido. */
  uf: string;
  /** Escolher um município da lista preenche também a UF. */
  onPick: (city: City) => void;
};

/**
 * Campo de cidade com sugestões dos 5.570 municípios do IBGE. Toda a leitura
 * depende de a cidade bater com a base, então o campo ajuda a acertar o nome.
 */
export function CityField({ defaultValue, uf, onPick }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [options, setOptions] = useState<City[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  const term = value.trim();
  const matched = options.find((city) => city.nome.toLowerCase() === term.toLowerCase() && city.uf === uf);

  useEffect(() => {
    if (term.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      searchCities(term)
        .then((found) => current && setOptions(found))
        .catch(() => current && setOptions([]));
    }, 160);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [term]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const visible = open && term.length >= 2 && options.length > 0;
  const index = Math.min(active, options.length - 1);

  function pick(city: City) {
    setValue(city.nome);
    setOpen(false);
    onPick(city);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!visible) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index - 1 + options.length) % options.length);
    } else if (event.key === "Enter") {
      // Com a lista aberta, Enter escolhe a cidade em vez de enviar o formulário.
      event.preventDefault();
      pick(options[index]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative flex flex-col gap-1.5">
      <label htmlFor="city" className="text-sm font-medium text-ink">
        Cidade
      </label>
      <input
        id="city"
        name="city"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={visible}
        aria-controls="city-options"
        aria-autocomplete="list"
        aria-activedescendant={visible ? `city-${options[index].id}` : undefined}
        aria-describedby="city-hint"
        autoComplete="off"
        className="h-11 rounded-control border border-line-strong bg-surface px-3 text-[15px] text-ink transition-colors placeholder:text-ink-3 hover:border-ink-3 focus-visible:outline-offset-0"
      />
      {visible ? (
        <ul id="city-options" role="listbox" aria-label="Municípios" className="pop-in absolute top-[4.75rem] right-0 left-0 z-20 overflow-hidden rounded-control border border-line bg-surface p-1 shadow-lift">
          {options.map((city, position) => (
            <li
              key={city.id}
              id={`city-${city.id}`}
              role="option"
              aria-selected={position === index}
              onMouseMove={() => setActive(position)}
              onPointerDown={(event) => {
                event.preventDefault();
                pick(city);
              }}
              className={cn("flex h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[15px]", position === index ? "bg-brand-soft text-ink" : "text-ink-2")}
            >
              <MapPin aria-hidden className="size-4 shrink-0 text-ink-3" />
              <span className="flex-1 truncate">{city.nome}</span>
              <span className="text-sm text-ink-3">{city.uf}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p id="city-hint" className={cn("flex items-center gap-1.5 text-sm", matched ? "text-brand-strong" : "text-ink-3")}>
        {matched ? (
          <>
            <Check aria-hidden className="size-4" />
            {matched.nome}, {matched.uf}: município na base do IBGE.
          </>
        ) : (
          "Escolha na lista para cruzar a escola com o censo da cidade."
        )}
      </p>
    </div>
  );
}
