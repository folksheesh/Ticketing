import { useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { EVENT, formatEventDate } from '../../../constants/event';
import { Bowl, Cassette, DiscoBall, Microphone, Note, Sparkle } from '../../../components/illustrations';
import { useScrollStops } from '../../../lib/smoothScroll';

const COUNT = 4;
/** Share of each slide-to-slide stretch that is a hold: nothing moves, the slide just sits. */
const HOLD = 0.22;
/** The page comes to rest at the middle of every hold. */
const STOPS = Array.from({ length: COUNT }, (_, i) => i / (COUNT - 1));

interface SlideProps {
  index: number;
  tone: 'pink' | 'orange' | 'sun' | 'mint';
  label: string;
  giant: string;
  heading: string;
  body: ReactNode;
  aside: ReactNode;
  art: ReactNode;
  p: MotionValue<number>;
  reduce: boolean;
}

function Slide({ index, tone, label, giant, heading, body, aside, art, p, reduce }: SlideProps) {
  const step = 1 / (COUNT - 1);
  // Slide i opens like a spotlight between the hold of slide i-1 and its own hold.
  const from = (index - 1) * step + HOLD * step;
  const to = index * step - HOLD * step;
  const origin = index % 2 ? '72% 48%' : '28% 52%';
  const reveal = useTransform(p, index === 0 ? [0, 1] : [from, to], index === 0
    ? ['circle(150% at 50% 50%)', 'circle(150% at 50% 50%)']
    : [`circle(0% at ${origin})`, `circle(150% at ${origin})`]);
  // Parallax runs across the slide's whole visible life.
  const local = useTransform(p, [(index - 1) * step, (index + 1) * step], [0, 1]);
  const giantX = useTransform(local, [0, 1], ['8%', '-8%']);
  const artY = useTransform(local, [0, 1], [60, -60]);
  const artTurn = useTransform(local, [0, 1], [-10, 10]);
  const bitsY = useTransform(local, [0, 1], [120, -160]);

  return (
    <motion.article
      className={`slide slide--${tone}`}
      style={reduce || index === 0 ? undefined : { clipPath: reveal }}
      aria-labelledby={`slide-${index}-title`}
    >
      <p className="slide__chapter">
        <span>0{index + 1} / 0{COUNT}</span>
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
 * Four pinned slides. Each next one opens like a spotlight over the last as you scroll,
 * then holds still for a beat so it can be read.
 */
export function InfoSlides() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // A spring both smooths the reveal and keeps these values on the JS path:
  // the browser-accelerated scroll timeline mis-maps progress inside this pinned section.
  const p = useSpring(scrollYProgress, { stiffness: 170, damping: 30, mass: 0.3 });
  useScrollStops(ref, STOPS);

  return (
    <section
      ref={ref}
      id="info"
      className={reduce ? 'slides slides--static' : 'slides'}
      style={{ '--n': COUNT } as CSSProperties}
      aria-label="Info acara"
    >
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
          p={p}
          reduce={reduce}
        />
        <Slide
          index={1}
          tone="orange"
          label="Makan"
          giant="MAKAN"
          heading="Makan siang bareng."
          body="Nggak cuma nyanyi. Di tengah acara ada jeda makan siang, jadi suara boleh istirahat dan perut ikut senang. Habis itu, rebut mic lagi."
          aside={<>Perut kenyang,<br /><b>suara makin mantap.</b></>}
          art={<Bowl className="slide__bowl" />}
          p={p}
          reduce={reduce}
        />
        <Slide
          index={2}
          tone="sun"
          label="Kapan"
          giant={`${EVENT.startTime.slice(0, 2)}—${EVENT.endTime.slice(0, 2)}`}
          heading="Enam jam penuh."
          body={`Registrasi dibuka ${EVENT.startTime}, lagu terakhir ${EVENT.endTime} ${EVENT.timezone}. Datang awal biar lagumu masuk antrian paling depan.`}
          aside={<>{formatEventDate()}<br /><b>{EVENT.startTime} – {EVENT.endTime}</b> {EVENT.timezone}</>}
          art={<Cassette className="slide__tape" />}
          p={p}
          reduce={reduce}
        />
        <Slide
          index={3}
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
          p={p}
          reduce={reduce}
        />
      </div>
    </section>
  );
}
