import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { suggestActions, type Action } from "@/lib/acoes";
import { getMemory } from "@/lib/agent.functions";
import { placeReading, type PlaceReading } from "@/lib/lugar";
import { marketingPlan, type MarketingPlan } from "@/lib/marketing";
import { emptyMemory, type UserMemory } from "@/lib/memory";
import { suggestTools, type SuggestedTool } from "@/lib/ferramentas";
import { findMunicipio } from "@/lib/territorio";
import type { Profile } from "@/lib/account";

type School = {
  profile: Profile | null;
  memory: UserMemory;
  place: PlaceReading | null;
  municipioName: string;
  actions: Action[];
  plan: MarketingPlan | null;
  tools: SuggestedTool[];
};

const SchoolContext = createContext<School | null>(null);

export function SchoolProvider({ profile, children }: { profile: Profile | null; children: ReactNode }) {
  const [memory, setMemory] = useState<UserMemory>(emptyMemory);

  useEffect(() => {
    let live = true;
    getMemory()
      .then((row) => {
        if (live) setMemory(row);
      })
      .catch(() => {});
    const onMemory = (event: Event) => {
      const detail = (event as CustomEvent<UserMemory>).detail;
      if (detail) setMemory(detail);
    };
    window.addEventListener("atlas-memory", onMemory);
    return () => {
      live = false;
      window.removeEventListener("atlas-memory", onMemory);
    };
  }, [profile?.institutionName]);

  const municipio = profile ? findMunicipio(profile.city, profile.state) : null;
  const plan = profile ? marketingPlan(profile, municipio, memory) : null;
  const value: School = {
    profile,
    memory,
    place: profile ? placeReading(profile) : null,
    municipioName: municipio?.nome ?? "",
    actions: profile ? suggestActions(profile, municipio, memory) : [],
    plan,
    tools: profile && plan ? suggestTools(profile, plan, memory) : [],
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}

export function useSchool() {
  const value = useContext(SchoolContext);
  if (!value) throw new Error("A leitura da escola não está disponível nesta tela.");
  return value;
}
