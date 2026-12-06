import React from 'react';
import BrandHero from '../components/BrandHero';
import FinModShowcase from '../components/FinModShowcase';
import ProductGrid from '../components/ProductGrid';
import SlidingWindow from '../components/SlidingWindow';

export default function HomePage() {
  return (
    <>
      <BrandHero />
      <FinModShowcase />
      <ProductGrid />
      <SlidingWindow />
    </>
  );
}