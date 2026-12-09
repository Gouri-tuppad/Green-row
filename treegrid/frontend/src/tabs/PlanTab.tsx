import { useEffect, useState } from "react";
import { api } from "../api";
import PlotMap from "../components/PlotMap";
import type { PlanState } from "../components/usePlan";
import { Card, Note, Num, Row } from "../components/ui";
import type { Parcel, TreePreset } from "../types";

export default function PlanTab({ parcel, presets, plan }: { parcel: Parcel; presets: Record<string, TreePreset>; plan: PlanState }) {
  const { params: p, result: r, error, set, setTree, reset } = plan;
  const [pick, setPick] = useState(false);
  const [radius, setRadius] = useState(4);
  const [showDrip, setShowDrip] = useState(false);
  const [saved, setSaved] = useState<{ id: number; tree: string; result: { trees: number }; created_at: string }[]>([]);
  const [msg, setMsg] = useState("");
  const loadSaved = () => api.plans(parcel.id).then(setSaved).catch(() => {});
  useEffect(() => { loadSaved(); }, [parcel.id]); // eslint-disable-line

  const save = async () => {
    try {
      await api.savePlan({
        parcel_id: parcel.id, tree: p.tree, spacing_in_row: p.spacing_in_row, spacing_between_rows: p.spacing_between_rows,
        boundary_margin: p.boundary_margin, pattern: p.pattern, direction: p.direction,
        bearing_deg: p.direction === "bearing" ? p.bearing_deg : null, obstacles: p.obstacles,
      });
      setMsg("Plan saved."); loadSaved();
    } catch (e: any) { setMsg(e.message); }
  };

  const dirName = p.direction === "ns" ? "North–South" : p.direction === "ew" ? "East–West" : r ? `bearing ${r.layout.bearing_deg}° from north` : "";

  return (
    <>
      <Card title="Choose tree and spacing">
        <label className="fld">Tree
          <select value={p.tree} onChange={(e) => setTree(e.target.value)}>
            {Object.keys(presets).map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <div className="two">
          <Num label="Tree to tree in a row (m)" value={p.spacing_in_row} min={1} step={0.1} onChange={(v) => set({ spacing_in_row: v })} />
          <Num label="Row to row (m)" value={p.spacing_between_rows} min={1} step={0.1} disabled={p.pattern === "triangular"} onChange={(v) => set({ spacing_between_rows: v })} />
        </div>
        <div className="two">
          <Num label="Distance from boundary (m)" value={p.boundary_margin} min={0} step={0.5} onChange={(v) => set({ boundary_margin: v })} />
          <label className="fld">Pattern
            <select value={p.pattern} onChange={(e) => set({ pattern: e.target.value as "square" | "triangular" })}>
              <option value="square">Square</option><option value="triangular">Triangular</option>
            </select>
          </label>
        </div>
        <label className="fld">Row direction
          <select value={p.direction} onChange={(e) => set({ direction: e.target.value as typeof p.direction })}>
            <option value="ns">Rows run North–South</option>
            <option value="ew">Rows run East–West</option>
            <option value="edge">Along longest boundary edge</option>
            <option value="bearing">Custom bearing</option>
          </select>
        </label>
        {p.direction === "bearing" && (
          <label className="fld">Bearing from north: {p.bearing_deg}°
            <input type="range" min={0} max={179} value={p.bearing_deg} onChange={(e) => set({ bearing_deg: +e.target.value })} />
          </label>
        )}
        <label className="chk"><input type="checkbox" checked={showDrip} onChange={(e) => setShowDrip(e.target.checked)} /> Show drip lines on map</label>
        <label className="chk"><input type="checkbox" checked={pick} onChange={(e) => setPick(e.target.checked)} /> Tap the map to add an obstacle (borewell, tree, rock)</label>
        {pick && <Num label="Clear radius (m)" value={radius} min={1} step={0.5} onChange={setRadius} />}
        <Note>Typical default spacings. Confirm with your KVK or horticulture officer. Triangular pattern sets row gap to 0.866 × tree gap.</Note>
      </Card>

      <Card title="Plantation layout">
        <PlotMap boundary={parcel.boundary.coordinates} points={r?.layout.points} lines={showDrip ? r?.layout.drip_lines : undefined}
          obstacles={p.obstacles} marginM={p.boundary_margin} spacingM={Math.min(p.spacing_in_row, p.spacing_between_rows)}
          onPick={pick ? (lon, lat) => set({ obstacles: [...p.obstacles, { lon, lat, radius_m: radius }] }) : undefined}
          label="Plantation layout" />
        {p.obstacles.length > 0 && (
          <div style={{ marginTop: 8 }}>
            {p.obstacles.map((o, i) => (
              <Row key={i} k={`Obstacle ${i + 1} (${o.radius_m} m)`} v={<button className="ghost sm" onClick={() => set({ obstacles: p.obstacles.filter((_, j) => j !== i) })}>Remove</button>} />
            ))}
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </Card>

      <Card title="Plantation summary">
        {r ? (
          <>
            <Row k="Tree" v={p.tree} />
            <Row k="Trees that fit" v={r.layout.trees} />
            <Row k="Trees per acre" v={r.layout.trees_per_acre} />
            <Row k="Rows" v={r.layout.rows} />
            <Row k="Saplings to order (+10%)" v={r.layout.saplings_to_order} />
            <Row k="Row direction" v={dirName} />
            <Row k="Plot area (from boundary)" v={`${r.layout.area_acres} acres`} />
          </>
        ) : <Note>Calculating…</Note>}
        <div className="two">
          <button className="go" onClick={save}>Save plan</button>
          <button className="ghost" style={{ marginTop: 14 }} onClick={reset}>Reset all settings</button>
        </div>
        {msg && <Note>{msg}</Note>}
      </Card>

      {saved.length > 0 && (
        <Card title="Saved plans">
          {saved.map((s) => <Row key={s.id} k={`#${s.id} ${s.tree}`} v={`${s.result.trees} trees`} />)}
        </Card>
      )}
    </>
  );
}
