import { useEffect, useState } from "react";
import { api } from "../api";
import type { PlanState } from "../components/usePlan";
import { Card, money, Note, Num, Row } from "../components/ui";
import type { Parcel, TreePreset } from "../types";

const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COL = ["#9B2C2C", "#B7791F", "#2E7D32"];

export default function KitTab({ parcel, presets, plan }: { parcel: Parcel; presets: Record<string, TreePreset>; plan: PlanState }) {
  const { params: p, result: r, set } = plan;
  const [date, setDate] = useState(() => localStorage.getItem("tg_pd") || "");
  const [sched, setSched] = useState<{ task: string; date: string; days_from_today: number }[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!date) { setSched([]); return; }
    localStorage.setItem("tg_pd", date);
    api.schedule(date).then(setSched).catch(() => setSched([]));
  }, [date]);

  if (!r) return <Note>Calculating…</Note>;
  const rate = (k: string) => r.cost.rates[k] ?? 0;
  const setRate = (k: string) => (v: number) => set({ rates: { ...p.rates, [k]: v } });
  const months = presets[p.tree]?.months ?? [];
  const dirName = p.direction === "ns" ? "North–South" : p.direction === "ew" ? "East–West" : `bearing ${r.layout.bearing_deg}°`;
  const text = [
    "TreeGrid plan (sample data)",
    `Plot: ${parcel.village}, ${parcel.taluk}, ${parcel.district}, Sy ${parcel.survey_no}/${parcel.hissa_no} (${r.layout.area_acres} acres)`,
    `Tree: ${p.tree}`, `Spacing: ${p.spacing_in_row} m × ${p.spacing_between_rows} m, ${p.pattern}`,
    `Distance from boundary: ${p.boundary_margin} m`, `Rows run: ${dirName}`,
    `Trees: ${r.layout.trees} (${r.layout.trees_per_acre} per acre)`, `Saplings to order (+10%): ${r.layout.saplings_to_order}`,
    `Estimated cost: ${money(r.cost.total)}`, date ? `Planned planting date: ${date}` : "",
    "Indicative only; confirm with your KVK and the survey sketch.",
  ].filter(Boolean).join("\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setMsg("Copied. You can paste it into WhatsApp."); } catch { setMsg("Select the text and copy it manually."); }
  };
  const status = (d: number) => d < 0 ? "Past" : d === 0 ? "Today" : d <= 7 ? `Due in ${d} days` : `In ${d} days`;

  return (
    <>
      <Note bright>Plan kit for <b>{p.tree}</b> ({p.spacing_in_row} m × {p.spacing_between_rows} m). Change tree or spacing in PLAN PLANTATION.</Note>

      <details open><summary>Cost estimate and sapling order</summary>
        <div className="two"><Num label="Sapling (Rs each)" value={rate("sapling")} onChange={setRate("sapling")} />
          <Num label="Pit digging (Rs/pit)" value={rate("pit")} onChange={setRate("pit")} /></div>
        <div className="two"><Num label="Manure (Rs/pit)" value={rate("manure")} onChange={setRate("manure")} />
          <Num label="Planting labour (Rs/tree)" value={rate("labour")} onChange={setRate("labour")} /></div>
        <Num label="Drip system (Rs/tree)" value={rate("drip")} onChange={setRate("drip")} />
        <Note>Sample rates. Replace with your local quotes.</Note>
        <table><tbody>
          <tr><td>Saplings ({r.cost.order_sheet.order_quantity})</td><td>{money(r.cost.items.saplings)}</td></tr>
          <tr><td>Pit digging ({r.layout.trees} pits)</td><td>{money(r.cost.items.pit_digging)}</td></tr>
          <tr><td>Manure</td><td>{money(r.cost.items.manure)}</td></tr>
          <tr><td>Planting labour</td><td>{money(r.cost.items.planting_labour)}</td></tr>
          <tr><td>Drip system</td><td>{money(r.cost.items.drip_system)}</td></tr>
          <tr className="tot"><td>Total estimate</td><td>{money(r.cost.total)}</td></tr>
          <tr><td>Per acre</td><td>{money(r.cost.per_acre)}</td></tr>
        </tbody></table>
        <h2 style={{ marginTop: 12 }}>Sapling order sheet</h2>
        <Row k="Tree" v={r.cost.order_sheet.tree} />
        <Row k="Trees planned" v={r.cost.order_sheet.trees_planned} />
        <Row k="Gap-fill extra (10%)" v={r.cost.order_sheet.gap_fill} />
        <Row k="Order quantity" v={r.cost.order_sheet.order_quantity} />
        <Row k="Pit size" v={`${r.cost.order_sheet.pit_size_m3} m³`} />
      </details>

      <details><summary>Intercropping suggestions</summary>
        <Note bright>Free strip between rows: about {r.intercropping.free_strip_m} m (1.5 m clear each side of a row), roughly {r.intercropping.approx_acres} acres of the plot.</Note>
        {r.intercropping.options.length ? r.intercropping.options.map((o) => <Row key={o} k={o} v="" />) : <Note>No intercrop recommended at this spacing.</Note>}
        <Note>Indicative only. Confirm crops and years with your KVK.</Note>
      </details>

      <details><summary>Drip irrigation planning</summary>
        <div className="two">
          <Num label="Emitters per tree" value={p.emitters_per_tree} min={1} onChange={(v) => set({ emitters_per_tree: Math.round(v) })} />
          <Num label="Litres per tree per day" value={p.litres_per_tree_day ?? presets[p.tree]?.lpd ?? 0} onChange={(v) => set({ litres_per_tree_day: v })} />
        </div>
        <Note>Tick "Show drip lines on map" in PLAN PLANTATION to see the lines.</Note>
        <Row k="Lateral pipe (approx.)" v={`${Math.round(r.drip.lateral_m)} m`} />
        <Row k="Main line (approx.)" v={`${Math.round(r.drip.main_line_m)} m`} />
        <Row k="Emitters" v={r.drip.emitters} />
        <Row k="Water per day" v={`${r.drip.water_m3_per_day} m³`} />
        <Row k="Per acre per day" v={`${r.drip.water_m3_per_acre_day} m³`} />
      </details>

      <details><summary>Planting calendar and reminders</summary>
        <Note bright>Indicative planting months (green best, amber possible, red avoid):</Note>
        <div className="months">{MN.map((m, i) => <div key={m} style={{ background: COL[months[i] ?? 0] }}>{m}</div>)}</div>
        <label className="fld">Planned planting date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {sched.length > 0 && (
          <table><tbody>
            {sched.map((s) => (
              <tr key={s.task}><td>{s.task}</td><td>{new Date(s.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}<br /><span className="due">{status(s.days_from_today)}</span></td></tr>
            ))}
          </tbody></table>
        )}
        <Note>Reminders show here when you open the app. Sample schedule; confirm with your KVK.</Note>
      </details>

      <details open><summary>Share this plan</summary>
        <textarea readOnly rows={10} value={text} aria-label="Plan text" />
        <div className="two no-print">
          <button className="go" onClick={copy}>Copy plan text</button>
          <button className="ghost" style={{ marginTop: 14 }} onClick={() => window.print()}>Print / save as PDF</button>
        </div>
        {msg && <Note>{msg}</Note>}
      </details>
    </>
  );
}
