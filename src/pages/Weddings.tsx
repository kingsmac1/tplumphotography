import { useMemo, useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Calendar } from "lucide-react";
import { IconInstagram as Instagram } from "@/site/icons";
import { useBusinessSettings } from "@/lib/content";
import { createBooking, type BookingPayload } from "@/lib/bookingLog";
import { closeTab, messageLines, prepareWhatsAppTab, rememberWhatsApp, sendToWhatsApp, whatsappUrl } from "@/lib/whatsapp";
import { longDate } from "@/lib/schedule";
import type { SiteContent } from "@/cms/types";
import { SEED, type StoriesContent } from "@/cms/types";
import type { Video } from "@/cms/content";
import { storyHref } from "@/site/stories";
import { InlineFrame, PlayMark, VideoThumb } from "@/site/video/Player";

/** Simple fade-in wrapper (DMI's AnimatedSection). */
const AnimatedSection = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number; distance?: number }) => (
  <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.6, delay }}>{children}</motion.div>
);

const Weddings = ({ site, stories = SEED["wedding-stories"], videos = [] }: { site?: SiteContent; stories?: StoriesContent; videos?: Video[] }) => {
  const instagramUrl = site?.contact.instagramUrl ?? SEED.site.contact.instagramUrl;
  const { settings: business } = useBusinessSettings();
  // Gallery: the couples' albums (Dashboard -> Website -> Wedding Stories), then the wedding films (Dashboard -> Videos).
  const couples = useMemo(() => stories.albums.filter((a) => a.name && (a.cover?.src || a.photos[0]?.src)), [stories]);
  const films = useMemo(() => { const w = videos.filter((v) => /wedding/i.test(v.category)); return w.length ? w : videos; }, [videos]);
  // one film plays at a time, in place (no popup)
  const [playingFilm, setPlayingFilm] = useState<string | null>(null);
  const heroImage = SEED.portfolio.hero.image.src;
  const weddingDateInputRef = useRef<HTMLInputElement | null>(null);

  // Every booking button on the site opens this page at #book: bring the form into view (also after the page has loaded).
  useEffect(() => {
    const timers: number[] = [];
    const go = () => {
      if (window.location.hash !== "#book") return;
      // the router may restore the scroll position just after load, so check again a few times until the form is in view
      [80, 600, 1400].forEach((ms, i) => timers.push(window.setTimeout(() => {
        const el = document.getElementById("book");
        if (el && Math.abs(el.getBoundingClientRect().top - 96) > 40) el.scrollIntoView({ behavior: i === 0 ? "smooth" : "auto", block: "start" });
      }, ms)));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => { window.removeEventListener("hashchange", go); timers.forEach(clearTimeout); };
  }, []);

  const [form, setForm] = useState({
    name: "",
    partnerName: "",
    email: "",
    whatsapp: "",
    agree: false,
    weddingDate: "",
    days: "One day",
    venue: "",
    city: "",
    guests: "",
    notes: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const submitForm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!formValid || submitting) return;
    // Opened during the click so the browser allows it; pointed at WhatsApp once the enquiry is saved.
    const waTab = prepareWhatsAppTab();
    setSubmitting(true);
    setSubmitError("");
    const summary = [form.days, form.guests ? `about ${form.guests} guests` : ""].filter(Boolean).join(", ");
    const payload: BookingPayload = {
      full_name: `${form.name}${form.partnerName ? ` & ${form.partnerName}` : ""}`,
      gender: "",
      shoot_type: "Wedding",
      shoot_date: form.weddingDate,
      shoot_time: "",
      phone: form.whatsapp,
      email: form.email,
      date_of_birth: "",
      social_handles: "",
      inspiration_links: "",
      notes: form.notes,
      location: form.city,
      shoot_setting: form.venue || "Wedding",
      selected_service: "Wedding consultation",
      service_price: "0",
      service_pricing_mode: "wedding_consultation",
      outfits: "",
      selected_extras: "",
      extra_edited_count: "",
      service_total: "0",
      extras_total: "0",
      grand_total: "0",
      service_summary: `Wedding consultation request (${summary})`,
      source: "wedding_form",
    };
    // no package: the studio arranges a consultation and agrees the coverage and price there
    const res = await createBooking({ kind: "wedding", packageId: "", days: form.days === "Two days" ? "two" : "one", extras: [], client: payload, returnUrl: window.location.origin });
    if (!res.ok) { closeTab(waTab); setSubmitting(false); setSubmitError(res.error); return; }
    const text = messageLines(`Hi Tplum, I'd love to book a consultation for our wedding (ref ${res.reference}).`, [
      ["Names", payload.full_name],
      ["Wedding date", longDate(form.weddingDate)],
      ["Days", form.days],
      ["Venue", form.venue],
      ["City", form.city],
      ["Guests", form.guests],
      ["About our day", form.notes],
      ["Phone", form.whatsapp],
      ["Email", form.email],
    ]);
    const url = whatsappUrl(business.phone || "+14034935511", text);
    rememberWhatsApp(res.bookingId, url);
    sendToWhatsApp(waTab, url, true);
    window.location.href = `/booking/confirmed/?b=${res.bookingId}`;
  };

  const formValid = Boolean(form.name && form.email && form.whatsapp && form.weddingDate && form.agree);
  const field = "w-full border border-border px-4 py-3 bg-transparent focus:border-foreground outline-none text-sm";
  const label = "block text-xs font-body text-muted-foreground mb-2";

  return (
    <div className="min-h-screen bg-background text-foreground">
      

      {/* HERO */}
      <section className="relative h-[88vh] min-h-[640px] w-full overflow-hidden">
        {heroImage && (
          <img src={heroImage} alt="Tplum Photography weddings" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6 py-20 md:py-28">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-white/80 tracking-[0.4em] text-xs md:text-sm mb-6"
          >
            WEDDING PHOTOGRAPHY &amp; FILMS
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="font-display text-white text-6xl md:text-8xl lg:text-9xl font-bold leading-[0.9]"
          >
            TPLUM<br />WEDDINGS
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-white/85 font-body max-w-xl mt-8 text-base md:text-lg"
          >
            Calgary | Edmonton | Toronto Wedding & Portrait Photographer + Destination Wedding
            Now accepting bookings for weddings in 2026.
          </motion.p>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <a href="#book" className="inline-flex items-center gap-2 bg-white text-black hover:bg-white/90 text-sm tracking-widest px-5 py-3 transition-colors">
              BOOK A CONSULTATION <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-white/90 hover:text-white text-sm tracking-widest border border-white/40 hover:border-white px-5 py-3 transition-colors">
              <Instagram className="w-4 h-4" /> @TPLUMPHOTOGRAPHY
            </a>
          </motion.div>
        </div>
      </section>

      {/* INTRO */}
      <section className="py-20 px-6 md:px-16 lg:px-20 border-t border-border">
        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
          <AnimatedSection>
            <h2 className="font-display text-4xl md:text-5xl font-bold leading-tight">
              THE TPLUM<br />SIGNATURE
            </h2>
          </AnimatedSection>
          <AnimatedSection delay={0.1}>
            <div className="font-body text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: SEED["the-tplum-signature"].intro.body }} />
            <p className="font-body text-muted-foreground leading-relaxed mt-6">Destination weddings | Available to travel</p>
          </AnimatedSection>
        </div>
      </section>

      {/* GALLERY 1: WEDDING STORIES (one card per couple, each opens their photos) */}
      {couples.length > 0 && (
        <section className="py-20 px-6 md:px-16 lg:px-20 border-t border-border">
          <AnimatedSection>
            <div className="flex justify-between items-end gap-6 mb-12 max-w-6xl mx-auto">
              <h2 className="font-display text-4xl md:text-6xl font-bold">WEDDING<br />STORIES</h2>
              <a href="/wedding-stories/" className="text-xs font-body tracking-widest underline underline-offset-4 hover:no-underline">VIEW ALL STORIES</a>
            </div>
          </AnimatedSection>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-6xl mx-auto">
            {couples.map((a, i) => {
              const cover = a.cover?.src ? a.cover : a.photos[0];
              return (
                <AnimatedSection key={a.name} delay={i * 0.05}>
                  <a href={storyHref(a)} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                      <img src={cover.src} srcSet={cover.srcset || undefined} sizes="(max-width: 1024px) 46vw, 280px" alt={a.name} loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                      <span className="absolute top-3 right-3 bg-background/90 text-foreground text-[10px] font-body font-bold tracking-widest px-2 py-1">
                        {a.photos.length} PHOTO{a.photos.length === 1 ? "" : "S"}
                      </span>
                    </div>
                    <p className="font-display text-xl md:text-2xl font-bold mt-4 leading-tight">{a.name}</p>
                    <p className="text-xs font-body text-muted-foreground tracking-widest mt-1 uppercase">{a.subtitle ? `${a.subtitle} · ` : ""}View story <ArrowUpRight className="inline w-3 h-3" /></p>
                  </a>
                </AnimatedSection>
              );
            })}
          </div>
        </section>
      )}

      {/* GALLERY 2: WEDDING FILMS (played in place, one at a time) */}
      {films.length > 0 && (
        <section className="py-20 px-6 md:px-16 lg:px-20 border-t border-border">
          <AnimatedSection>
            <div className="flex justify-between items-end gap-6 mb-12 max-w-6xl mx-auto">
              <h2 className="font-display text-4xl md:text-6xl font-bold">WEDDING<br />FILMS</h2>
              <a href="/videos/" className="text-xs font-body tracking-widest underline underline-offset-4 hover:no-underline">ALL FILMS</a>
            </div>
          </AnimatedSection>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {films.slice(0, 6).map((v, i) => (
              <AnimatedSection key={v.id} delay={i * 0.05}>
                {playingFilm === v.id ? (
                  <div className="block w-full text-left">
                    <div className={`relative overflow-hidden bg-foreground ${v.orientation === "portrait" ? "aspect-[9/16] h-[min(70vh,640px)] w-auto max-w-full mx-auto" : "aspect-video"}`}>
                      <InlineFrame v={v} />
                    </div>
                    <p className="font-display text-xl font-bold mt-4 leading-tight">{v.title || "Untitled film"}</p>
                    {v.category && <p className="text-xs font-body text-muted-foreground tracking-widest mt-1 uppercase">{v.category}</p>}
                  </div>
                ) : (
                <button type="button" onClick={() => setPlayingFilm(v.id)} className="group block w-full text-left" aria-label={`Play ${v.title || "film"}`}>
                  <div className="relative aspect-video overflow-hidden bg-foreground grid place-items-center">
                    <VideoThumb id={v.youtube_id} alt="" portrait={v.orientation === "portrait"} className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />
                    <span className="relative"><PlayMark /></span>
                  </div>
                  <p className="font-display text-xl font-bold mt-4 leading-tight">{v.title || "Untitled film"}</p>
                  {v.category && <p className="text-xs font-body text-muted-foreground tracking-widest mt-1 uppercase">{v.category}</p>}
                </button>
                )}
              </AnimatedSection>
            ))}
          </div>
        </section>
      )}

      {/* BOOKING: one form, no packages or prices; the studio follows up to arrange a consultation */}
      <section id="book" className="scroll-mt-24 py-20 md:py-28 px-6 md:px-16 lg:px-20 border-t border-border">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 lg:gap-20">
          <AnimatedSection>
            <h2 className="font-display text-4xl md:text-6xl font-bold leading-[0.95]">BOOK YOUR<br />WEDDING</h2>
            <p className="font-body text-muted-foreground leading-relaxed mt-6 max-w-md">
              Tell us about your day. Once we have your details, we'll reach out to arrange a consultation, where we get to
              know you both and plan the coverage that suits your wedding.
            </p>
            <ol className="mt-10 space-y-5 font-body text-sm max-w-md">
              {[
                ["Send your details", "The form takes a couple of minutes."],
                ["Consultation", "We call or meet to talk through your plans, timeline and coverage."],
                ["Confirm your date", "Your date is secured once your contract is signed and your retainer is paid."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="font-display text-2xl leading-none w-6 shrink-0">{i + 1}</span>
                  <span><strong className="block font-semibold">{t}</strong><span className="text-muted-foreground">{d}</span></span>
                </li>
              ))}
            </ol>
          </AnimatedSection>

          <AnimatedSection delay={0.1}>
            <form onSubmit={(e) => void submitForm(e)} className="grid sm:grid-cols-2 gap-x-4 gap-y-5" noValidate>
              <div><label htmlFor="w-name" className={label}>Your full name *</label><input id="w-name" required autoComplete="name" value={form.name} onChange={set("name")} className={field} /></div>
              <div><label htmlFor="w-partner" className={label}>Partner's name</label><input id="w-partner" value={form.partnerName} onChange={set("partnerName")} className={field} /></div>
              <div><label htmlFor="w-email" className={label}>Email *</label><input id="w-email" required type="email" autoComplete="email" value={form.email} onChange={set("email")} className={field} /></div>
              <div><label htmlFor="w-phone" className={label}>Phone number *</label><input id="w-phone" required type="tel" autoComplete="tel" value={form.whatsapp} onChange={set("whatsapp")} className={field} /></div>
              <div>
                <label htmlFor="w-date" className={label}>Wedding date *</label>
                <div className="relative">
                  <input
                    id="w-date"
                    ref={weddingDateInputRef}
                    required
                    type="date"
                    value={form.weddingDate}
                    onChange={set("weddingDate")}
                    className={`${field} pr-11 md:pr-4 text-foreground [color-scheme:light] [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-11 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 md:[&::-webkit-calendar-picker-indicator]:opacity-100`}
                  />
                  <button
                    type="button"
                    aria-label="Open wedding date picker"
                    onClick={() => { const el = weddingDateInputRef.current; if (!el) return; el.focus(); if (typeof el.showPicker === "function") el.showPicker(); }}
                    className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-muted-foreground hover:text-foreground md:hidden"
                  >
                    <Calendar size={16} />
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="w-days" className={label}>Celebration</label>
                <select id="w-days" value={form.days} onChange={set("days")} className={`${field} appearance-none`}>
                  <option>One day</option>
                  <option>Two days</option>
                  <option>Not sure yet</option>
                </select>
              </div>
              <div><label htmlFor="w-city" className={label}>City</label><input id="w-city" autoComplete="address-level2" value={form.city} onChange={set("city")} className={field} /></div>
              <div><label htmlFor="w-guests" className={label}>Number of guests</label><input id="w-guests" inputMode="numeric" value={form.guests} onChange={set("guests")} className={field} /></div>
              <div className="sm:col-span-2"><label htmlFor="w-venue" className={label}>Venue</label><input id="w-venue" value={form.venue} onChange={set("venue")} className={field} /></div>
              <div className="sm:col-span-2">
                <label htmlFor="w-notes" className={label}>Tell us about your day</label>
                <textarea id="w-notes" rows={4} value={form.notes} onChange={set("notes")} placeholder="Traditions, timeline, the moments that matter most to you…" className={`${field} resize-none`} />
              </div>
              <label className="sm:col-span-2 flex items-start gap-3 text-xs text-muted-foreground cursor-pointer">
                <input type="checkbox" className="mt-0.5" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} />
                <span>I'm happy for Tplum Photography to contact me about my wedding and arrange a consultation.</span>
              </label>
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 border-t border-border pt-6">
                <button
                  type="submit"
                  disabled={!formValid || submitting}
                  className="bg-foreground text-background px-6 py-3.5 text-xs tracking-widest hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {submitting ? "SENDING…" : "SEND MY DETAILS"} <ArrowUpRight size={14} strokeWidth={1.5} />
                </button>
                <p className="text-xs text-muted-foreground">Your details also open in WhatsApp, so you can send them to us there.</p>
              </div>
              {submitError && <p role="alert" className="sm:col-span-2 text-sm text-destructive">{submitError}</p>}
            </form>
          </AnimatedSection>
        </div>
      </section>

      {/* TERMS */}
      <section className="py-20 px-6 md:px-16 lg:px-20 border-t border-border bg-muted/20">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-12">
          <AnimatedSection>
            <h3 className="font-display text-3xl font-bold mb-6">TERMS & CONDITIONS</h3>
            <div className="space-y-3 font-body text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {business.booking_terms || "Your date is secured once your contract is signed and your retainer is paid."}
              {business.cancellation_policy ? `

${business.cancellation_policy}` : ""}
            </div>
          </AnimatedSection>
          <AnimatedSection delay={0.1}>
            <h3 className="font-display text-3xl font-bold mb-6">OUR PROCESS</h3>
            <ol className="space-y-2 font-body text-sm text-muted-foreground leading-relaxed">
              {SEED["the-tplum-signature"].process.steps.map((st) => <li key={st.title}>{st.title}</li>)}
            </ol>
          </AnimatedSection>
        </div>
      </section>

      

    </div>
  );
};

export default Weddings;
