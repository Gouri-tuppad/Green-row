import { useState } from "react";
import { api } from "../api";
import { Card, Fetch, Row } from "../components/ui";
import type { Parcel } from "../types";

export default function CropTab({ parcel }: { parcel: Parcel }) {
  const [n, setN] = useState(0);
  const [season, setSeason] = useState("Rabi 2026-27");
  const [crop, setCrop] = useState("Coconut");
  const [irr, setIrr] = useState("Drip");
  const [area, setArea] = useState("12");
  const [err, setErr] = useState("");
  const add = async () => {
    setErr("");
    try { await api.addCrop({ parcel_id: parcel.id, season, crop, irrigation: irr, area_acres: parseFloat(area) || null }); setN(n + 1); }
    catch (e: any) { setErr(e.message); }
  };
  return (
    <>
      <Card title="Crop records">
        <Fetch load={() => api.crops(parcel.id)} deps={[parcel.id, n]}>
          {(rows) => rows.length ? <>{rows.map((c) => <Row key={c.id} k={c.season} v={`${c.crop} · ${c.irrigation ?? "-"} · ${c.area_acres ?? "-"} ac`} />)}</> : <p className="note">No entries yet.</p>}
        </Fetch>
      </Card>
      <Card title="Add crop entry">
        <label className="fld">Season<input value={season} onChange={(e) => setSeason(e.target.value)} /></label>
        <label className="fld">Crop<select value={crop} onChange={(e) => setCrop(e.target.value)}>{["Coconut", "Ragi", "Banana", "Mango", "Arecanut"].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="fld">Irrigation<select value={irr} onChange={(e) => setIrr(e.target.value)}>{["Drip", "Borewell", "Rain-fed"].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="fld">Area (acres)<input type="number" value={area} onChange={(e) => setArea(e.target.value)} /></label>
        <button className="go" onClick={add}>Save entry</button>
        {err && <p className="error">{err}</p>}
      </Card>
    </>
  );
}
