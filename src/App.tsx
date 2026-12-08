import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { Landing } from './pages/Landing';
import { Services } from './pages/Services';
import { Work } from './pages/Work';
import { CaseStudyPage } from './pages/CaseStudy';
import { Studio } from './pages/Studio';
import { Contact } from './pages/Contact';
import { NotFound } from './pages/NotFound';

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
      <Routes>
        {/* v7: one-page landing built on the client's reference template */}
        <Route index element={<Landing />} />
        <Route element={<Layout />}>
          {/* v6 home, kept for reference while the new landing is developed */}
          <Route path="v6" element={<Home />} />
          <Route path="services" element={<Services />} />
          <Route path="work" element={<Work />} />
          <Route path="work/:slug" element={<CaseStudyPage />} />
          <Route path="studio" element={<Studio />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
