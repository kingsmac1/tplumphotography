import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isPortrait, type Video } from "@/cms/content";
import { embedUrl, thumbHq, thumbMax, thumbPortrait } from "@/lib/youtube";
import "./video.css";

/**
 * Video portfolio, shared by both designs: a thumbnail that loads nothing from YouTube until it is pressed, and a
 * full-screen "cinema" player (dark blurred backdrop, rounded 16:9 frame, title and category below, previous/next,
 * an up-next strip, Esc / ← / → on the keyboard). Plays through YouTube's privacy-enhanced embed.
 */

/** hqdefault straight away; swapped for the sharp 1280×720 frame when YouTube has one (it answers a tiny grey
 *  120×90 placeholder, not an error, when it doesn't, so the width is checked). */
export function VideoThumb({ id, alt, eager = false, className = "", portrait = false }: { id: string; alt: string; eager?: boolean; className?: string; portrait?: boolean }) {
  const [src, setSrc] = useState(thumbHq(id));
  useEffect(() => {
    setSrc(thumbHq(id));
    const img = new Image();
    // portrait films: YouTube's upright Shorts thumbnail when there is one (otherwise the middle of hqdefault)
    img.onload = () => { if (img.naturalWidth > 200) setSrc(portrait ? thumbPortrait(id) : thumbMax(id)); };
    img.src = portrait ? thumbPortrait(id) : thumbMax(id);
  }, [id, portrait]);
  if (portrait) {
    // an upright picture on a blurred copy of itself, so a vertical film reads as vertical inside a 16:9 tile
    return (
      <span className={`vthumb vthumb--portrait ${className}`.trim()}>
        <img className="vthumb__bg" src={src} alt="" aria-hidden="true" loading={eager ? "eager" : "lazy"} decoding="async" />
        <span className="vthumb__fg"><img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" /></span>
      </span>
    );
  }
  return <img className={`vthumb ${className}`.trim()} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" width={1280} height={720} />;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* In-page player. YouTube's player runs with its own controls switched off (no title bar, logo button, "More videos"  */
/* or end-screen suggestions) and the site draws its own controls over it. YouTube's terms don't allow hiding the     */
/* player's branding altogether, so nothing is cropped: while paused or finished the site shows the film's picture.  */
/* ------------------------------------------------------------------------------------------------------------------ */
type YTPlayer = {
  playVideo(): void; pauseVideo(): void; seekTo(s: number, allow: boolean): void; mute(): void; unMute(): void; isMuted(): boolean;
  getCurrentTime(): number; getDuration(): number; getPlayerState(): number; destroy(): void;
};
type YTNamespace = { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer };
declare global { interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void } }

let ytApi: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytApi) {
    ytApi = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT!); };
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    });
  }
  return ytApi;
}

const clock = (t: number) => {
  if (!Number.isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60), sec = Math.floor(t % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
};

const Icon = {
  play: <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" /></svg>,
  pause: <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>,
  sound: <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>,
  muted: <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" /><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>,
  full: <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>,
};

/** A film playing in the page itself (no popup): 16:9, or upright 9:16 for portrait films. Starts as soon as it appears. */
export function InlineFrame({ v }: { v: Video }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<"loading" | "playing" | "paused" | "ended">("loading");
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(false);
  const [controls, setControls] = useState(true);

  useEffect(() => {
    let off = false;
    let tick: ReturnType<typeof setInterval> | undefined;
    const el = document.createElement("div");
    host.current?.appendChild(el);
    loadYouTubeApi().then((YT) => {
      if (off) return;
      player.current = new YT.Player(el, {
        host: "https://www.youtube-nocookie.com",
        videoId: v.youtube_id,
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, controls: 0, rel: 0, iv_load_policy: 3, playsinline: 1, disablekb: 1, fs: 0, modestbranding: 1, cc_load_policy: 0, origin: window.location.origin },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            e.target.playVideo();
            // phones may refuse to start a film with sound: start it muted instead (the sound button turns it on)
            setTimeout(() => {
              if (off || !player.current) return;
              if (player.current.getPlayerState() !== 1) { player.current.mute(); setMuted(true); player.current.playVideo(); }
            }, 1400);
            tick = setInterval(() => {
              const p = player.current;
              if (!p) return;
              setTime(p.getCurrentTime() || 0);
              setDur(p.getDuration() || 0);
            }, 250);
          },
          onStateChange: (e: { data: number }) => {
            if (e.data === 1) setState("playing");
            else if (e.data === 2) setState("paused");
            else if (e.data === 0) setState("ended");
          },
        },
      });
    });
    return () => { off = true; if (tick) clearInterval(tick); try { player.current?.destroy(); } catch { /* gone */ } player.current = null; };
  }, [v.youtube_id]);

  // controls fade away while the film plays and the pointer is still
  const wake = () => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 2600);
  };
  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current); }, []);

  const toggle = () => {
    const p = player.current;
    if (!p) return;
    if (state === "playing") p.pauseVideo();
    else { if (state === "ended") p.seekTo(0, true); p.playVideo(); }
    wake();
  };
  const toggleMute = () => {
    const p = player.current;
    if (!p) return;
    if (p.isMuted()) { p.unMute(); setMuted(false); } else { p.mute(); setMuted(true); }
    wake();
  };
  const seek = (t: number) => { player.current?.seekTo(t, true); setTime(t); wake(); };
  const fullscreen = () => {
    const el = wrap.current as (HTMLSpanElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el.requestFullscreen) void el.requestFullscreen();
    else el.webkitRequestFullscreen?.();
  };

  const stopped = state === "paused" || state === "ended";
  const show = controls || state !== "playing";
  return (
    <span ref={wrap} className={`vinline${isPortrait(v) ? " vinline--portrait" : ""}${show ? " is-ui" : ""}`} onPointerMove={wake}>
      <div ref={host} className="vinline__host" />
      {/* the site's own surface over the film: a click plays or pauses */}
      <button type="button" className="vinline__hit" onClick={toggle} aria-label={state === "playing" ? "Pause" : "Play"} />
      {(stopped || state === "loading") && (
        <span className={`vinline__cover${state === "loading" ? " is-loading" : ""}`} aria-hidden="true">
          <VideoThumb id={v.youtube_id} alt="" eager portrait={isPortrait(v)} />
          {stopped && <span className="vinline__big"><PlayMark size="lg" /></span>}
        </span>
      )}
      <span className="vinline__bar">
        <button type="button" onClick={toggle} aria-label={state === "playing" ? "Pause" : "Play"}>{state === "playing" ? Icon.pause : Icon.play}</button>
        <span className="vinline__time">{clock(time)}</span>
        <input type="range" min={0} max={dur || 1} step={0.1} value={Math.min(time, dur || 1)} onChange={(e) => seek(Number(e.target.value))}
          aria-label="Position in the film" style={{ ["--p" as string]: `${dur ? (time / dur) * 100 : 0}%` }} />
        <span className="vinline__time">{clock(dur)}</span>
        <button type="button" onClick={toggleMute} aria-label={muted ? "Turn the sound on" : "Mute"} className={muted ? "is-muted" : undefined}>{muted ? Icon.muted : Icon.sound}</button>
        <button type="button" onClick={fullscreen} aria-label="Full screen">{Icon.full}</button>
      </span>
    </span>
  );
}

/** The round play mark on a thumbnail. */
export function PlayMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`vplay vplay--${size}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="40%" height="40%"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" /></svg>
    </span>
  );
}

/** Which film is open (index into the list), or null. */
export function usePlayer(count: number) {
  const [index, setIndex] = useState<number | null>(null);
  const open = useCallback((i: number) => setIndex(i), []);
  const close = useCallback(() => setIndex(null), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null || !count ? i : (i + d + count) % count)), [count]);
  return { index, open, close, step, setIndex };
}

export function Player({ videos, index, onClose, onIndex }: { videos: Video[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const isOpen = index !== null && !!videos[index];
  const v = isOpen ? videos[index!] : null;

  // keyboard, scroll lock and focus (back to the thumbnail that opened it on close)
  useEffect(() => {
    if (!isOpen) return;
    opener.current = document.activeElement;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    html.classList.add("lenis-stopped");
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && videos.length > 1) onIndex(((index ?? 0) + 1) % videos.length);
      else if (e.key === "ArrowLeft" && videos.length > 1) onIndex(((index ?? 0) - 1 + videos.length) % videos.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
      html.classList.remove("lenis-stopped");
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [isOpen, index, onClose, onIndex, videos.length]);

  if (!isOpen || !v || typeof document === "undefined") return null;
  const many = videos.length > 1;
  return createPortal(
    <div className="vcinema" role="dialog" aria-modal="true" aria-label={`Film: ${v.title || "Tplum Photography"}`} data-lenis-prevent onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="vcinema__top">
        <span className="vcinema__count">{many ? `${index! + 1} / ${videos.length}` : "Tplum Photography"}</span>
        <button ref={closeBtn} type="button" className="vcinema__close" onClick={onClose} aria-label="Close the film">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div className="vcinema__stage">
        {many && (
          <button type="button" className="vcinema__nav vcinema__nav--prev" onClick={() => onIndex((index! - 1 + videos.length) % videos.length)} aria-label="Previous film">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
        <div className={`vcinema__frame${isPortrait(v) ? " vcinema__frame--portrait" : ""}`} key={v.youtube_id}>
          <iframe
            src={embedUrl(v.youtube_id)}
            title={v.title || "Tplum Photography film"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        {many && (
          <button type="button" className="vcinema__nav vcinema__nav--next" onClick={() => onIndex((index! + 1) % videos.length)} aria-label="Next film">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </div>

      <div className="vcinema__info">
        <div className="vcinema__meta">
          {v.category && <span className="vcinema__chip">{v.category}</span>}
          <h2 className="vcinema__title">{v.title || "Untitled film"}</h2>
          {v.description && <p className="vcinema__desc">{v.description}</p>}
        </div>
        {many && (
          <ul className="vcinema__strip" aria-label="Up next">
            {videos.map((x, i) => (
              <li key={x.id}>
                <button type="button" aria-current={i === index || undefined} onClick={() => onIndex(i)} aria-label={`Play ${x.title || `film ${i + 1}`}`}>
                  <img src={thumbHq(x.youtube_id)} alt="" loading="lazy" className={isPortrait(x) ? "is-portrait" : undefined} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}
