import { useEffect, useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import BhoomiTab from "../tabs/BhoomiTab";
import CropTab from "../tabs/CropTab";
import FruitsTab from "../tabs/FruitsTab";
import KisanTab from "../tabs/KisanTab";
import KitTab from "../tabs/KitTab";
import LandTab from "../tabs/LandTab";
import LriTab from "../tabs/LriTab";
import PlanTab from "../tabs/PlanTab";
import type { Parcel, TreePreset } from "../types";
import { usePlan } from "./usePlan";

const TABS = [
  ["land", "LAND"], ["plan", "PLAN PLANTATION"], ["kit", "PLAN KIT"], ["lri", "LRI"],
  ["fruits", "FRUITS"], ["crop", "CROP SURVEY"], ["bhoomi", "BHOOMI FEATURES"], ["kisan", "KISAN TOOLS"],
] as const;
type TabId = (typeof TABS)[number][0];

export default function ParcelView({ parcel, onBack }: { parcel: Parcel; onBack: () => void }) {
  const [presets, setPresets] = useState<Record<string, TreePreset> | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.trees().then(setPresets).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!presets) return <p className="note pad">Loading…</p>;
  return <Inner parcel={parcel} presets={presets} onBack={onBack} />;
}

function Inner({ parcel, presets, onBack }: { parcel: Parcel; presets: Record<string, TreePreset>; onBack: () => void }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<TabId>("land");
  const plan = usePlan(parcel, presets);
  const label = (id: string, en: string) => t(id, en);

  return (
    <>
      <div className="pad no-print" style={{ paddingBottom: 0 }}>
        <button className="ghost" onClick={onBack}>← {t("back", "New search")}</button>
      </div>
      <div className="layout">
        <nav className="rail" aria-label="Sections">
          {TABS.map(([id, en]) => (
            <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label(id, en)}</button>
          ))}
        </nav>
        <div className="main">
          {tab === "land" && <LandTab parcel={parcel} onPlan={() => setTab("plan")} />}
          {tab === "plan" && <PlanTab parcel={parcel} presets={presets} plan={plan} />}
          {tab === "kit" && <KitTab parcel={parcel} presets={presets} plan={plan} />}
          {tab === "lri" && <LriTab parcel={parcel} />}
          {tab === "fruits" && <FruitsTab parcel={parcel} />}
          {tab === "crop" && <CropTab parcel={parcel} />}
          {tab === "bhoomi" && <BhoomiTab parcel={parcel} />}
          {tab === "kisan" && <KisanTab parcel={parcel} tree={plan.params.tree} />}
        </div>
      </div>
    </>
  );
}
