import { useEffect, useState } from "react";
import { api, ApiError, Query } from "../api";
import { useI18n } from "../i18n";
import type { Parcel } from "../types";

export default function Search({ onOpen }: { onOpen: (p: Parcel) => void }) {
  const { t } = useI18n();
  const [q, setQ] = useState<Query>({ district: "Mandya", taluk: "Malavalli", village: "Halli", survey_no: "42", hissa_no: "1" });
  const [mine, setMine] = useState<Parcel[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.mine().then(setMine).catch(() => {}); }, []);
  const set = (k: keyof Query) => (e: React.ChangeEvent<HTMLInputElement>) => setQ({ ...q, [k]: e.target.value });

  const find = async () => {
    setErr(""); setBusy(true);
    try {
      try { onOpen(await api.lookup(q)); }
      catch (e) {
        if (e instanceof ApiError && e.status === 404) onOpen(await api.link(q));   // demo mode links the sample parcel
        else throw e;
      }
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="pad">
      <h2>{t("search", "Find your land")}</h2>
      <label className="fld">{t("district", "District")}<input value={q.district} onChange={set("district")} /></label>
      <label className="fld">{t("taluk", "Taluk")}<input value={q.taluk} onChange={set("taluk")} /></label>
      <label className="fld">{t("village", "Village")}<input value={q.village} onChange={set("village")} /></label>
      <div className="two">
        <label className="fld">{t("survey", "Survey No.")}<input value={q.survey_no} onChange={set("survey_no")} /></label>
        <label className="fld">{t("hissa", "Hissa No.")}<input value={q.hissa_no} onChange={set("hissa_no")} /></label>
      </div>
      <button className="go" disabled={busy} onClick={find}>{busy ? "Searching…" : "View land details"}</button>
      {err && <p className="error">{err}</p>}
      <p className="note">Demo: only Mandya › Malavalli › Halli › Survey 42, Hissa 1 has a sample record.</p>
      {mine.length > 0 && (
        <div className="card">
          <h2>My parcels</h2>
          {mine.map((p) => (
            <div className="row" key={p.id}>
              <span>{p.village}, Sy {p.survey_no}/{p.hissa_no}</span>
              <button className="ghost sm" onClick={() => onOpen(p)}>Open</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
