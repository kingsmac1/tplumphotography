import { useMemo, useRef, useState, type FormEvent } from "react";
import type { ContactContent } from "@/cms/types";
import { looksLikeSpam, normalizeContact, validateContact, type ContactInput, type FieldErrors } from "@/lib/forms/contact";
import { callFunction } from "@/lib/functions";
import { ArrowUpRight } from "lucide-react";

const COUNTRIES: [code: string, flag: string, dial: string, name: string][] = [
  ["CA", "🇨🇦", "+1", "Canada"], ["US", "🇺🇸", "+1", "United States"], ["GB", "🇬🇧", "+44", "United Kingdom"], ["NG", "🇳🇬", "+234", "Nigeria"],
  ["GH", "🇬🇭", "+233", "Ghana"], ["FR", "🇫🇷", "+33", "France"], ["DE", "🇩🇪", "+49", "Germany"], ["IN", "🇮🇳", "+91", "India"],
  ["PH", "🇵🇭", "+63", "Philippines"], ["JM", "🇯🇲", "+1", "Jamaica"], ["KE", "🇰🇪", "+254", "Kenya"], ["ZA", "🇿🇦", "+27", "South Africa"],
  ["AU", "🇦🇺", "+61", "Australia"], ["MX", "🇲🇽", "+52", "Mexico"], ["IT", "🇮🇹", "+39", "Italy"], ["ES", "🇪🇸", "+34", "Spain"],
];
const PLACEHOLDER: Record<string, string> = { CA: "(506) 234-5678", US: "(201) 555-0123", GB: "07400 123456", NG: "0802 123 4567" };

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton" }).format(new Date());

/**
 * The Contact page form, in the look of the former wedding booking form (both designs): small labels above square
 * bordered fields in two columns, then a black button with an arrow. Validates in the browser and again on the server.
 */
export default function ContactForm({ form }: { form: ContactContent["form"] }) {
  const L = form.labels;
  const empty: ContactInput = { first_name: "", last_name: "", email: "", phone: "", service: form.serviceOptions[0] ?? "", service_other: "", event_date: "", location: "", instagram: "", heard_from: form.heardOptions[0] ?? "", message: "", website: "" };
  const [v, setV] = useState<ContactInput>(empty);
  const [cc, setCc] = useState("CA");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [fail, setFail] = useState("");
  const rendered = useRef(Date.now());
  const country = useMemo(() => COUNTRIES.find((c) => c[0] === cc)!, [cc]);
  const set = (k: keyof ContactInput) => (e: { target: { value: string } }) => { setV((x) => ({ ...x, [k]: e.target.value })); if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined })); };
  const isOthers = /^others?$/i.test(v.service);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFail("");
    const phone = v.phone && !v.phone.trim().startsWith("+") ? `${country[2]} ${v.phone.trim()}` : v.phone;
    const data = normalizeContact({ ...v, phone });
    const errs = validateContact(data, { services: form.serviceOptions, today: today() });
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector<HTMLElement>(".cform .invalid")?.focus();
      return;
    }
    if (looksLikeSpam(data, Date.now() - rendered.current)) { setState("done"); return; }
    setState("sending");
    const res = await callFunction("form-submit", { form: "contact", ...data });
    if (res.ok) { setState("done"); return; }
    setState("idle");
    if (!res.ok && res.fields) setErrors(res.fields as FieldErrors);
    setFail(res.error);
  }

  if (state === "done") return <div className="cform" role="status"><div className="cform__done">{form.success}</div></div>;

  const err = (k: keyof ContactInput) => errors[k] && <div className="cform__err" id={`err-${k}`}>{errors[k]}</div>;
  const aria = (k: keyof ContactInput) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `err-${k}` : undefined, className: errors[k] ? "invalid" : undefined });
  const req = <span aria-hidden="true"> *</span>;
  const nameWord = L.name.toLowerCase();

  return (
    <form className="cform" noValidate onSubmit={submit}>
      <div className="cform__f"><label htmlFor="cf-first">{L.first} {nameWord}{req}</label><input id="cf-first" autoComplete="given-name" value={v.first_name} onChange={set("first_name")} required {...aria("first_name")} />{err("first_name")}</div>
      <div className="cform__f"><label htmlFor="cf-last">{L.last} {nameWord}{req}</label><input id="cf-last" autoComplete="family-name" value={v.last_name} onChange={set("last_name")} required {...aria("last_name")} />{err("last_name")}</div>
      <div className="cform__f"><label htmlFor="cf-email">{L.email}{req}</label><input id="cf-email" type="email" autoComplete="email" value={v.email} onChange={set("email")} required {...aria("email")} />{err("email")}</div>
      <div className="cform__f">
        <label htmlFor="cf-phone">{L.phone}{req}</label>
        <div className="cform__phone">
          <select className="cform__cc" aria-label="Country code" value={cc} onChange={(e) => setCc(e.target.value)}>
            {COUNTRIES.map(([code, flag, dial, name]) => <option key={code} value={code} title={`${name} ${dial}`}>{flag} {dial}</option>)}
          </select>
          <input id="cf-phone" type="tel" autoComplete="tel-national" placeholder={PLACEHOLDER[cc] ?? ""} value={v.phone} onChange={set("phone")} required {...aria("phone")} />
        </div>
        {err("phone")}
      </div>
      <div className="cform__f">
        <label htmlFor="cf-service">{L.service}{req}</label>
        <select id="cf-service" value={v.service} onChange={set("service")} required {...aria("service")}>
          {form.serviceOptions.map((o) => <option key={o}>{o}</option>)}
        </select>
        {err("service")}
      </div>
      <div className="cform__f"><label htmlFor="cf-date">{L.date}{req}</label><input id="cf-date" type="date" min={today()} value={v.event_date} onChange={set("event_date")} required {...aria("event_date")} />{err("event_date")}</div>
      {isOthers && (
        <div className="cform__f cform__f--wide">
          <label htmlFor="cf-other">{L.others}</label>
          <input id="cf-other" value={v.service_other} onChange={set("service_other")} placeholder={L.othersHelp} {...aria("service_other")} />
          {err("service_other")}
        </div>
      )}
      <div className="cform__f"><label htmlFor="cf-loc">{L.location}{req}</label><input id="cf-loc" value={v.location} onChange={set("location")} required {...aria("location")} />{err("location")}</div>
      <div className="cform__f"><label htmlFor="cf-ig">{L.instagram}</label><input id="cf-ig" placeholder={L.instagramPlaceholder} value={v.instagram} onChange={set("instagram")} /></div>
      <div className="cform__f cform__f--wide">
        <label htmlFor="cf-heard">{L.heardFrom}</label>
        <select id="cf-heard" value={v.heard_from} onChange={set("heard_from")}>{form.heardOptions.map((o) => <option key={o}>{o}</option>)}</select>
      </div>
      <div className="cform__f cform__f--wide"><label htmlFor="cf-msg">{L.message}</label><textarea id="cf-msg" rows={4} value={v.message} onChange={set("message")} placeholder="Your plans, timeline, the moments that matter most to you…" /></div>
      {/* honeypot */}
      <div className="cform__hp" aria-hidden="true"><label htmlFor="cf-website">Website</label><input id="cf-website" tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></div>
      <div className="cform__submit">
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "SENDING…" : form.submit.toUpperCase()} <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" /></button>
        <p>We reply within 24–48 hours.</p>
      </div>
      {fail && <p className="cform__fail" role="alert">{fail}</p>}
    </form>
  );
}
