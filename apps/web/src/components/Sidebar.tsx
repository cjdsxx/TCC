export type View = "dashboard" | "map" | "analyses";

interface SidebarProps {
  readonly view: View;
  readonly onChange: (view: View) => void;
}

const ITEMS: readonly { readonly id: View; readonly label: string; readonly icon: string }[] = [
  { id: "dashboard", label: "Painel", icon: "M3 13h5v8H3zM10 3h4v18h-4zM17 8h4v13h-4z" },
  { id: "map", label: "Mapa e áreas", icon: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" },
  { id: "analyses", label: "Análises", icon: "M4 19h16M4 15l4-4 4 3 4-6 4 2" },
];

export function Sidebar({ view, onChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-title">Talhão Vista</div>
        <div className="brand-sub">Monitoramento mensal por imagem</div>
      </div>
      <nav className="nav" aria-label="Seções">
        {ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="nav-item"
            aria-current={view === item.id ? "page" : undefined}
            onClick={() => onChange(item.id)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d={item.icon} />
            </svg>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">Mapa © OpenStreetMap; imagem CBERS-4A © INPE. TCC de Engenharia de Sistemas.</div>
    </aside>
  );
}
