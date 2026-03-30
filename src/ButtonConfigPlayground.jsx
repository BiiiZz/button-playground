import { useState, useCallback } from "react";

/* ─────────────────────────────────────────
   Color math utilities
───────────────────────────────────────── */
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/* Compose an rgba/hex string from hex + alpha (0–1) */
function toColor(hex, alpha) {
  if (alpha >= 1) return hex;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.round(alpha * 1000) / 1000})`;
}

/* rgba helper matching the spec */
function hexToRgba(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Shift the lightness of a hex color by `delta` (0–1).
 * Returns a new hex string (alpha is NOT carried — callers re-apply it).
 */
function shiftHexL(hex, delta) {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  return rgbToHex(...hslToRgb(h, s, Math.max(0, Math.min(1, l - delta))));
}

function luminance(hex) {
  const safe = hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#888888";
  const [r, g, b] = hexToRgb(safe).map(c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* ─────────────────────────────────────────
   SVG Icons
───────────────────────────────────────── */
const StarIcon = ({ size = 20, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ display: "block", flexShrink: 0 }}>
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

/* Arrow always points right regardless of layout */
const ArrowRight = ({ color = "#646A73", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0 }}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

/* ─────────────────────────────────────────
   Constants
───────────────────────────────────────── */
const CANVAS_BGS = ["#FFFFFF", "#F7F8F9", "#151515", "#5B5D68", "#1A1A1A"];

const COLOR_SWATCHES = [
  "#FFFFFF", "#F7F8F9", "#E5E7EB",
  "#3B82F6", "#1677FF", "#6366F1",
  "#10B981", "#22C55E", "#F59E0B",
  "#EF4444", "#F43F5E", "#8B5CF6",
  "#151515", "#1A1A1A", "#374151",
];

/* ─────────────────────────────────────────
   Default button config
───────────────────────────────────────── */
const DEFAULT_BTN_CONFIG = {
  // layout
  layout: "horizontal",  // "horizontal" | "vertical"
  // label
  showLabel: true,
  label: "点击查看",
  // button bg
  btnColor: "#3B82F6",
  btnAlpha: 1,
  // text color (independent)
  textColor: "#FFFFFF",
  textAlpha: 1,
  // icon
  iconType: "star",      // "none" | "star" | "emoji"
  iconColor: "#FFFFFF",  // independent icon color
  iconAlpha: 1,
  showIconBg: true,
  iconBgColor: "#FFFFFF",
  iconBgAlpha: 0.2,
  // arrow
  showArrow: true,
  arrowColor: "#FFFFFF", // independent arrow color
  arrowAlpha: 1,
  // options
  showBorder: false,
  rounded: false,
  // state steps
  hoverStep: 10,
  pressedStep: 15,
};

/* ─────────────────────────────────────────
   ColorPicker  (swatches + alpha slider)
───────────────────────────────────────── */
function ColorPicker({ label, colorHex, alpha, onColorChange, onAlphaChange }) {
  const preview = toColor(colorHex, alpha);
  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <div style={{ fontSize: 12, color: "#888", marginBottom: 8, fontWeight: 500 }}>{label}</div>
      )}

      {/* preview chip */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <div style={{
          width: 26, height: 26, borderRadius: 7, flexShrink: 0, position: "relative",
          backgroundImage: "repeating-conic-gradient(#ccc 0% 25%,#fff 0% 50%)",
          backgroundSize: "8px 8px",
          border: "1px solid rgba(0,0,0,0.12)",
        }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 6, background: preview }} />
        </div>
        <span style={{ fontSize: 12, fontFamily: "monospace", color: "#555" }}>{colorHex}</span>
        <span style={{ fontSize: 12, color: "#bbb" }}>/ {Math.round(alpha * 100)}%</span>
      </div>

      {/* swatches */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
        {COLOR_SWATCHES.map(s => {
          const sel = s === colorHex;
          return (
            <div key={s} onClick={() => onColorChange(s)} title={s} style={{
              width: 22, height: 22, borderRadius: 5, cursor: "pointer",
              background: s, flexShrink: 0,
              border: sel ? "2px solid #1677FF" : "1px solid rgba(0,0,0,0.12)",
              boxSizing: "border-box",
              transform: sel ? "scale(1.18)" : "scale(1)",
              transition: "transform 0.1s",
            }} />
          );
        })}
        {/* custom color picker */}
        <label title="自定义颜色" style={{
          width: 22, height: 22, borderRadius: 5, cursor: "pointer",
          border: "1px dashed rgba(0,0,0,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, fontSize: 13, color: "#bbb",
          boxSizing: "border-box", position: "relative", overflow: "hidden",
        }}>
          +
          <input type="color" value={colorHex}
            onChange={e => onColorChange(e.target.value.toUpperCase())}
            style={{ opacity: 0, position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "pointer" }} />
        </label>
      </div>

      {/* alpha slider */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, color: "#aaa", flexShrink: 0, minWidth: 32 }}>透明度</span>
        <input type="range" min={0} max={1} step={0.01} value={alpha}
          onChange={e => onAlphaChange(parseFloat(e.target.value))}
          style={{ flex: 1, accentColor: "#1677FF" }} />
        <span style={{ fontSize: 11, fontFamily: "monospace", color: "#666", minWidth: 34, textAlign: "right" }}>
          {Math.round(alpha * 100)}%
        </span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   Small UI helpers
───────────────────────────────────────── */
function SliderRow({ label, value, min, max, onChange }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "#888", fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: 12, color: "#555", fontFamily: "monospace" }}>-{value}%</span>
      </div>
      <input type="range" min={min} max={max} value={value}
        onChange={e => onChange(+e.target.value)}
        style={{ width: "100%", accentColor: "#1677FF" }} />
    </div>
  );
}

function CheckRow({ label, checked, onChange }) {
  return (
    <label style={{
      display: "flex", alignItems: "center", gap: 7,
      fontSize: 13, color: "#333", cursor: "pointer", marginBottom: 8,
    }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
        style={{ accentColor: "#1677FF", width: 14, height: 14 }} />
      {label}
    </label>
  );
}

const Divider = () => <div style={{ borderTop: "1px solid #F0F0F0", margin: "14px 0" }} />;

const SectionLabel = ({ children }) => (
  <div style={{ fontSize: 12, color: "#888", marginBottom: 8, fontWeight: 500 }}>{children}</div>
);

function SegmentControl({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
      {options.map(opt => (
        <button key={opt.key} onClick={() => onChange(opt.key)} style={{
          flex: 1, height: 32, borderRadius: 8, fontSize: 12, cursor: "pointer",
          border: value === opt.key ? "1.5px solid #1677FF" : "1px solid #E5E7EB",
          background: value === opt.key ? "#EFF6FF" : "#FAFAFA",
          color: value === opt.key ? "#1677FF" : "#555",
          fontWeight: value === opt.key ? 600 : 400,
          transition: "all 0.12s",
        }}>{opt.label}</button>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────
   Hybrid interaction strategy
   ─────────────────────────────────────────
   Rule:  btnAlpha > 0.05  OR  (showIconBg && iconBgAlpha > 0.05)
          → HSL lightness shift  (both btn bg + icon bg shifted)
   Else   → Overlay  (semi-transparent mask over whole button)
───────────────────────────────────────── */
function useInteractionStrategy(config) {
  const { btnAlpha, showIconBg, iconBgAlpha } = config;
  const hasColor = btnAlpha > 0.05 || (showIconBg && iconBgAlpha > 0.05);
  return hasColor ? "hsl" : "overlay";
}

/* ─────────────────────────────────────────
   ConfigurableButton
───────────────────────────────────────── */
function ConfigurableButton({ config, canvasBg = "#F7F8F9" }) {
  const [hover, setHover] = useState(false);
  const [pressed, setPressed] = useState(false);

  const {
    layout,
    showLabel, label,
    btnColor, btnAlpha,
    textColor, textAlpha,
    iconType, iconColor, iconAlpha,
    showIconBg, iconBgColor, iconBgAlpha,
    showArrow, arrowColor, arrowAlpha,
    showBorder, rounded,
    hoverStep, pressedStep,
  } = config;

  const strategy = useInteractionStrategy(config);
  const state    = pressed ? "pressed" : hover ? "hover" : "idle";

  /* ── HSL strategy: shift every color's hex ── */
  const hslDelta = state === "pressed" ? pressedStep / 100
                 : state === "hover"   ? hoverStep / 100
                 : 0;
  const hslShift = (hex, alpha) => toColor(hslDelta > 0 ? shiftHexL(hex, hslDelta) : hex, alpha);

  /* ── Overlay strategy: compute overlay fill ── */
  const isLightBg  = luminance(canvasBg) > 0.4;
  const overlayHex = isLightBg ? "#1F2329" : "#EBEBEB";
  const overlayFill = state === "pressed" ? hexToRgba(overlayHex, 0.10)
                    : state === "hover"   ? hexToRgba(overlayHex, 0.05)
                    : "transparent";

  /* ── Final computed colors ── */
  const currentBtnBg  = strategy === "hsl" ? hslShift(btnColor, btnAlpha)  : toColor(btnColor, btnAlpha);
  const currentIconBg = strategy === "hsl" ? hslShift(iconBgColor, iconBgAlpha) : toColor(iconBgColor, iconBgAlpha);
  // Text / icon / arrow colors shift in HSL mode too
  const currentTextC  = hslShift(textColor,  textAlpha);
  const currentIconC  = hslShift(iconColor,  iconAlpha);
  const currentArrowC = hslShift(arrowColor, arrowAlpha);
  const currentBorder = hslShift(btnColor,   Math.min(btnAlpha, 0.85));

  const radius     = rounded ? 999 : 14;
  const iconRadius = rounded ? 999 : 10;
  const isVertical = layout === "vertical";
  const hasIcon    = iconType !== "none";

  const handlers = {
    onMouseEnter: () => { setHover(true); setPressed(false); },
    onMouseLeave: () => { setHover(false); setPressed(false); },
    onMouseDown:  () => setPressed(true),
    onMouseUp:    () => setPressed(false),
  };

  /* Icon element */
  const iconEl = hasIcon ? (
    <span style={{
      width: isVertical ? 44 : 48,
      height: isVertical ? 44 : 48,
      borderRadius: iconRadius,
      flexShrink: 0,
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: showIconBg ? currentIconBg : "transparent",
    }}>
      {iconType === "star"
        ? <StarIcon size={isVertical ? 20 : 22} color={currentIconC} />
        : (
          <span style={{
            fontSize: isVertical ? 22 : 24, lineHeight: 1,
            fontFamily: "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif",
          }}>😀</span>
        )
      }
    </span>
  ) : null;

  /* Arrow element — always points right */
  const arrowEl = showArrow ? <ArrowRight color={currentArrowC} size={18} /> : null;

  /* Wrapper style for overlay mode — relative + overflow hidden */
  const wrapStyle = {
    position: "relative",
    display: "inline-flex",
    borderRadius: radius,
  };

  /* The overlay layer (only rendered in overlay mode) */
  const overlayLayer = strategy === "overlay" ? (
    <span style={{
      position: "absolute", inset: 0,
      borderRadius: radius,
      background: overlayFill,
      pointerEvents: "none",
    }} />
  ) : null;

  const btnBaseStyle = {
    background: currentBtnBg,
    border: showBorder ? `1.5px solid ${currentBorder}` : "none",
    borderRadius: radius,
    cursor: "pointer",
    outline: "none",
    fontFamily: "'SF Pro Display', -apple-system, 'Segoe UI', sans-serif",
  };

  const btnContent = isVertical ? (
    <button {...handlers} style={{
      ...btnBaseStyle,
      display: "inline-flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 8, padding: "16px 20px",
      minWidth: 72,
    }}>
      {iconEl}
      {showLabel && (
        <span style={{ fontSize: 13, fontWeight: 600, color: currentTextC, letterSpacing: "-0.01em", textAlign: "center", lineHeight: 1.3 }}>
          {label}
        </span>
      )}
      {arrowEl}
    </button>
  ) : (
    <button {...handlers} style={{
      ...btnBaseStyle,
      display: "inline-flex", alignItems: "center",
      gap: 12, padding: "0 18px", height: 72,
      minWidth: hasIcon || showLabel ? 180 : 72,
    }}>
      {iconEl}
      {showLabel && (
        <span style={{ flex: 1, textAlign: "left", fontSize: 16, fontWeight: 600, color: currentTextC, letterSpacing: "-0.01em" }}>
          {label}
        </span>
      )}
      {arrowEl}
    </button>
  );

  return (
    <div style={wrapStyle}>
      {btnContent}
      {overlayLayer}
    </div>
  );
}

/* ─────────────────────────────────────────
   ConfigPanel
───────────────────────────────────────── */
function ConfigPanel({ config, onChange }) {
  const update = useCallback(
    (key, val) => onChange({ ...config, [key]: val }),
    [config, onChange],
  );

  return (
    <div style={{ padding: "20px 18px", overflowY: "auto", flex: 1 }}>

      {/* ── Layout ── */}
      <SectionLabel>排列方式</SectionLabel>
      <SegmentControl
        value={config.layout}
        onChange={v => update("layout", v)}
        options={[
          { key: "horizontal", label: "← → 左右" },
          { key: "vertical",   label: "↑ ↓ 上下" },
        ]}
      />

      <Divider />

      {/* ── Label ── */}
      <CheckRow label="显示文字" checked={config.showLabel} onChange={v => update("showLabel", v)} />
      {config.showLabel && (
        <div style={{ marginBottom: 8 }}>
          <input
            type="text" value={config.label}
            onChange={e => update("label", e.target.value)}
            style={{
              width: "100%", height: 34, border: "1px solid #E5E7EB", borderRadius: 8,
              padding: "0 10px", fontSize: 13, color: "#222", outline: "none",
              fontFamily: "inherit", boxSizing: "border-box",
            }}
          />
        </div>
      )}

      <Divider />

      {/* ── Button color ── */}
      <ColorPicker label="按钮颜色"
        colorHex={config.btnColor} alpha={config.btnAlpha}
        onColorChange={v => update("btnColor", v)}
        onAlphaChange={v => update("btnAlpha", v)}
      />

      {/* ── Text color (only when label visible) ── */}
      {config.showLabel && (
        <ColorPicker label="文字颜色"
          colorHex={config.textColor} alpha={config.textAlpha}
          onColorChange={v => update("textColor", v)}
          onAlphaChange={v => update("textAlpha", v)}
        />
      )}

      <Divider />

      {/* ── Icon ── */}
      <SectionLabel>图标</SectionLabel>
      <SegmentControl
        value={config.iconType}
        onChange={v => update("iconType", v)}
        options={[
          { key: "none",  label: "无" },
          { key: "star",  label: "★ 星星" },
          { key: "emoji", label: "😀 笑脸" },
        ]}
      />

      {config.iconType !== "none" && (
        <>
          {/* icon color (only for star SVG; emoji uses system color) */}
          {config.iconType === "star" && (
            <ColorPicker label="图标颜色"
              colorHex={config.iconColor} alpha={config.iconAlpha}
              onColorChange={v => update("iconColor", v)}
              onAlphaChange={v => update("iconAlpha", v)}
            />
          )}

          <CheckRow
            label="图标背景"
            checked={config.showIconBg}
            onChange={v => update("showIconBg", v)}
          />
          {config.showIconBg && (
            <ColorPicker label="图标背景颜色"
              colorHex={config.iconBgColor} alpha={config.iconBgAlpha}
              onColorChange={v => update("iconBgColor", v)}
              onAlphaChange={v => update("iconBgAlpha", v)}
            />
          )}
        </>
      )}

      <Divider />

      {/* ── Arrow ── */}
      <CheckRow label="跳转箭头" checked={config.showArrow} onChange={v => update("showArrow", v)} />
      {config.showArrow && (
        <ColorPicker label="箭头颜色"
          colorHex={config.arrowColor} alpha={config.arrowAlpha}
          onColorChange={v => update("arrowColor", v)}
          onAlphaChange={v => update("arrowAlpha", v)}
        />
      )}

      <Divider />

      {/* ── Options ── */}
      <SectionLabel>按钮选项</SectionLabel>
      <CheckRow label="描边" checked={config.showBorder} onChange={v => update("showBorder", v)} />
      <CheckRow label="圆角" checked={config.rounded}    onChange={v => update("rounded", v)} />

      <Divider />

      {/* ── State steps ── */}
      <SectionLabel>Hover / Pressed 亮度偏移</SectionLabel>
      {/* strategy indicator */}
      {(() => {
        const isHsl = config.btnAlpha > 0.05 || (config.showIconBg && config.iconBgAlpha > 0.05);
        return (
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            marginBottom: 12, padding: "6px 10px", borderRadius: 8,
            background: isHsl ? "rgba(22,119,255,0.06)" : "rgba(0,0,0,0.04)",
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
              background: isHsl ? "#1677FF" : "#888",
            }} />
            <span style={{ fontSize: 11, color: isHsl ? "#1677FF" : "#888" }}>
              当前策略：{isHsl ? "HSL 亮度偏移" : "蒙层叠加"}
            </span>
          </div>
        );
      })()}
      <SliderRow label="Hover"   value={config.hoverStep}   min={1} max={40} onChange={v => update("hoverStep", v)} />
      <SliderRow label="Pressed" value={config.pressedStep} min={1} max={40} onChange={v => update("pressedStep", v)} />
    </div>
  );
}

/* ─────────────────────────────────────────
   Main
───────────────────────────────────────── */
const INITIAL_BUTTONS = [
  {
    ...DEFAULT_BTN_CONFIG, id: 1,
    btnColor: "#3B82F6", btnAlpha: 1,
    textColor: "#FFFFFF", textAlpha: 1,
    iconColor: "#FFFFFF", iconAlpha: 1,
    iconBgColor: "#FFFFFF", iconBgAlpha: 0.2,
    arrowColor: "#FFFFFF", arrowAlpha: 1,
  },
  {
    ...DEFAULT_BTN_CONFIG, id: 2,
    btnColor: "#FFFFFF", btnAlpha: 1,
    textColor: "#1A1A1A", textAlpha: 1,
    iconColor: "#1A1A1A", iconAlpha: 1,
    iconBgColor: "#000000", iconBgAlpha: 0.08,
    arrowColor: "#1A1A1A", arrowAlpha: 1,
  },
  {
    ...DEFAULT_BTN_CONFIG, id: 3,
    btnColor: "#1A1A1A", btnAlpha: 1,
    textColor: "#FFFFFF", textAlpha: 1,
    iconType: "emoji",
    iconColor: "#FFFFFF", iconAlpha: 1,
    iconBgColor: "#FFFFFF", iconBgAlpha: 0.15,
    arrowColor: "#FFFFFF", arrowAlpha: 0.7,
    layout: "vertical",
  },
  {
    ...DEFAULT_BTN_CONFIG, id: 4,
    btnColor: "#22C55E", btnAlpha: 1,
    textColor: "#FFFFFF", textAlpha: 1,
    iconColor: "#FFFFFF", iconAlpha: 1,
    iconBgColor: "#FFFFFF", iconBgAlpha: 0.25,
    arrowColor: "#FFFFFF", arrowAlpha: 1,
    rounded: true, showLabel: false,
  },
];

let _nextId = 5;

export default function ButtonConfigPlayground() {
  const [buttons, setButtons]     = useState(INITIAL_BUTTONS);
  const [selectedId, setSelectedId] = useState(1);
  const [canvasBg, setCanvasBg]   = useState("#F7F8F9");

  const selectedBtn  = buttons.find(b => b.id === selectedId);
  const isDarkCanvas = luminance(canvasBg) < 0.3;

  const updateBtn = useCallback((updated) => {
    setButtons(prev => prev.map(b => b.id === updated.id ? updated : b));
  }, []);

  const addButton = () => {
    const id = _nextId++;
    setButtons(prev => [...prev, { ...DEFAULT_BTN_CONFIG, id,
      iconColor: "#FFFFFF", iconAlpha: 1,
      arrowColor: "#FFFFFF", arrowAlpha: 1,
    }]);
    setSelectedId(id);
  };

  const removeButton = (id) => {
    if (buttons.length <= 1) return;
    const rest = buttons.filter(b => b.id !== id);
    setButtons(rest);
    if (selectedId === id) setSelectedId(rest[0].id);
  };

  return (
    <div style={{
      display: "flex", height: "100vh",
      fontFamily: "'SF Pro Display', -apple-system, 'Segoe UI', sans-serif",
    }}>

      {/* ── Canvas area ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Toolbar */}
        <div style={{
          height: 48, background: "#FFFFFF", borderBottom: "1px solid #EBEBEB",
          display: "flex", alignItems: "center", padding: "0 20px", gap: 10, flexShrink: 0,
        }}>
          <span style={{ fontSize: 12, color: "#aaa", fontWeight: 500 }}>画布</span>
          {CANVAS_BGS.map(c => (
            <div key={c} onClick={() => setCanvasBg(c)} title={c} style={{
              width: 22, height: 22, borderRadius: 6, background: c, cursor: "pointer",
              border: canvasBg === c ? "2px solid #1677FF" : "1.5px solid rgba(0,0,0,0.15)",
              boxSizing: "border-box",
              transform: canvasBg === c ? "scale(1.2)" : "scale(1)",
              transition: "transform 0.1s",
            }} />
          ))}
          <div style={{ flex: 1 }} />
          <button onClick={addButton} style={{
            height: 30, padding: "0 14px", borderRadius: 8,
            border: "1px solid #E5E7EB", background: "#FAFAFA",
            cursor: "pointer", fontSize: 12, color: "#555", fontWeight: 500,
          }}>+ 添加按钮</button>
        </div>

        {/* Canvas */}
        <div style={{
          flex: 1, background: canvasBg, padding: 40,
          overflowY: "auto", transition: "background 0.2s",
        }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
            {buttons.map(btn => (
              <div
                key={btn.id}
                onClick={() => setSelectedId(btn.id)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "7px 8px 7px 7px", borderRadius: 18,
                  /* only border, no bg fill on selection */
                  border: selectedId === btn.id
                    ? "1.5px solid rgba(22,119,255,0.55)"
                    : "1.5px solid transparent",
                  cursor: "pointer",
                  transition: "border-color 0.15s",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
                  <ConfigurableButton config={btn} canvasBg={canvasBg} />
                  {/* strategy badge */}
                  {(() => {
                    const strategy = (btn.btnAlpha > 0.05 || (btn.showIconBg && btn.iconBgAlpha > 0.05)) ? "hsl" : "overlay";
                    const isHsl = strategy === "hsl";
                    return (
                      <span style={{
                        fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
                        padding: "2px 7px", borderRadius: 4,
                        background: isHsl ? "rgba(22,119,255,0.10)" : "rgba(0,0,0,0.07)",
                        color: isHsl ? "#1677FF" : (isDarkCanvas ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)"),
                        userSelect: "none",
                      }}>
                        {isHsl ? "HSL 亮度偏移" : "蒙层叠加"}
                      </span>
                    );
                  })()}
                </div>
                {buttons.length > 1 && (
                  <div
                    onClick={e => { e.stopPropagation(); removeButton(btn.id); }}
                    title="删除"
                    style={{
                      width: 20, height: 20, borderRadius: "50%",
                      background: isDarkCanvas ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.1)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", fontSize: 14, lineHeight: 1,
                      color: isDarkCanvas ? "#fff" : "#666",
                      flexShrink: 0, alignSelf: "flex-start",
                    }}
                  >×</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Config panel ── */}
      <div style={{
        width: 296, background: "#FFFFFF", borderLeft: "1px solid #EBEBEB",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        <div style={{
          height: 48, borderBottom: "1px solid #EBEBEB",
          display: "flex", alignItems: "center", padding: "0 18px", flexShrink: 0,
        }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A" }}>按钮</span>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 12, color: "#1677FF", fontWeight: 500 }}>#{selectedId}</span>
        </div>
        {selectedBtn && (
          <ConfigPanel key={selectedId} config={selectedBtn} onChange={updateBtn} />
        )}
      </div>
    </div>
  );
}
