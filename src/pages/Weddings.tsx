import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { IconInstagram as Instagram } from "@/site/icons";
import type { SiteContent } from "@/cms/types";
import { SEED, type StoriesContent } from "@/cms/types";
import type { Video } from "@/cms/content";
import { storyHref } from "@/site/stories";
import { InlineFrame, PlayMark, VideoThumb } from "@/site/video/Player";

/** Simple fade-in wrapper (DMI's AnimatedSection). */
const AnimatedSection = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number; distance?: number }) => (
  <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.6, delay }}>{children}</motion.div>
);

/**
 * Wedding Portfolio (Portfolio → Wedding Portfolio, /wedding-stories/): the wedding page and the Wedding Stories page in
 * one. Every couple's album (each opens its story), then the wedding films (played in place, one at a time), then a
 * Contact us ending: bookings start on the contact page, so there is no form here.
 */
const Weddings = ({ site, stories = SEED["wedding-stories"], videos = [] }: { site?: SiteContent; stories?: StoriesContent; videos?: Video[] }) => {
  const instagramUrl = site?.contact.instagramUrl ?? SEED.site.contact.instagramUrl;
  const couples = useMemo(() => stories.albums.filter((a) => a.name && (a.cover?.src || a.photos[0]?.src)), [stories]);
  const films = useMemo(() => { const w = videos.filter((v) => /wedding/i.test(v.category)); return w.length ? w : videos; }, [videos]);
  const [playingFilm, setPlayingFilm] = useState<string | null>(null);
  const heroImage = SEED.portfolio.hero.image.src;
  const contact = site?.header?.bookButton?.href ? site.header.bookButton : { href: "/contact/", label: "CONTACT US" };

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
            WEDDING<br />PORTFOLIO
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
            <a href={contact.href} className="inline-flex items-center gap-2 bg-white text-black hover:bg-white/90 text-sm tracking-widest px-5 py-3 transition-colors">
              {contact.label.toUpperCase()} <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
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

      {/* ENDING: Contact us (bookings start on the contact page) */}
      <section className="py-20 md:py-28 px-6 md:px-16 lg:px-20 border-t border-border bg-foreground text-background">
        <AnimatedSection>
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end md:justify-between gap-8">
            <div>
              <h2 className="font-display text-4xl md:text-6xl font-bold leading-[0.95]">LET&rsquo;S TALK ABOUT<br />YOUR WEDDING</h2>
              <p className="font-body text-background/75 leading-relaxed mt-6 max-w-md">Tell us about your day and we&rsquo;ll arrange a consultation to plan the coverage that suits your wedding.</p>
            </div>
            <a href={contact.href} className="inline-flex items-center gap-2 self-start md:self-auto bg-background text-foreground hover:opacity-90 text-sm tracking-widest px-6 py-3.5 transition-opacity">
              {contact.label.toUpperCase()} <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
          </div>
        </AnimatedSection>
      </section>
    </div>
  );
};

export default Weddings;
