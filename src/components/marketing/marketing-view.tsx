import { useSchool } from "@/lib/school";
import { Ask } from "@/components/shell/ask";
import type { Channel } from "@/lib/marketing";

export function MarketingView() {
  const school = useSchool();
  const profile = school.profile;
  const plan = school.plan;
  if (!profile || !plan) return <p className="text-sm text-muted">A ficha da instituição ainda não foi salva.</p>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-10">
      <p className="font-mono text-xs text-faint">A mesma leitura · Marketing</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Como anunciar este ano</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        {profile.institutionName}
        {school.place?.municipio ? ` em ${school.place.cityLabel}` : ""}. O anúncio usa a ação e a demografia desta conta, não um plano à parte.
      </p>

      <section className="mt-10 border-b border-line pb-8">
        <p className="font-mono text-xs text-accent">Para quem</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">{plan.audience}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{plan.audienceWhy}</p>
      </section>

      <section className="border-b border-line py-8">
        <p className="font-mono text-xs text-accent">A frase</p>
        <p className="mt-3 text-xl leading-snug font-medium tracking-tight md:text-2xl">{plan.say}</p>
        <p className="mt-3">
          <Ask q={`Quero anunciar assim: ${plan.say} Isso fecha com o censo da minha cidade?`}>Levar ao assistente</Ask>
        </p>
      </section>

      <section className="border-b border-line py-8">
        <p className="font-mono text-xs text-faint">Não entra no anúncio</p>
        <ul className="mt-3">
          {plan.never.map((item) => (
            <li key={item} className="border-t border-line py-2 text-sm text-muted first:border-t-0">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="border-b border-line py-8">
        <p className="font-mono text-xs text-accent">Onde</p>
        <ol className="mt-2">
          {plan.channels.map((channel, index) => (
            <ChannelRow key={channel.name} index={index} channel={channel} />
          ))}
        </ol>
      </section>

      <section className="border-b border-line py-8">
        <p className="font-mono text-xs text-accent">A verba</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">{plan.spend}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{plan.spendWhy}</p>
      </section>

      <section className="py-8">
        <p className="font-mono text-xs text-accent">O mês fecha em</p>
        <p className="mt-3 text-sm leading-relaxed">{plan.measure}</p>
        <p className="mt-4 font-mono text-xs text-faint">{plan.source}</p>
      </section>
    </main>
  );
}

function ChannelRow({ channel, index }: { channel: Channel; index: number }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-line py-5 last:border-b-0">
      <span className="font-mono text-xs text-accent">0{index + 1}</span>
      <div>
        <h3 className="text-sm font-medium">{channel.name}</h3>
        <p className="mt-2 text-sm leading-relaxed">{channel.do}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{channel.why}</p>
      </div>
    </li>
  );
}
