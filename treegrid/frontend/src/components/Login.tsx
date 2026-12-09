import { useState } from "react";
import { api, setToken } from "../api";
import { useI18n } from "../i18n";

export default function Login({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [phone, setPhone] = useState("9000000002");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  const send = async () => {
    setErr("");
    try { await api.requestOtp(phone); setSent(true); } catch (e: any) { setErr(e.message); }
  };
  const verify = async () => {
    setErr("");
    try { const r = await api.verifyOtp(phone, otp); setToken(r.access_token); onDone(); } catch (e: any) { setErr(e.message); }
  };

  return (
    <div className="login">
      <h2>{t("login", "Log in")}</h2>
      <label className="fld">{t("phone", "Mobile number")}
        <input value={phone} inputMode="numeric" maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
      </label>
      {!sent ? (
        <button className="go" disabled={phone.length !== 10} onClick={send}>Send OTP</button>
      ) : (
        <>
          <label className="fld">OTP
            <input value={otp} inputMode="numeric" maxLength={6} onChange={(e) => setOtp(e.target.value)} />
          </label>
          <p className="note">Demo mode: the OTP is 123456.</p>
          <button className="go" disabled={otp.length < 4} onClick={verify}>Verify and continue</button>
        </>
      )}
      {err && <p className="error">{err}</p>}
    </div>
  );
}
