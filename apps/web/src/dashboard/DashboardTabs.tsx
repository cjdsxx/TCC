import type { PlotKind } from "../kinds";

interface DashboardTabsProps {
  readonly active: PlotKind;
  readonly counts: Readonly<Record<PlotKind, number>>;
  readonly onChange: (kind: PlotKind) => void;
}

const TABS: readonly { readonly kind: PlotKind; readonly label: string }[] = [
  { kind: "eucalyptus", label: "Eucalipto" },
  { kind: "reservoir", label: "Reservatórios" },
];

/** Uma aba por tipo de área; o painel de cada uma fica em `#painel-<kind>`. */
export function DashboardTabs({ active, counts, onChange }: DashboardTabsProps) {
  const handleKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const index = TABS.findIndex((t) => t.kind === active);
    const next = TABS[(index + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    if (next) onChange(next.kind);
  };

  return (
    <div className="tabs" role="tablist" aria-label="Tipo de área" onKeyDown={handleKey}>
      {TABS.map((tab) => (
        <button
          key={tab.kind}
          type="button"
          role="tab"
          id={`tab-${tab.kind}`}
          aria-selected={tab.kind === active}
          aria-controls={`painel-${tab.kind}`}
          tabIndex={tab.kind === active ? 0 : -1}
          className={`tab${tab.kind === active ? " tab--active" : ""}`}
          data-kind={tab.kind}
          onClick={() => onChange(tab.kind)}
        >
          <span className="type-dot" aria-hidden="true" />
          {tab.label}
          <span className="tab-count">{counts[tab.kind]}</span>
        </button>
      ))}
    </div>
  );
}
