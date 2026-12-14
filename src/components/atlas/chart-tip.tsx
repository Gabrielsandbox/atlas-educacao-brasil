import { compact } from "@/lib/atlas-data";

export function ChartTip({
  active,
  payload,
  label,
  money,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string | number;
  money?: boolean;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-md border border-line bg-surface px-3 py-2">
      <p className="font-mono text-xs text-muted">{label}</p>
      <ul className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-4 text-xs">
            <span className="text-muted">{item.name}</span>
            <span className="font-mono text-fg tabular-nums">
              {money
                ? item.value?.toLocaleString("pt-BR", { maximumFractionDigits: 1 })
                : compact(Number(item.value ?? 0))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
