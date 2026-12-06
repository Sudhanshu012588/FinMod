// Frontend/src/App.jsx
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import IntroSplash from './components/IntroSplash';
import Navbar from './components/Navbar';
import SlideDrawer from './components/SlideDrawer';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ServicePage from './pages/ServicePage';
import OurWorkPage from './pages/OurWorkPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <IntroSplash />
      <Navbar onOpenDrawer={() => setDrawerOpen(true)} />
      <SlideDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/our-work" element={<OurWorkPage />} />
        </Routes>
      </main>

      <Footer />
    </BrowserRouter>
  );
}