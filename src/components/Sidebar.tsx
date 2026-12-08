
import { useEffect, useState } from "react";

import {
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Home,
  Sparkles,
  Users,
  ChevronRight,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { Page } from "./BottomNav";

type SidebarItem = {
  id: Page;
  label: string;
  icon: LucideIcon;
};

type SidebarProps = {
  page: Page;
  onChange: (page: Page) => void;
  nome?: string;
  iniciais?: string;
  logoUrl?: string | null;
  fotoUrl?: string | null;
};

const items: SidebarItem[] = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  {
    id: "financeiro",
    label: "Financeiro",
    icon: ChartNoAxesColumnIncreasing,
  },
  { id: "servicos", label: "Serviços", icon: Sparkles },
  { id: "clientes", label: "Clientes", icon: Users },
];

export function Sidebar({
  page,
  onChange,
  nome = "Lumora",
  iniciais = "LU",
  logoUrl,
  fotoUrl,
}: SidebarProps) {
  const [erroFoto, setErroFoto] = useState(false);

  useEffect(() => {
    setErroFoto(false);
  }, [fotoUrl]);

  return (
    <aside className="desktop-sidebar">
      {/* Logo do negócio */}
      <div className="desktop-sidebar-brand">
        <img
          src={logoUrl || "/lumora.png"}
          alt={`Logo de ${nome}`}
          className="desktop-sidebar-logo"
        />
      </div>

      {/* Navegação */}
      <nav
        className="desktop-sidebar-nav"
        aria-label="Navegação principal"
      >
        <span className="desktop-sidebar-label">
          Menu
        </span>

        {items.map(({ id, label, icon: Icon }) => {
          const ativo = page === id;

          return (
            <button
              key={id}
              type="button"
              className={`desktop-sidebar-item ${
                ativo ? "active" : ""
              }`}
              onClick={() => onChange(id)}
              aria-current={ativo ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Perfil pessoal */}
      <div className="desktop-sidebar-bottom">
        <button
          type="button"
          className={`desktop-sidebar-user ${
            page === "perfil" ? "active" : ""
          }`}
          onClick={() => onChange("perfil")}
          aria-label="Abrir configurações do perfil"
        >
          <div className="desktop-sidebar-avatar">
            {fotoUrl && !erroFoto ? (
              <img
                src={fotoUrl}
                alt={`Foto de perfil de ${nome}`}
                onError={() => setErroFoto(true)}
              />
            ) : (
              <span>{iniciais}</span>
            )}
          </div>

          <div className="desktop-sidebar-user-info">
            <strong>{nome}</strong>
            <span>Configurações do perfil</span>
          </div>

          <ChevronRight size={18} />
        </button>
      </div>
    </aside>
  );
}
