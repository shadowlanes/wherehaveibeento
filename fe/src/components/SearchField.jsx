import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Text field with suggestions. Options look like { code, name, detail }; value is a code. */
export function SearchField({ label, placeholder, options, value, onChange, align = "left" }) {
  const id = useId();
  const selected = options.find((option) => option.code === value);
  const [query, setQuery] = useState(null); // null while not typing
  const [active, setActive] = useState(0);

  const search = (query ?? "").trim().toLowerCase();
  const rank = (option) => {
    const name = option.name.toLowerCase();
    if (option.code.toLowerCase() === search) return 0;
    if (name.startsWith(search)) return 1;
    if (name.includes(search)) return 2;
    return option.detail?.toLowerCase().includes(search) ? 3 : -1;
  };
  const matches = search
    ? options
        .map((option) => [rank(option), option])
        .filter(([score]) => score >= 0)
        .sort((a, b) => a[0] - b[0])
        .slice(0, 8)
        .map(([, option]) => option)
    : [];

  const pick = (option) => {
    onChange(option.code);
    setQuery(null);
  };

  const handleKeyDown = (event) => {
    if (!matches.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((active + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(matches[active] ?? matches[0]);
    }
  };

  return (
    <div className="grid gap-2 relative min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        role="combobox"
        aria-expanded={matches.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={matches.length ? `${id}-${active}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={query ?? (selected ? (selected.label ?? selected.name) : "")}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          if (value) onChange("");
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setQuery(null)}
      />
      {search && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className={`absolute top-full ${align === "right" ? "right-0" : "left-0"} min-w-full w-max max-w-[min(20rem,80vw)] mt-1 bg-card border-2 border-foreground z-50 max-h-60 overflow-auto`}
        >
          {matches.map((option, index) => (
            <div
              key={option.code}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              // Runs before the field loses focus
              onMouseDown={(event) => {
                event.preventDefault();
                pick(option);
              }}
              className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer hover:bg-muted ${index === active ? "bg-muted" : ""}`}
            >
              <CodeBox>{option.code}</CodeBox>
              <span className="min-w-0">
                <span className="block font-medium">{option.name}</span>
                {option.detail && <span className="block text-xs text-muted-foreground">{option.detail}</span>}
              </span>
            </div>
          ))}
          {!matches.length && <p className="px-3 py-2.5 text-sm text-muted-foreground">No matches</p>}
        </div>
      )}
    </div>
  );
}

export function CodeBox({ children }) {
  return (
    <span className="shrink-0 border border-foreground px-1 text-center text-[11px] font-semibold leading-[18px] uppercase">
      {children}
    </span>
  );
}
