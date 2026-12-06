/**
 * Small presentational pieces for the Relay screens, styled from the SDS tokens in global.css.
 * They are local to Relay on purpose: the plugin ships as one standalone HTML file, so pulling
 * in the SDS React package would drag its build and peer dependencies into the bundle for ten
 * simple controls.
 */
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// ─── Icons ───────────────────────────────────────────────────────────────────

type IconProps = { size?: number };

function Svg({ size = 20, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconDownload = (p: IconProps) => (
  <Svg {...p}><path d="M12 4v11" /><path d="m7 11 5 5 5-5" /><path d="M5 20h14" /></Svg>
);
export const IconUpload = (p: IconProps) => (
  <Svg {...p}><path d="M12 16V5" /><path d="m7 9 5-5 5 5" /><path d="M5 20h14" /></Svg>
);
export const IconDocs = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
    <path d="M9 8h6" /><path d="M9 12h6" /><path d="M9 16h3" />
  </Svg>
);
export const IconSettings = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </Svg>
);
export const IconEye = (p: IconProps) => (
  <Svg {...p}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>
);
export const IconEyeOff = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10.7 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.7 17.7 0 0 1-2.9 3.9" />
    <path d="M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="m3 3 18 18" />
  </Svg>
);
export const IconMoreVertical = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></Svg>
);
export const IconTrash = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16" /><path d="M10 11v6" /><path d="M14 11v6" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" /><path d="M9 7V4h6v3" />
  </Svg>
);
export const IconLink = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
  </Svg>
);
/** The GitHub mark. Filled, so it doesn't use the stroked <Svg> wrapper. */
export function IconGithub({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></Svg>
);
export const IconPlus = (p: IconProps) => (
  <Svg {...p}><path d="M12 5v14" /><path d="M5 12h14" /></Svg>
);
export const IconChevronDown = (p: IconProps) => (
  <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>
);
export const IconCheck = (p: IconProps) => (
  <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7" /></Svg>
);

/** The Relay mark (assets/Subliminal-Relay-White.svg). */
export function RelayMark({ size = 171 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 88) / 93} viewBox="0 0 93 88" fill="none" aria-hidden="true">
      <path
        d="M70.2812 15.6074C74.7934 15.6074 79.1209 17.4003 82.3115 20.5908C85.5021 23.7814 87.2949 28.1089 87.2949 32.6211C87.2948 35.7574 86.4272 38.8334 84.7891 41.5078C83.1509 44.1819 80.8053 46.3515 78.0117 47.7764L92.9248 64.3242V64.5889L71.9678 75.1484L61.0947 63V80.627L46.4629 88L30.9746 80.1953V33.375L62.626 17.4248V17.4277C65.0004 16.2313 67.6225 15.6075 70.2812 15.6074Z"
        fill="currentColor"
      />
      <path
        d="M39.3066 0C43.8187 8.84191e-05 48.1464 1.79291 51.3369 4.9834C52.2112 5.85774 52.9779 6.81915 53.6338 7.84473C51.3828 7.99854 49.1801 8.59717 47.1572 9.61328L15.4873 25.5713V72.3916L0 64.5889V17.7676L31.6514 1.82031C34.0257 0.624032 36.6479 6.52e-05 39.3066 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

// ─── Buttons and links ───────────────────────────────────────────────────────

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** `filled` is the white call-to-action, `hollow` the outlined one, `text` the bare link-style one. */
  variant?: 'filled' | 'hollow' | 'text' | 'primary';
  size?: 'medium' | 'small' | 'xsmall';
  icon?: React.ReactNode;
  /** Icon before the label (the design puts it first on the home buttons). */
  iconLeft?: React.ReactNode;
  block?: boolean;
}

export function Button({
  variant = 'filled',
  size = 'medium',
  icon,
  iconLeft,
  block,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size}${block ? ' btn-block' : ''} ${className}`}
      {...rest}
    >
      {iconLeft}
      {children}
      {icon}
    </button>
  );
}

/** The "← Back" control at the top of every screen except the home screen. */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="text" size="xsmall" className="back" onClick={onClick}>
      <IconArrowLeft size={16} />
      Back
    </Button>
  );
}

/**
 * A link to a page outside the plugin. With no URL it renders as plain link-coloured text rather
 * than a dead anchor, so copy that points at a page which doesn't exist yet still reads correctly.
 */
export function ExternalLink({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return <span className="link link-inert">{children}</span>;
  return (
    <a className="link" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

// ─── Fields ──────────────────────────────────────────────────────────────────

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'password';
  autoFocus?: boolean;
  spellCheck?: boolean;
  /** Helper text under the field. */
  message?: React.ReactNode;
}

/** Filled field with a floating label. A password field gets a show/hide toggle. */
export function TextField({ label, value, onChange, type = 'text', autoFocus, spellCheck = false, message }: TextFieldProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="field-wrap">
      <div className={`field${focused ? ' is-active' : ''}${focused || value ? ' is-raised' : ''}`}>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          type={isPassword && !revealed ? 'password' : 'text'}
          value={value}
          autoFocus={autoFocus}
          spellCheck={spellCheck}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {isPassword && (
          <button
            type="button"
            className="field-affix"
            aria-label={revealed ? 'Hide' : 'Show'}
            onClick={() => setRevealed((r) => !r)}
          >
            {revealed ? <IconEyeOff /> : <IconEye />}
          </button>
        )}
      </div>
      {message && <p className="field-message">{message}</p>}
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="checkbox">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="checkbox-box">{checked && <IconCheck size={16} />}</span>
      <span className="checkbox-label">{children}</span>
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-thumb" />
    </button>
  );
}

// ─── Menu ────────────────────────────────────────────────────────────────────

export interface MenuAction {
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

/**
 * A "more actions" button that opens an action menu. Local port of the SDS Menu (type="action"):
 * a floating list anchored to the button, closed by outside press, Escape, Tab or choosing an item,
 * with arrow-key navigation. Portalled to <body> and positioned with `position: fixed`, so a
 * scrolling parent can't clip it; it flips above the button when there's no room below.
 */
export function MoreMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const close = (refocus = true) => {
    setOpen(false);
    setPos(null);
    if (refocus) button.current?.focus();
  };

  // Place the menu under the button, right edges aligned, once its height is known.
  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) return;
    const b = button.current.getBoundingClientRect();
    const h = list.current.offsetHeight;
    const below = b.bottom + 4;
    const top = below + h > window.innerHeight - 8 ? Math.max(8, b.top - 4 - h) : below;
    setPos({ top, right: window.innerWidth - b.right });
  }, [open]);

  // The menu is visibility:hidden until placed, and hidden elements can't take focus.
  useEffect(() => {
    if (pos) list.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [pos]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !button.current?.contains(t)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next]?.focus();
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="icon-btn"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <IconMoreVertical size={20} />
      </button>
      {open &&
        createPortal(
          <ul
            ref={list}
            role="menu"
            aria-label={label}
            className={`menu${pos ? ' menu-ready' : ''}`}
            style={pos ? { top: pos.top, right: pos.right } : { top: 0, right: 0 }}
            onKeyDown={onKeyDown}
          >
            {actions.map((a) => (
              <li
                key={a.label}
                role="menuitem"
                tabIndex={-1}
                className="menu-item"
                onClick={() => {
                  close(false);
                  a.onSelect();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    close(false);
                    a.onSelect();
                  }
                }}
              >
                {a.icon && <span className="menu-item-icon">{a.icon}</span>}
                <span className="menu-item-label">{a.label}</span>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}

export function SelectField<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="select">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <IconChevronDown size={18} />
    </div>
  );
}

// ─── Data display ────────────────────────────────────────────────────────────

/** `+3` / `-6` change marker next to a count; renders nothing for no change. */
export function DeltaBadge({ delta }: { delta: number }) {
  if (!delta) return null;
  return <span className={`delta ${delta > 0 ? 'delta-up' : 'delta-down'}`}>{delta > 0 ? `+${delta}` : delta}</span>;
}

export interface CollectionRow {
  name: string;
  fileNames: string[];
  count: number;
  /** Change against what is already in the repo; omitted where no comparison applies. */
  delta?: number;
}

/** The per-collection list shared by the Sync and Download screens. */
export function CollectionList({ rows }: { rows: CollectionRow[] }) {
  return (
    <div className="collection-list">
      {rows.map((row) => (
        <div className="collection" key={row.name}>
          <div className="collection-head">
            <span className="collection-name">{row.name}</span>
            <span className="collection-count">
              {row.delta !== undefined && <DeltaBadge delta={row.delta} />}
              {row.count}
            </span>
          </div>
          <div className="collection-files">{row.fileNames.join(', ')}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Layout ──────────────────────────────────────────────────────────────────

export type FooterTarget = 'download' | 'docs' | 'settings';

export function Footer({
  active,
  onNavigate,
  showDocs,
}: {
  active: FooterTarget | null;
  onNavigate: (target: FooterTarget) => void;
  showDocs: boolean;
}) {
  const item = (target: FooterTarget, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      className={`footer-btn${active === target ? ' is-active' : ''}`}
      aria-label={label}
      title={label}
      onClick={() => onNavigate(target)}
    >
      {icon}
    </button>
  );

  return (
    <footer className="footer">
      {item('download', 'Local import / export', <IconDownload />)}
      <div className="footer-right">
        {showDocs && item('docs', 'Documentation', <IconDocs />)}
        {item('settings', 'Settings', <IconSettings />)}
      </div>
    </footer>
  );
}

/** Scrolling region with a fade at the bottom edge, as in the design's "Overflow gradient". */
export function Scroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="scroll-wrap">
      <div className="scroll">
        {children}
      </div>
      <div className="scroll-fade" />
    </div>
  );
}
