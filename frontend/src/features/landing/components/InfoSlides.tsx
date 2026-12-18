import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { EVENT, formatEventDate } from '../../../constants/event';
import { Cassette, DiscoBall, Microphone, Note, Sparkle } from '../../../components/illustrations';

interface SlideProps {
  index: number;
  tone: 'pink' | 'sun' | 'mint';
  label: string;
  giant: string;
  heading: string;
  body: ReactNode;
  aside: ReactNode;
  art: ReactNode;
  /** 0..1 progress of this slide's own stretch of scroll, for parallax. */
  local: MotionValue<number>;
  reveal?: MotionValue<string>;
  reduce: boolean;
}

function Slide({ index, tone, label, giant, heading, body, aside, art, local, reveal, reduce }: SlideProps) {
  const giantX = useTransform(local, [0, 1], ['8%', '-8%']);
  const artY = useTransform(local, [0, 1], [60, -60]);
  const artTurn = useTransform(local, [0, 1], [-10, 10]);
  const bitsY = useTransform(local, [0, 1], [120, -160]);

  return (
    <motion.article
      className={`slide slide--${tone}`}
      style={reduce || !reveal ? undefined : { clipPath: reveal }}
      aria-labelledby={`slide-${index}-title`}
    >
      <p className="slide__chapter">
        <span>0{index + 1} / 03</span>
        <span>{label}</span>
      </p>
      <motion.p className="slide__giant" aria-hidden="true" style={reduce ? undefined : { x: giantX }}>
        {giant}
      </motion.p>
      <motion.div className="slide__art" aria-hidden="true" style={reduce ? undefined : { y: artY, rotate: artTurn }}>
        {art}
      </motion.div>
      <motion.div className="slide__bits" aria-hidden="true" style={reduce ? undefined : { y: bitsY }}>
        <Note className="slide__bit slide__bit--1" />
        <Sparkle className="slide__bit slide__bit--2" />
        <Note double className="slide__bit slide__bit--3" />
      </motion.div>
      <div className="slide__notes">
        <h2 id={`slide-${index}-title`}>{heading}</h2>
        <p>{body}</p>
      </div>
      <div className="slide__aside">{aside}</div>
    </motion.article>
  );
}

/**
 * Three pinned slides. Each next one opens like a spotlight over the last as you scroll.
 */
export function InfoSlides() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // A spring both smooths the reveal and keeps these values on the JS path:
  // the browser-accelerated scroll timeline mis-maps progress inside this pinned section.
  const p = useSpring(scrollYProgress, { stiffness: 170, damping: 30, mass: 0.3 });

  const reveal2 = useTransform(p, [0.2, 0.46], ['circle(0% at 72% 48%)', 'circle(150% at 72% 48%)']);
  const reveal3 = useTransform(p, [0.6, 0.86], ['circle(0% at 28% 52%)', 'circle(150% at 28% 52%)']);
  const local1 = useTransform(p, [0, 0.4], [0, 1]);
  const local2 = useTransform(p, [0.2, 0.75], [0, 1]);
  const local3 = useTransform(p, [0.6, 1], [0, 1]);

  return (
    <section ref={ref} id="info" className={reduce ? 'slides slides--static' : 'slides'} aria-label="Info acara">
      <div className="slides__sticky">
        <Slide
          index={0}
          tone="pink"
          label="Apa"
          giant="NYANYI"
          heading="Karaoke bareng NEO20."
          body="Satu ruangan, mic yang direbutin, dan playlist yang nggak ada habisnya. Bukan konser, bukan lomba: cuma kita, lagu favorit, dan suara yang pas-pasan."
          aside={<>Bawa suara terbaikmu,<br /><b>sisanya urusan mic.</b></>}
          art={<Microphone className="slide__mic" />}
          local={local1}
          reduce={reduce}
        />
        <Slide
          index={1}
          tone="sun"
          label="Kapan"
          giant={`${EVENT.startTime.slice(0, 2)}—${EVENT.endTime.slice(0, 2)}`}
          heading="Enam jam penuh."
          body={`Pintu dibuka ${EVENT.startTime}, lagu terakhir ${EVENT.endTime} ${EVENT.timezone}. Datang awal biar lagumu masuk antrian paling depan.`}
          aside={<>{formatEventDate()}<br /><b>{EVENT.startTime} – {EVENT.endTime}</b> {EVENT.timezone}</>}
          art={<Cassette className="slide__tape" />}
          local={local2}
          reveal={reveal2}
          reduce={reduce}
        />
        <Slide
          index={2}
          tone="mint"
          label="Di mana"
          giant="SARINAH"
          heading={EVENT.venue.name + '.'}
          body={EVENT.venue.address}
          aside={
            <a className="pill pill--paper" href={EVENT.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
              Buka Maps <ArrowUpRight aria-hidden="true" size={18} />
            </a>
          }
          art={<div className="slide__disco"><span className="slide__beams" /><DiscoBall /></div>}
          local={local3}
          reveal={reveal3}
          reduce={reduce}
        />
      </div>
    </section>
  );
}
