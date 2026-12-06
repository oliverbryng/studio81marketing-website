import { useRef } from 'react';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { Hero } from '../components/sections/Hero';
import { Marquee } from '../components/sections/Marquee';
import { WorkRail } from '../components/sections/WorkRail';
import { Approach, ContactCta, ServicesSection, Statement } from '../components/sections/HomeSections';
import '../styles/home.css';

export function Home() {
  const root = useRef<HTMLDivElement>(null);
  usePageMeta(null);
  useReveals(root);
  return (
    <div ref={root} className="page page--home">
      <Hero />
      <Marquee />
      <Statement />
      <ServicesSection />
      <WorkRail />
      <Approach />
      <ContactCta />
    </div>
  );
}
