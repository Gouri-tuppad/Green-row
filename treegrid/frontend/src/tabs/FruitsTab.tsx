import { api } from "../api";
import { Card, Fetch, Note, Row } from "../components/ui";
import type { Parcel } from "../types";

export default function FruitsTab({ parcel }: { parcel: Parcel }) {
  return (
    <Fetch load={() => api.fruits(parcel.id)} deps={[parcel.id]}>
      {(f) => (
        <>
          <Card title="Farmer profile">
            <Row k="Farmer ID" v={f.farmer_id} /><Row k="Linked land" v={f.linked_land} /><Row k="Rainfall (7 days)" v={`${f.rainfall_7d_mm} mm`} />
          </Card>
          <Card title="Schemes">{f.schemes.map((s: any) => <Row key={s.name} k={s.name} v={s.status} />)}</Card>
          <Card title="Advisories">{f.advisories.map((a: string) => <Note key={a} bright>{a}</Note>)}</Card>
          <Note>Sample data served by the backend adapter.</Note>
        </>
      )}
    </Fetch>
  );
}
