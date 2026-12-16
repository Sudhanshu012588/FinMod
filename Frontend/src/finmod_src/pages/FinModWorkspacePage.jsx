import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  createDefaultFinModProject,
  buildBackendPayload,
  validateGeometryHoles,
  DEFAULT_MESH_ENDPOINT,
  DEFAULT_SOLVE_ENDPOINT,
} from '../data/finmodSchema';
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
  const [activeTool, setActiveTool] = useState('rectangle');
  const [draftPoints, setDraftPoints] = useState([]);
  const [statusMessage, setStatusMessage] = useState(
    'Blank workspace ready. Draw a closed outer region, add optional holes/supports/loads, then Generate Mesh or Run 2D Solver.'
  );

  const [viewMode, setViewMode] = useState('2d');
  const [orthoMode, setOrthoMode] = useState(false);
  const [snapMode, setSnapMode] = useState(true);

  const [isGeneratingMesh, setIsGeneratingMesh] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [generatedMesh, setGeneratedMesh] = useState(null);
  const [solveResult, setSolveResult] = useState(null);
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
      setSolveResult(null);
      setBackendError(null);
    }
  }, [projectId]);

  const commitProjectChange = (updater) => {
    setProject((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setUndoStack((u) => [...u.slice(-29), prev]);
      setRedoStack([]);
      setGeneratedMesh(null);
      setSolveResult(null);
      setBackendError(null);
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
    setGeneratedMesh(null);
    setSolveResult(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, project]);
    setProject(next);
    setDraftPoints([]);
    setGeneratedMesh(null);
    setSolveResult(null);
  };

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
    setSolveResult(null);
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

  const resolveMeshEndpoint = () => {
    if (
      !project.backendEndpoint ||
      project.backendEndpoint.endsWith('/api/finmod/mesh') ||
      project.backendEndpoint.endsWith('/api/analysis/run')
    ) {
      return DEFAULT_MESH_ENDPOINT;
    }
    return project.backendEndpoint;
  };

  const resolveSolveEndpoint = () => {
    return project.solveEndpoint || DEFAULT_SOLVE_ENDPOINT;
  };

  // 1. POST to http://localhost:8000/api/analysis/run/mesh
  const handleGenerateMesh = async () => {
    const validationErr = validateGeometryHoles(project);
    if (validationErr) {
      setBackendError(validationErr);
      setStatusMessage(validationErr);
      return;
    }

    const payload = buildBackendPayload(project);
    const endpoint = resolveMeshEndpoint();

    console.group('FinMod -> POST /api/analysis/run/mesh');
    console.log('Endpoint:', endpoint);
    console.log('Payload:', JSON.parse(JSON.stringify(payload)));
    console.groupEnd();

    setIsGeneratingMesh(true);
    setBackendError(null);
    handleSave();

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log('Mesh Response:', res.status, data);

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
        `Mesh generated (${m.node_count ?? m.nodes?.length ?? 0} nodes, ${
          m.element_count ?? m.elements?.length ?? 0
        } T3 elements${edgeLen != null ? `, edge = ${Number(edgeLen).toFixed(3)} m` : ''}).`
      );
    } catch (err) {
      console.error('Mesh request failed:', err);
      setBackendError(`Mesh error (${endpoint}): ${err.message}`);
      setStatusMessage(`Mesh error: ${err.message}`);
    } finally {
      setIsGeneratingMesh(false);
    }
  };

  // 2. POST to http://localhost:8000/api/analysis/run/solve
  const handleRunSolver = async () => {
    const validationErr = validateGeometryHoles(project);
    if (validationErr) {
      setBackendError(validationErr);
      setStatusMessage(validationErr);
      return;
    }

    const payload = buildBackendPayload(project);
    const endpoint = resolveSolveEndpoint();

    console.group('FinMod -> POST /api/analysis/run/solve');
    console.log('Endpoint:', endpoint);
    console.log('Payload:', JSON.parse(JSON.stringify(payload)));
    console.groupEnd();

    setIsSolving(true);
    setBackendError(null);
    handleSave();

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log('Solve Response:', res.status, data);

      if (!res.ok) {
        const detail =
          typeof data.detail === 'string'
            ? data.detail
            : Array.isArray(data.detail)
            ? data.detail.map((d) => `${d.loc?.join('.')}: ${d.msg}`).join(' | ')
            : `HTTP ${res.status}`;
        throw new Error(detail);
      }

      if (data.success === false) {
        throw new Error(data.message || data.analysis_status || '2D Solver reported failure.');
      }

      setSolveResult(data);
      if (Array.isArray(data.nodes) && Array.isArray(data.elements)) {
        setGeneratedMesh((prev) => ({
          ...(prev || {}),
          mesh: {
            ...(prev?.mesh || {}),
            nodes: data.nodes,
            elements: data.elements,
            node_count: data.nodes.length,
            element_count: data.elements.length,
            used_edge_length: data.used_edge_length,
          },
        }));
      }

      setStatusMessage(
        `2D Solve ${data.analysis_status || 'completed'} (${data.nodes?.length ?? 0} nodes, ${
          data.elements?.length ?? 0
        } elements, ${data.reactions?.length ?? 0} reactions).`
      );
      setActiveTab('post');
    } catch (err) {
      console.error('Solve request failed:', err);
      setBackendError(`Solver error (${endpoint}): ${err.message}`);
      setStatusMessage(`Solver error: ${err.message}`);
    } finally {
      setIsSolving(false);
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
        onRunSolver={handleRunSolver}
        isSolving={isSolving}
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
          solveResult={solveResult}
          backendError={backendError}
        />

        {showRightInspector && (
          <InspectorPanel
            project={project}
            setProject={commitProjectChange}
            activeTab={activeTab}
            generatedMesh={generatedMesh}
            solveResult={solveResult}
          />
        )}
      </div>
    </div>
  );
}