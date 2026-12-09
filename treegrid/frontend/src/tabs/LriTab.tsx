import { api } from "../api";
import { Card, Fetch, Note, Row } from "../components/ui";
import type { Parcel } from "../types";

const cls = (r: string) => (r.startsWith("Suitable") ? "ok" : r.startsWith("Moderately") ? "mid" : "bad");

export default function LriTab({ parcel }: { parcel: Parcel }) {
  return (
    <Fetch load={() => api.lri(parcel.id)} deps={[parcel.id]}>
      {(l) => (
        <>
          <Card title="Land Resource Inventory">
            <Row k="Soil" v={l.soil} /><Row k="Depth" v={l.depth} /><Row k="Texture" v={l.texture} />
            <Row k="Drainage" v={l.drainage} /><Row k="Slope" v={l.slope} /><Row k="Erosion" v={l.erosion} />
            <Row k="Capability class" v={l.capability} />
          </Card>
          <Card title="Crop suitability">
            {l.suitability.map((s: any) => <span key={s.crop} className={"chip " + cls(s.rating)}>{s.crop}: {s.rating}</span>)}
          </Card>
          <Note>Sample data served by the backend adapter.</Note>
        </>
      )}
    </Fetch>
  );
}
