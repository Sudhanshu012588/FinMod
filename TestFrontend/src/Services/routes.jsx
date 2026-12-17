import React from 'react';
import { Route } from 'react-router-dom';
import FinModHubPage from '../../../Frontend/src/finmod_src/pages/FinModHubPage';
import FinModWorkspacePage from '../../../Frontend/src/finmod_src/pages/FinModWorkspacePage';

export function getFinModRoutes() {
  return (
    <>
      <Route path="/finmod" element={<FinModHubPage />} />
      <Route path="/services/finmod" element={<FinModHubPage />} />
      <Route path="/finmod/workspace/:projectId" element={<FinModWorkspacePage />} />
    </>
  );
}