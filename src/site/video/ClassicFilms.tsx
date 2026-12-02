import { useMemo, useState } from "react";
import type { Video } from "@/cms/content";
import type { HomeContent, VideosContent } from "@/cms/types";
import { Button, Reveal, Rich } from "../ui";
import { BookBand, PageHero } from "../pages/Portfolio";
import { InlineFrame, PlayMark, VideoThumb } from "./Player";

/** Films marked for the home page (up to five), in the order set in the dashboard. */
export const homeFilms = (videos: Video[]) => videos.filter((v) => v.on_home).slice(0, 5);

/**
 * A film card that plays in place: pressing it swaps the picture for the film (no popup). Only one film plays at a
 * time on a page: pressing another one starts it and stops the one before (its player is removed).
 */
function FilmCard({ v, onPlay, playing = false, feature = false }: { v: Video; onPlay: () => void; playing?: boolean; feature?: boolean }) {
  const portrait = v.orientation === "portrait";
  const cls = `film-card${feature ? " feature" : ""}${portrait ? " is-portrait" : ""}${playing ? " is-playing" : ""}`;
  const caption = (
    <span className="caption">
      <span className="title">{v.title || "Untitled film"}</span>
      {v.category && <span className="cat">{v.category}</span>}
    </span>
  );
  if (playing) return <div className={cls}><span className="frame"><InlineFrame v={v} /></span>{caption}</div>;
  return (
    <button type="button" className={cls} onClick={onPlay} aria-label={`Play ${v.title || "film"}`}>
      <span className="frame">
        <VideoThumb id={v.youtube_id} alt="" portrait={portrait} />
        <span className="shade" aria-hidden="true" />
        <PlayMark size={feature ? "lg" : "md"} />
      </span>
      {caption}
    </button>
  );
}

/** Home page: "Video Portfolio" with up to five films (a large one and four beside it). Hidden until a film is added. */
export function ClassicFilmsSection({ c, videos }: { c: HomeContent["films"]; videos: Video[] }) {
  const films = homeFilms(videos);
  const [playing, setPlaying] = useState<string | null>(null);
  if (!films.length) return null;
  return (
    <section className="films">
      <div className="box">
        <div className="films-head">
          <Reveal as="h2" className="h-fulgate">{c.heading}</Reveal>
          {c.text && <Reveal><Rich html={c.text} className="body-lato" /></Reveal>}
        </div>
        <div className={`films-grid n${films.length}`}>
          {films.map((v, i) => <FilmCard key={v.id} v={v} feature={i === 0} playing={playing === v.id} onPlay={() => setPlaying(v.id)} />)}
        </div>
        {c.button?.label && <Reveal className="more"><Button href={c.button.href} label={c.button.label} /></Reveal>}
      </div>
    </section>
  );
}

/** Category filter shared by both designs' Video Portfolio pages. */
export function useCategories(videos: Video[]) {
  const cats = useMemo(() => [...new Set(videos.map((v) => v.category).filter(Boolean))], [videos]);
  const [cat, setCat] = useState("");
  const shown = useMemo(() => (cat ? videos.filter((v) => v.category === cat) : videos), [videos, cat]);
  return { cats, cat, setCat, shown };
}

/** /videos/ in the classic design. */
export function ClassicVideosPage({ c, videos }: { c: VideosContent; videos: Video[] }) {
  const { cats, cat, setCat, shown } = useCategories(videos);
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <>
      <PageHero heading={c.hero.heading} image={c.hero.image} className="hero-videos" />
      <section className="videos-main">
        <div className="box">
          <div className="sec-head">
            <Reveal as="h2">{c.intro.heading}</Reveal>
            <div className="divider" aria-hidden="true"><span /></div>
            <Reveal><Rich html={c.intro.body} className="lead" /></Reveal>
          </div>
          {videos.length === 0 ? (
            <Reveal className="videos-empty"><Rich html={c.emptyText} /></Reveal>
          ) : (
            <>
              {cats.length > 1 && (
                <div className="video-filter" role="group" aria-label="Show films">
                  <button type="button" aria-pressed={cat === ""} onClick={() => setCat("")}>All</button>
                  {cats.map((x) => <button key={x} type="button" aria-pressed={cat === x} onClick={() => setCat(x)}>{x}</button>)}
                </div>
              )}
              <div className="videos-grid">
                {shown.map((v) => <FilmCard key={v.id} v={v} playing={playing === v.id} onPlay={() => setPlaying(v.id)} />)}
              </div>
            </>
          )}
        </div>
      </section>
      <BookBand book={c.book} />
    </>
  );
}
