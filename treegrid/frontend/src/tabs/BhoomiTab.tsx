import { useState } from "react";
import { api } from "../api";
import PlotMap from "../components/PlotMap";
import { Note, Row } from "../components/ui";
import type { Parcel } from "../types";

export default function BhoomiTab({ parcel: p }: { parcel: Parcel }) {
  const [name, setName] = useState("Sample Owner A");
  const [found, setFound] = useState<Awaited<ReturnType<typeof api.rtc>> | null>(null);
  const [err, setErr] = useState("");
  const search = async () => {
    setErr("");
    try { setFound(await api.rtc(p.id, name)); } catch (e: any) { setErr(e.message); }
  };
  return (
    <>
      <details open>
        <summary>View RTC by owner name</summary>
        <label className="fld">Owner name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="go" style={{ minHeight: 46 }} onClick={search}>View RTC</button>
        {err && <p className="error">{err}</p>}
        {found && (found.length ? found.map((o) => (
          <div className="card" key={o.name} style={{ marginTop: 8 }}>
            <Row k="Owner" v={o.name} /><Row k="Khata" v={o.khata ?? "-"} />
            <Row k={`Sy ${p.survey_no}/${p.hissa_no}`} v={`${o.share_percent}%`} />
            <Row k="Since" v={o.registered_since ?? "-"} />
          </div>
        )) : <Note>No owner with that name on this parcel.</Note>)}
      </details>

      <details><summary>Know your Land ID</summary>
        <Row k="Survey / Hissa" v={`${p.survey_no} / ${p.hissa_no}`} />
        <Row k="Land ID" v={p.land_id ?? "-"} />
        <Row k="Village" v={`${p.village}, ${p.taluk}`} />
        <Note>Sample ID.</Note>
      </details>

      <details><summary>Mutation status and dependencies</summary>
        {p.mutations.length ? p.mutations.map((m) => (
          <div key={m.ack_no} style={{ marginBottom: 8 }}>
            <Row k={m.ack_no} v={m.type} />
            <Row k="Status" v={m.status + (m.date ? `, ${m.date}` : "")} />
            <Row k="Depends on" v={m.depends_on?.length ? m.depends_on.join("; ") : "Nothing pending"} />
          </div>
        )) : <Note>No mutations.</Note>}
      </details>

      <details><summary>Land conversion request status</summary>
        {p.conversions.length ? p.conversions.map((c) => (
          <div key={c.request_no}>
            <Row k="Request No." v={c.request_no} /><Row k="Purpose" v={c.purpose} />
            <Row k="Applied on" v={c.applied_on} /><Row k="Current stage" v={c.stage} />
          </div>
        )) : <Note>No conversion requests.</Note>}
      </details>

      <details><summary>Final orders</summary>
        {p.orders.length ? p.orders.map((o) => <Row key={o.ref} k={o.type} v={`${o.ref}, ${o.status}, ${o.date}`} />) : <Note>No orders.</Note>}
      </details>

      <details><summary>Ownership history</summary>
        {p.owners.map((o) => <Row key={o.name} k={o.registered_since ?? "-"} v={`${o.name} (${o.mode ?? "-"})`} />)}
      </details>

      <details><summary>Revenue map</summary>
        <PlotMap boundary={p.boundary.coordinates} label="Revenue map" />
        <Note>Sample sketch.</Note>
      </details>

      <details><summary>Survey sketch (Tippan)</summary>
        <Note bright>Sample: boundary points, measurements and neighbouring survey numbers would appear here once the department supplies them.</Note>
      </details>

      <details><summary>Disputes and pendency</summary><Note bright>No sample disputes.</Note></details>
    </>
  );
}
