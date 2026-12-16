import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';

import IntroSplash from './components/IntroSplash';
import Navbar from './components/Navbar';
import SlideDrawer from './components/SlideDrawer';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ServicePage from './pages/ServicePage';
import OurWorkPage from './pages/OurWorkPage';
import {AuthPage} from "./pages/AuthPage.tsx"
import { getFinModRoutes } from './finmod_src/routes';

function LayoutShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const isWorkspace = pathname.includes('/workspace');

  return (
    <>
      <IntroSplash />
      {!isWorkspace && <Navbar onOpenDrawer={() => setDrawerOpen(true)} />}
      {!isWorkspace && <SlideDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />}

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/our-work" element={<OurWorkPage />} />
          {getFinModRoutes()}
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path='/auth' element={<AuthPage/>}/>
        </Routes>
      </main>

      {!isWorkspace && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LayoutShell />
    </BrowserRouter>
  );
}