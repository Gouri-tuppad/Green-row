import { useState } from "react";
import { hasToken, setToken } from "./api";
import Login from "./components/Login";
import ParcelView from "./components/ParcelView";
import Search from "./components/Search";
import { useI18n } from "./i18n";
import type { Parcel } from "./types";

export default function App() {
  const [authed, setAuthed] = useState(hasToken());
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const { lang, setLang, t } = useI18n();

  const logout = () => { setToken(null); setParcel(null); setAuthed(false); };
  const top = (
    <header className="topbar">
      <h1>TreeGrid</h1>
      <div className="btns">
        <span className="badge">Sample data</span>
        <button className="ghost sm" onClick={() => setLang(lang === "en" ? "kn" : "en")}>{lang === "en" ? "ಕನ್ನಡ" : "EN"}</button>
        {authed && <button className="ghost sm" onClick={logout}>{t("logout", "Log out")}</button>}
      </div>
    </header>
  );

  if (!authed) return <>{top}<Login onDone={() => setAuthed(true)} /></>;
  if (!parcel) return <>{top}<Search onOpen={setParcel} /></>;
  return <>{top}<ParcelView parcel={parcel} onBack={() => setParcel(null)} /></>;
}
