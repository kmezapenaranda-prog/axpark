"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Search, UserRound, X } from "lucide-react";
import type { Client } from "@/lib/api";
import { matchesSearch } from "@/lib/search";

const MAX_RESULTS = 6;

interface ClientPickerProps {
  clients: Client[];
  value: number | "";
  onChange: (clientId: number | "") => void;
  /** Texto para "ningún cliente" (p. ej. vehículo ocasional). Si no se pasa, no se ofrece. */
  noneLabel?: string;
  loading?: boolean;
  autoFocus?: boolean;
}

/**
 * Buscador de clientes: se escribe y los resultados salen debajo para tocarlos.
 * Busca por nombre, documento o teléfono, sin importar tildes ni mayúsculas.
 * La lista va dentro del flujo (no flotante) para que nunca la recorte una ventana.
 */
export function ClientPicker({ clients, value, onChange, noneLabel, loading = false, autoFocus = false }: ClientPickerProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = value === "" ? null : clients.find((c) => c.id === value) ?? null;
  const results = useMemo(
    () => clients.filter((c) => c.status !== "inactive" && matchesSearch(query, [c.fullName, c.document, c.phone])),
    [clients, query],
  );
  const shown = results.slice(0, MAX_RESULTS);

  function choose(client: Client) {
    onChange(client.id);
    setQuery("");
    setActive(0);
  }

  function clear() {
    onChange("");
    setQuery("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  // Ya hay cliente elegido: se muestra como tarjeta con opción de cambiarlo.
  if (selected) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-ok-dim border border-ok/25">
        <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 bg-primary text-primary-foreground">
          {selected.fullName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate">{selected.fullName}</p>
          <p className="text-xs text-text-muted truncate">
            {selected.document}{selected.phone ? ` · ${selected.phone}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={clear}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer text-text-secondary border border-border-medium hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
          Cambiar
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim pointer-events-none" />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, shown.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
            else if (e.key === "Enter" && shown[active]) { e.preventDefault(); choose(shown[active]); }
          }}
          placeholder="Escribe nombre, documento o teléfono…"
          aria-label="Buscar cliente"
          className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm text-white outline-none transition duration-200 bg-page-input border border-border-medium focus:border-primary"
        />
      </div>

      <div className="mt-2 rounded-xl border border-border-medium overflow-hidden bg-page-input" role="listbox" aria-label="Clientes">
        {noneLabel && !query && (
          <div className="px-3 py-2.5 text-sm text-text-muted flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            {noneLabel}
          </div>
        )}
        {loading ? (
          <p className="px-3 py-3 text-sm text-text-muted">Cargando clientes…</p>
        ) : shown.length === 0 ? (
          <p className="px-3 py-3 text-sm text-text-muted">
            {clients.length === 0
              ? "Todavía no hay clientes registrados."
              : `Ningún cliente coincide con "${query.trim()}". Revisa cómo está escrito o registra uno nuevo.`}
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto">
            {shown.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(c)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left cursor-pointer transition-colors border-t border-border-soft first:border-t-0 ${
                  i === active ? "bg-primary-dim" : "hover:bg-primary-dim"
                }`}
              >
                <UserRound className="w-4 h-4 flex-shrink-0 text-text-dim" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-white truncate">{c.fullName}</span>
                  <span className="block text-xs text-text-muted truncate">
                    {c.document}{c.phone ? ` · ${c.phone}` : ""}
                  </span>
                </span>
              </button>
            ))}
            {results.length > MAX_RESULTS && (
              <p className="px-3 py-2 text-xs text-text-dim border-t border-border-soft">
                {results.length - MAX_RESULTS} más… escribe más letras para encontrarlo.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
