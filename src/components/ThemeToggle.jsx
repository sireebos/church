import { useEffect, useRef, useState } from 'react';
import { Check, Layers, Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/ThemeContext.jsx';

export default function ThemeToggle() {
  const { style, setStyle, styles, theme, toggleTheme, allowToggle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  if (!allowToggle) return null;

  const active = styles.find((s) => s.id === style) || styles[0];

  return (
    <div className="flex items-center gap-2">
      {/* 4-Style Design Switcher */}
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Switch design style"
          className="btn-style inline-flex h-8 items-center gap-2 border border-[var(--line)] bg-[var(--surface)] px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink)] transition hover:border-[var(--accent)]"
        >
          <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="hidden sm:inline">{active.num} {active.name}</span>
          <span className="sm:hidden">{active.num}</span>
        </button>

        {open && (
          <div className="card-style absolute right-0 z-50 mt-2 w-72 border border-[var(--line)] bg-[var(--surface)] p-2 shadow-xl">
            <p className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-2)]">
              Compare 4 Designs
            </p>
            <div className="space-y-1">
              {styles.map((s) => {
                const selected = s.id === style;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStyle(s.id);
                      setOpen(false);
                    }}
                    className={`card-style flex w-full items-center justify-between px-3 py-2.5 text-left transition ${
                      selected ? 'bg-[var(--raise)]' : 'hover:bg-[var(--raise)]/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[var(--accent)]">{s.num}</span>
                        <span className="text-xs font-semibold text-[var(--ink)]">{s.name}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-2)]">{s.desc}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {s.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Light / Dark Mode Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        className="btn-style inline-flex h-8 w-8 items-center justify-center border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition hover:border-[var(--accent)]"
      >
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Moon className="h-3.5 w-3.5 text-[var(--accent)]" />}
      </button>
    </div>
  );
}
