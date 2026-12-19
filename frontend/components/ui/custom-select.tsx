"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { matchesSearch } from "@/lib/search";

/** Con más opciones que esto, la lista trae su propio buscador. */
const SEARCH_THRESHOLD = 8;

export interface SelectOption {
  value: number | string;
  label: string;
}

interface CustomSelectProps {
  value: number | string;
  onChange: (value: number | string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Seleccionar...",
  disabled = false,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchable = options.length > SEARCH_THRESHOLD;
  // Dónde cabe la lista: hacia abajo o hacia arriba, y cuánto alto tiene disponible.
  const [placement, setPlacement] = useState<{ up: boolean; maxHeight: number }>({ up: false, maxHeight: 220 });
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * La lista se recortaba dentro de ventanas con overflow oculto (p. ej. "Estado" al editar
   * un cliente). Se mide el espacio hasta el borde del contenedor que recorta (o de la
   * pantalla) y se abre hacia arriba si abajo no cabe.
   */
  function computePlacement() {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let top = 0;
    let bottom = window.innerHeight;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(hidden|auto|scroll|clip)/.test(s.overflowY + s.overflow)) {
        const r = p.getBoundingClientRect();
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
        break;
      }
    }
    const wanted = Math.min(220, options.length * 42 + 8 + (options.length > SEARCH_THRESHOLD ? 52 : 0));
    const below = bottom - rect.bottom - 10;
    const above = rect.top - top - 10;
    const up = below < wanted && above > below;
    setPlacement({ up, maxHeight: Math.max(160, Math.min(options.length > SEARCH_THRESHOLD ? 300 : 220, up ? above : below)) });
  }

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    // En fase de captura y sin propagar: Escape cierra solo la lista, no la ventana que la contiene.
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      setOpen(false);
    }
    document.addEventListener("keydown", handleKey, true);
    return () => document.removeEventListener("keydown", handleKey, true);
  }, [open]);

  const selected = options.find((o) => o.value === value);
  const visible = searchable && query ? options.filter((o) => o.value !== "" && matchesSearch(query, [o.label])) : options;

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          if (!open) { computePlacement(); setQuery(""); }
          setOpen((v) => !v);
        }}
        className="w-full px-3 py-2.5 rounded-xl text-sm flex items-center justify-between gap-2 cursor-pointer outline-none transition duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          backgroundColor: "var(--bg-input)",
          border: `1px solid ${open ? "var(--primary)" : "var(--border-medium)"}`,
          color: selected ? "var(--text-primary)" : "var(--text-muted)",
        }}
      >
        <span className="truncate text-left">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className="w-4 h-4 flex-shrink-0 transition-transform duration-150"
          style={{
            color: "var(--text-muted)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className={`absolute left-0 right-0 rounded-xl overflow-hidden ${placement.up ? "animate-in-up bottom-full mb-1.5" : "animate-in mt-1.5"}`}
          style={{
            background: "var(--bg-modal)",
            border: "1px solid var(--border-medium)",
            zIndex: 9999,
            maxHeight: `${placement.maxHeight}px`,
            overflowY: "auto",
            boxShadow: "0 16px 48px rgba(0,0,0,0.35), 0 4px 16px rgba(0,0,0,0.2)",
          }}
        >
          {searchable && (
            <div className="sticky top-0 p-2 border-b" style={{ background: "var(--bg-modal)", borderColor: "var(--border-soft)" }}>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: "var(--text-dim)" }} />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const first = visible.find((o) => o.value !== "");
                      if (first) { onChange(first.value); setOpen(false); }
                    }
                  }}
                  placeholder="Escribe para buscar…"
                  aria-label="Buscar en la lista"
                  className="w-full pl-8 pr-2 py-2 rounded-lg text-sm outline-none"
                  style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid var(--border-medium)" }}
                />
              </div>
            </div>
          )}
          {visible.length === 0 && (
            <p className="px-3 py-3 text-sm" style={{ color: "var(--text-muted)" }}>Sin resultados para &quot;{query.trim()}&quot;</p>
          )}
          {visible.map((opt) => {
            const isSelected = opt.value === value;
            const isEmpty = opt.value === "";
            return (
              <div
                key={String(opt.value)}
                className="px-3 py-2.5 text-sm cursor-pointer transition-colors duration-100"
                style={{
                  color: isSelected ? "var(--primary)" : isEmpty ? "var(--text-muted)" : "var(--text-primary)",
                  backgroundColor: isSelected ? "var(--primary-dim)" : "transparent",
                  borderLeft: isSelected ? "2px solid var(--primary)" : "2px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = "var(--primary-dim)";
                    e.currentTarget.style.color = "var(--primary)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.color = isEmpty ? "var(--text-muted)" : "var(--text-primary)";
                  }
                }}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                {opt.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
