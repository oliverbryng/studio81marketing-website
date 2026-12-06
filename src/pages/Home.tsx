import { useRef } from 'react';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { Hero } from '../components/sections/Hero';
import { WorkRail } from '../components/sections/WorkRail';
import { ContactCta, ServicesSection, Statement } from '../components/sections/HomeSections';
import { ProductStory } from '../components/sections/ProductStory';
import '../styles/home.css';

export function Home() {
  const root = useRef<HTMLDivElement>(null);
  usePageMeta(null);
  useReveals(root);
  return (
    <div ref={root} className="page page--home">
      <Hero />
      <Statement />
      <ServicesSection />
      <WorkRail />
      <ProductStory />
      <ContactCta />
    </div>
  );
}
