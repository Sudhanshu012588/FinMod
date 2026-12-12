import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createDefaultFinModProject, buildBackendPayload } from '../data/finmodSchema';
import FinModRibbon from '../components/FinModRibbon';
import ProjectTreePanel from '../components/ProjectTreePanel';
import CadViewport from '../components/CadViewport';
import InspectorPanel from '../components/InspectorPanel';

const STORAGE_KEY = 'cipherlabs_finmod_projects_v2';

export default function FinModWorkspacePage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [historyList, setHistoryList] = useState([]);
  const [project, setProject] = useState(() => createDefaultFinModProject('Model_01'));
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const [activeTab, setActiveTab] = useState('geometry');
  const [activeTool, setActiveTool] = useState('line');
  const [draftPoints, setDraftPoints] = useState([]);
  const [statusMessage, setStatusMessage] = useState(
    'Blank workspace ready. Draw a closed outer region, assign supports/loads, then click Generate Mesh.'
  );

  const [viewMode, setViewMode] = useState('2d');
  const [orthoMode, setOrthoMode] = useState(false);
  const [snapMode, setSnapMode] = useState(true);
  const [isGeneratingMesh, setIsGeneratingMesh] = useState(false);
  const [generatedMesh, setGeneratedMesh] = useState(null);
  const [backendError, setBackendError] = useState(null);

  const [showLeftTree, setShowLeftTree] = useState(() => window.innerWidth >= 900);
  const [showRightInspector, setShowRightInspector] = useState(true);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    setHistoryList(saved);
    const found = saved.find((p) => p.id === projectId);
    if (found) {
      setProject(found);
      setUndoStack([]);
      setRedoStack([]);
      setDraftPoints([]);
      setGeneratedMesh(null);
      setBackendError(null);
    }
  }, [projectId]);

  const commitProjectChange = (updater) => {
    setProject((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setUndoStack((u) => [...u.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, project]);
    setProject(previous);
    setDraftPoints([]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, project]);
    setProject(next);
    setDraftPoints([]);
  };

  // Global AutoCAD-style Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTypingInField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isTypingInField) {
          document.activeElement.blur();
        }
        if (draftPoints.length > 0) {
          setDraftPoints([]);
          setStatusMessage('*Cancel* — Active drawing segment cleared.');
        } else if (activeTool !== 'select') {
          setActiveTool('select');
          setStatusMessage('*Cancel* — Returned to Select mode.');
        }
        return;
      }

      if (isTypingInField) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'F8') {
        e.preventDefault();
        setOrthoMode((v) => !v);
      } else if (e.key === 'F9') {
        e.preventDefault();
        setSnapMode((v) => !v);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [draftPoints, activeTool, undoStack, redoStack, project]);

  const handleToolChange = (newTool) => {
    setDraftPoints([]);
    setActiveTool(newTool);
  };

  const handleClearCanvas = () => {
    commitProjectChange((prev) => ({
      ...prev,
      geometry: { nodes: [], shapes: [] },
      boundary_conditions: [],
      loads: {
        ...prev.loads,
        nodal_loads: [],
        point_loads: [],
        line_loads: [],
        pressure_loads: [],
      },
    }));
    setDraftPoints([]);
    setGeneratedMesh(null);
    setBackendError(null);
    setStatusMessage('Canvas cleared.');
  };

  const handleSave = () => {
    const updatedProj = { ...project, updatedAt: new Date().toISOString() };
    setProject(updatedProj);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const exists = saved.some((p) => p.id === updatedProj.id);
    const nextList = exists
      ? saved.map((p) => (p.id === updatedProj.id ? updatedProj : p))
      : [updatedProj, ...saved];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    setHistoryList(nextList);
  };

  // Pure Backend Analysis & Mesh Generation Request (Zero Frontend Calculation)
  const handleGenerateMesh = async () => {
    const payload = buildBackendPayload(project);

    console.group('FinMod -> Backend /api/analysis/run');
    console.log('1. Raw project.geometry:', JSON.parse(JSON.stringify(project.geometry)));
    console.log('2. Exact serialized payload:', JSON.parse(JSON.stringify(payload)));
    console.groupEnd();

    if (payload.geometry.boundary_loops.length === 0) {
      const msg =
        'Draw at least one closed outer region (Rectangle or closed Polyline) before running analysis.';
      setBackendError(msg);
      setStatusMessage(msg);
      return;
    }

    setIsGeneratingMesh(true);
    setBackendError(null);
    handleSave();

    const endpoint =
      !project.backendEndpoint || project.backendEndpoint.endsWith('/api/finmod/mesh')
        ? 'http://127.0.0.1:8000/api/analysis/run'
        : project.backendEndpoint;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log('3. Backend HTTP status & response:', res.status, data);

      if (!res.ok) {
        const detail =
          typeof data.detail === 'string'
            ? data.detail
            : Array.isArray(data.detail)
            ? data.detail.map((d) => `${d.loc?.join('.')}: ${d.msg}`).join(' | ')
            : `HTTP ${res.status}`;
        throw new Error(detail);
      }

      setGeneratedMesh(data);
      const m = data.mesh || data;
      const edgeLen = m.used_edge_length ?? m.target_mesh_size;
      setStatusMessage(
        `Analysis complete (${m.node_count ?? m.nodes?.length ?? 0} nodes, ${
          m.element_count ?? m.elements?.length ?? 0
        } T3 elements${edgeLen != null ? `, edge = ${Number(edgeLen).toFixed(3)} m` : ''}).`
      );
    } catch (err) {
      console.error('4. Backend request failed:', err);
      setBackendError(`Backend error (${endpoint}): ${err.message}`);
      setStatusMessage(`Backend error: ${err.message}`);
    } finally {
      setIsGeneratingMesh(false);
    }
  };

  return (
    <div
      style={{
        height: '100vh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: '#111215',
      }}
    >
      <FinModRibbon
        projectName={project.name}
        project={project}
        setProject={commitProjectChange}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeTool={activeTool}
        setActiveTool={handleToolChange}
        viewMode={viewMode}
        setViewMode={setViewMode}
        orthoMode={orthoMode}
        setOrthoMode={setOrthoMode}
        snapMode={snapMode}
        setSnapMode={setSnapMode}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearCanvas={handleClearCanvas}
        onSave={handleSave}
        onGenerateMesh={handleGenerateMesh}
        isGeneratingMesh={isGeneratingMesh}
        toggleLeftTree={() => setShowLeftTree((v) => !v)}
        toggleRightInspector={() => setShowRightInspector((v) => !v)}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {showLeftTree && (
          <ProjectTreePanel
            project={project}
            historyList={historyList}
            onSwitchProject={(id) => navigate(`/finmod/workspace/${id}`)}
          />
        )}

        <CadViewport
          project={project}
          commitProjectChange={commitProjectChange}
          activeTool={activeTool}
          draftPoints={draftPoints}
          setDraftPoints={setDraftPoints}
          commandLog={statusMessage}
          setCommandLog={setStatusMessage}
          viewMode={viewMode}
          orthoMode={orthoMode}
          snapMode={snapMode}
          generatedMesh={generatedMesh}
          backendError={backendError}
        />

        {showRightInspector && (
          <InspectorPanel
            project={project}
            setProject={commitProjectChange}
            activeTab={activeTab}
            generatedMesh={generatedMesh}
          />
        )}
      </div>
    </div>
  );
}