import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useSmoothScroll } from '../../lib/smoothScroll';
import { CursorFollower } from '../../components/CursorFollower';
import { Intro } from './components/Intro';
import { SiteHeader } from './components/SiteHeader';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { InfoSlides } from './components/InfoSlides';
import { Itinerary } from './components/Itinerary';
import { HowItWorks } from './components/HowItWorks';
import { Countdown } from './components/Countdown';
import { DressCode } from './components/DressCode';
import { PhotoboothCta } from './components/PhotoboothCta';
import { LocationSection } from './components/LocationSection';
import { Closing } from './components/Closing';
import { ScrollCue } from './components/ScrollCue';
import '../../styles/landing.css';

const INTRO_KEY = 'neo20-intro-seen';

export function LandingPage() {
  const reduce = useReducedMotion() ?? false;
  const [introDone, setIntroDone] = useState(() => reduce || sessionStorage.getItem(INTRO_KEY) === '1');

  useSmoothScroll(introDone && !reduce);

  // Hold the page still while the count-in plays.
  useEffect(() => {
    if (introDone) return;
    window.scrollTo(0, 0);
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, [introDone]);

  const finishIntro = () => {
    sessionStorage.setItem(INTRO_KEY, '1');
    setIntroDone(true);
  };

  return (
    <div className="landing">
      <a href="#info" className="skip-link">Lewati ke info acara</a>
      {!introDone && <Intro onDone={finishIntro} />}
      <CursorFollower />
      <SiteHeader />
      <main>
        <Hero ready={introDone} />
        <Marquee />
        <InfoSlides />
        <Itinerary />
        <HowItWorks />
        <Countdown />
        <DressCode />
        <PhotoboothCta />
        <LocationSection />
        <Closing />
      </main>
      <ScrollCue enabled={introDone} />
    </div>
  );
}
