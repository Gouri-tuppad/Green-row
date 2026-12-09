import PlotMap from "../components/PlotMap";
import { Card, Row, ag, cents, Note } from "../components/ui";
import type { Parcel } from "../types";

export default function LandTab({ parcel: p, onPlan }: { parcel: Parcel; onPlan: () => void }) {
  const e = p.extent;
  const ext: [string, { acres: number; guntas: number }][] = [
    ["Total extent", e.total], ["Karab A", e.karab_a], ["Karab B", e.karab_b], ["Remaining (cultivable)", e.remaining],
  ];
  return (
    <>
      <Card title="Owner details">
        {p.owners.map((o) => (
          <Row key={o.name} k={o.name} v={<>{o.share_percent}%{o.registered_since && <><br />since {o.registered_since}</>}{o.mode && <> ({o.mode})</>}</>} />
        ))}
        <Row k="Survey No." v={p.survey_no} />
        <Row k="Hissa No." v={p.hissa_no} />
        <Row k="Patta" v={p.patta ?? "-"} />
        <Row k="Soil type" v={p.soil ?? "-"} />
        <Row k="Land type" v={p.land_type ?? "-"} />
        <Row k="Land ID" v={p.land_id ?? "-"} />
      </Card>
      <Card title="Satellite view">
        <PlotMap boundary={p.boundary.coordinates} label={`Boundary of survey ${p.survey_no}/${p.hissa_no}`} />
        <Note>Indicative boundary. Confirm with the survey sketch (Tippan) before digging near the edges.</Note>
        <button className="ghost" onClick={onPlan}>Plan plantation →</button>
      </Card>
      <Card title="Extent of land">
        <table>
          <thead><tr><th></th><th>Acre-Gunta</th><th>Cents</th></tr></thead>
          <tbody>
            {ext.map(([k, v], i) => (
              <tr key={k} className={i === 3 ? "tot" : ""}><td>{k}</td><td>{ag(v)}</td><td>{cents(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Revenue (Rs.paise)">
        <table>
          <tbody>
            {([["Land revenue", p.revenue.land_revenue], ["Jodi", p.revenue.jodi], ["Cesses", p.revenue.cesses], ["Water rate", p.revenue.water_rate]] as const).map(([k, v]) => (
              <tr key={k}><td>{k}</td><td>Rs. {v.toFixed(2)}</td></tr>
            ))}
            <tr className="tot"><td>Total</td><td>Rs. {p.revenue.total.toFixed(2)}</td></tr>
          </tbody>
        </table>
      </Card>
    </>
  );
}
