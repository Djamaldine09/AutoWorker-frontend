type Metric = {
  label: string;
  value: string | number;
  detail?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
};

const tones = {
  neutral: 'bg-[#d9ddd3]',
  positive: 'bg-[#B5F000]',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
};

export function WorkspaceMetrics({ items }: { items: Metric[] }) {
  return (
    <div aria-label="Indicateurs" className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
      {items.map(({ label, value, detail, tone = 'neutral' }) => (
        <article key={label} className="flex min-w-0 flex-col rounded-xl border border-[#e5e7e0] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${tones[tone]}`} />
            <p className="text-xs font-medium leading-5 text-slate-600 sm:text-sm">{label}</p>
          </div>
          <p className="mt-3 break-words text-xl font-semibold tracking-tight text-[#171914] tabular-nums sm:text-2xl">{value}</p>
          {detail && <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>}
        </article>
      ))}
    </div>
  );
}
