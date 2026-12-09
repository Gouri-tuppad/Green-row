import { useState } from "react";
import { api } from "../api";
import { Card, Fetch, money, Note, Num, Row } from "../components/ui";
import type { Parcel } from "../types";

export default function KisanTab({ parcel, tree }: { parcel: Parcel; tree: string }) {
  return (
    <Fetch load={() => api.kisan(parcel.id)} deps={[parcel.id]}>
      {(k) => (
        <>
          <Note>Farmer tools in the style of Cropwise Grower. Sample data.</Note>
          <details open><summary>Crop advisory ({tree})</summary>
            {(k.advisory[tree] || k.advisory.default).map((a: string) => <Note key={a} bright>{a}</Note>)}
          </details>
          <CropDoctor />
          <details><summary>Mandi prices</summary>
            <table><tbody>{k.mandi.map((m: any) => <tr key={m.item}><td>{m.item}</td><td>{money(m.price)}</td></tr>)}</tbody></table>
            <Note>Sample prices.</Note>
          </details>
          <details><summary>Weather (5 days)</summary>
            <table><tbody>{k.weather.map((w: any) => {
              const d = new Date(); d.setDate(d.getDate() + w.day);
              return <tr key={w.day}><td>{d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</td><td>{w.summary}</td></tr>;
            })}</tbody></table>
            <Note>Sample forecast.</Note>
          </details>
          <AreaCalc />
          <Spray />
          <details><summary>Farm loan</summary><Note bright>{k.loan}</Note></details>
          <ProductScan />
          <details><summary>Rewards</summary><Row k="Points (sample)" v={k.rewards.points} /><Row k="Next reward" v={k.rewards.next_reward} /></details>
        </>
      )}
    </Fetch>
  );
}

function CropDoctor() {
  const [res, setRes] = useState("");
  return (
    <details><summary>Crop Doctor (photo)</summary>
      <label className="fld">Take or choose a leaf photo
        <input type="file" accept="image/*" capture="environment" onChange={() => {
          setRes("Analysing…");
          setTimeout(() => setRes("Sample result: possible beetle damage on the crown. Remove affected material, keep the crown clean, and ask your local horticulture officer about control options."), 900);
        }} />
      </label>
      {res && <Note bright>{res}</Note>}
      <Note>Demo only. The photo is not analysed; a real model would be connected here.</Note>
    </details>
  );
}

function AreaCalc() {
  const [l, setL] = useState(300), [w, setW] = useState(160);
  const m2 = l * w, ac = m2 / 4046.8564224, gu = (ac - Math.floor(ac)) * 40;
  return (
    <details><summary>Farm area calculator</summary>
      <div className="two"><Num label="Length (m)" value={l} onChange={setL} /><Num label="Width (m)" value={w} onChange={setW} /></div>
      <Note bright>{m2.toFixed(0)} m² = {Math.floor(ac)} ac {gu.toFixed(0)} gu ({(ac * 100).toFixed(1)} cents). About {Math.floor(m2 / 56.25)} coconut trees at 7.5 m.</Note>
    </details>
  );
}

function Spray() {
  const [d, setD] = useState(""), [msg, setMsg] = useState("");
  return (
    <details><summary>Spray services</summary>
      <label className="fld">Preferred date<input type="date" value={d} onChange={(e) => setD(e.target.value)} /></label>
      <button className="go" style={{ minHeight: 46 }} onClick={() => setMsg(`Sample request saved for ${d || "the next available date"}. A provider would confirm by SMS.`)}>Request drone spray</button>
      {msg && <Note bright>{msg}</Note>}
    </details>
  );
}

function ProductScan() {
  const [m, setM] = useState("");
  return (
    <details><summary>Product scan</summary>
      <button className="ghost" onClick={() => setM("Sample result: genuine product, batch verified.")}>Scan product QR (demo)</button>
      {m && <Note bright>{m}</Note>}
    </details>
  );
}
