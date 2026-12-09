import { useEffect, useMemo, useRef, useState } from "react";
import { fromWorld, LL, mpp, TILE, toWorld } from "../geo";

const TILE_URL = (import.meta.env.VITE_TILE_URL as string | undefined) || "";

interface Props {
  boundary: number[][][];
  points?: LL[];
  lines?: LL[][];
  obstacles?: { lon: number; lat: number; radius_m: number }[];
  marginM?: number;
  spacingM?: number;
  onPick?: (lon: number, lat: number) => void;
  label?: string;
}

/** Draws a plot (and optional tree grid) in Web-Mercator pixels, with optional satellite tiles, zoom and pan. */
export default function PlotMap({ boundary, points, lines, obstacles, marginM = 0, spacingM = 7.5, onPick, label }: Props) {
  const ring = boundary[0] as LL[];
  const lat0 = ring.reduce((a, p) => a + p[1], 0) / ring.length;

  const z = useMemo(() => {
    for (let zz = 19; zz > 12; zz--) {
      const w = ring.map(([lo, la]) => toWorld(lo, la, zz));
      const xs = w.map((p) => p[0]), ys = w.map((p) => p[1]);
      if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) <= 900) return zz;
    }
    return 13;
  }, [ring]);

  const geo = useMemo(() => {
    const w = ring.map(([lo, la]) => toWorld(lo, la, z));
    const xs = w.map((p) => p[0]), ys = w.map((p) => p[1]);
    const pad = 0.08 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    return { w, x0, y0, W: Math.max(...xs) + pad - x0, H: Math.max(...ys) + pad - y0 };
  }, [ring, z]);

  const [view, setView] = useState({ k: 1, cx: geo.x0 + geo.W / 2, cy: geo.y0 + geo.H / 2 });
  useEffect(() => setView({ k: 1, cx: geo.x0 + geo.W / 2, cy: geo.y0 + geo.H / 2 }), [geo]);

  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const px = (m: number) => m / mpp(lat0, z);

  const vw = geo.W / view.k, vh = geo.H / view.k;
  const viewBox = `${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`;
  const zoom = (f: number) => setView((v) => ({ ...v, k: Math.min(12, Math.max(1, v.k * f)) }));

  useEffect(() => {   // wheel zoom needs a non-passive listener
    const el = svgRef.current;
    if (!el) return;
    const h = (e: WheelEvent) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2); };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, []);

  const tiles = useMemo(() => {
    if (!TILE_URL) return [];
    const out: { x: number; y: number; url: string }[] = [];
    const t0x = Math.floor(geo.x0 / TILE) - 1, t1x = Math.floor((geo.x0 + geo.W) / TILE) + 1;
    const t0y = Math.floor(geo.y0 / TILE) - 1, t1y = Math.floor((geo.y0 + geo.H) / TILE) + 1;
    for (let tx = t0x; tx <= t1x; tx++) for (let ty = t0y; ty <= t1y; ty++)
      out.push({ x: tx * TILE, y: ty * TILE, url: TILE_URL.replace("{z}", String(z)).replace("{x}", String(tx)).replace("{y}", String(ty)) });
    return out.slice(0, 80);
  }, [geo, z]);

  const polyPts = geo.w.map((p) => p.join(",")).join(" ");
  const dots = useMemo(() => (points || []).map(([lo, la]) => { const [x, y] = toWorld(lo, la, z); return `M${x.toFixed(1)} ${y.toFixed(1)}h0`; }).join(""), [points, z]);
  const dripD = useMemo(() => (lines || []).map((l) => l.map(([lo, la], i) => { const [x, y] = toWorld(lo, la, z); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join("")).join(""), [lines, z]);
  const dotW = Math.max(1.4, px(spacingM) * 0.5);

  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, el = svgRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    const s = vw / el.getBoundingClientRect().width;
    setView((v) => ({ ...v, cx: v.cx - dx * s, cy: v.cy - dy * s }));
    d.x = e.clientX; d.y = e.clientY;
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current, el = svgRef.current;
    drag.current = null;
    if (d && !d.moved && onPick && el) {
      const pt = el.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const m = el.getScreenCTM();
      if (m) { const p = pt.matrixTransform(m.inverse()); const [lo, la] = fromWorld(p.x, p.y, z); onPick(lo, la); }
    }
  };

  return (
    <div className="map">
      <div className="mapwrap">
        <svg ref={svgRef} viewBox={viewBox} role="img" aria-label={label || "Plot map"} style={{ touchAction: "none", cursor: onPick ? "crosshair" : "grab" }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
          <defs><clipPath id="plotclip"><polygon points={polyPts} /></clipPath></defs>
          <rect x={geo.x0 - geo.W} y={geo.y0 - geo.H} width={geo.W * 3} height={geo.H * 3} fill="#5E7F43" />
          {tiles.map((t) => <image key={t.url} href={t.url} x={t.x} y={t.y} width={TILE} height={TILE} />)}
          <polygon points={polyPts} fill="#F4D03F" fillOpacity={0.15} />
          {marginM > 0 && <polygon points={polyPts} fill="none" stroke="#FF8A1F" strokeOpacity={0.45} strokeWidth={2 * px(marginM)} clipPath="url(#plotclip)" />}
          <polygon points={polyPts} fill="none" stroke="#FFD93B" strokeWidth={3 / view.k + 1} strokeLinejoin="round" />
          {dots && <path d={dots} stroke="#7CFF5C" strokeWidth={dotW} strokeLinecap="round" fill="none" />}
          {dripD && <path d={dripD} stroke="#4FC3F7" strokeWidth={1.3} fill="none" />}
          {(obstacles || []).map((o, i) => { const [x, y] = toWorld(o.lon, o.lat, z); return <circle key={i} cx={x} cy={y} r={px(o.radius_m)} fill="#FF8A1F" fillOpacity={0.35} stroke="#FF8A1F" strokeWidth={1.5} />; })}
        </svg>
        <div className="north">N<br />↑</div>
      </div>
      <div className="mapbtns">
        <button className="ghost" onClick={() => zoom(1 / 1.5)} aria-label="Zoom out">−</button>
        <button className="ghost" onClick={() => setView({ k: 1, cx: geo.x0 + geo.W / 2, cy: geo.y0 + geo.H / 2 })}>Reset zoom</button>
        <button className="ghost" onClick={() => zoom(1.5)} aria-label="Zoom in">+</button>
      </div>
      <p className="note">Zoom {view.k.toFixed(1)}×. Drag to move.{TILE_URL ? "" : " Set VITE_TILE_URL to show satellite imagery."}</p>
    </div>
  );
}
