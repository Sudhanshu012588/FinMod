import React from 'react';
import { Route } from 'react-router-dom';
import FinModHubPage from './pages/FinModHubPage';
import FinModWorkspacePage from './pages/FinModWorkspacePage';

export function getFinModRoutes() {
  return (
    <>
      <Route path="/finmod" element={<FinModHubPage />} />
      <Route path="/services/finmod" element={<FinModHubPage />} />
      <Route path="/finmod/workspace/:projectId" element={<FinModWorkspacePage />} />
    </>
  );
}