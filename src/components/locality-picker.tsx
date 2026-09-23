"use client";

import { useEffect, useId, useState } from "react";

type Option = { id: string; name: string; state: string; postcode: string };

const label = (o: Option) => `${o.name} ${o.state} ${o.postcode}`;

/**
 * Type a suburb or postcode, pick one. Submits the locality id in a hidden
 * input called `name`; the server action validates it. Suburbs only — nobody's street address is asked for.
 */
export function LocalityPicker({
  name,
  initial,
  inputId,
}: {
  name: string;
  initial?: Option | null;
  inputId?: string;
}) {
  const listId = useId();
  const [selected, setSelected] = useState<Option | null>(initial ?? null);
  const [query, setQuery] = useState(initial ? label(initial) : "");
  const [options, setOptions] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (selected && query === label(selected)) return;
    if (query.trim().length < 2) {
      setOptions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/localities?q=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: Option[]) => {
          setOptions(rows);
          setOpen(true);
        })
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, selected]);

  return (
    <div className="relative">
      <input
        id={inputId}
        className="input"
        value={query}
        placeholder="Start typing a suburb or postcode"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        onChange={(e) => {
          setQuery(e.target.value);
          setSelected(null);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => options.length && setOpen(true)}
      />
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      {open && options.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border border-ink-200 bg-white shadow-lg">
          {options.map((o) => (
            <li key={o.id} role="option" aria-selected={selected?.id === o.id}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-brand-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSelected(o);
                  setQuery(label(o));
                  setOpen(false);
                }}
              >
                {label(o)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
