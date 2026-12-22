import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  checkBackendHealth,
  generateMesh,
  renameProject,
  solveModel,
} from './finmodApi';
import type {
  ActiveTool,
  Hole2D,
  MaterialProps,
  MeshResult,
  NodalLoad,
  Point2D,
  ProjectMeta,
  SelectedEntity,
  SolveAnalysisResponse,
  SupportBC,
  UnitSystem,
} from './finmodTypes';
import { TopRibbon } from './components/TopRibbon';
import { LeftExplorer } from './components/LeftExplorer';
import { RightInspector } from './components/RightInspector';
import { CadCanvas } from './components/CadCanvas';
import { StatusBar } from './components/StatusBar';

export function FinMod() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const passed = (location.state as { project?: ProjectMeta } | null)?.project;

  const [meshData, setMeshData] = useState<MeshResult | null>(null);
  const [solveData, setSolveData] = useState<SolveAnalysisResponse | null>(null);

  const [projectName, setProjectName] = useState(passed?.name || 'Untitled Model');
  const [units, setUnits] = useState<UnitSystem>(passed?.units || 'm');
  const gridSpacing = passed?.gridSpacing || 1;

  const [activeTool, setActiveTool] = useState<ActiveTool>('rectangle');
  const [gridSnap, setGridSnap] = useState(true);
  const [vertexSnap, setVertexSnap] = useState(true);
  const [ortho, setOrtho] = useState(false);
  const [cursor, setCursor] = useState<Point2D>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(40);
  const [backendOnline, setBackendOnline] = useState(false);
  const [busyAction, setBusyAction] = useState<'mesh' | 'solve' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [outerLoop, setOuterLoop] = useState<Point2D[]>([]);
  const [holes, setHoles] = useState<Hole2D[]>([]);
  const [supports, setSupports] = useState<SupportBC[]>([]);
  const [loads, setLoads] = useState<NodalLoad[]>([]);
  const [selected, setSelected] = useState<SelectedEntity>({ kind: 'material' });
  const [material, setMaterial] = useState<MaterialProps>({
    youngsModulus: 200,
    poissonsRatio: 0.3,
    thickness: 0.1,
    meshSize: 0.5,
  });

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleRename = async (nextName: string) => {
    setProjectName(nextName);
    if (!user?.id || !projectId || !nextName.trim()) return;
    try {
      await renameProject({
        userID: user.id,
        projectID: projectId,
        ProjectName: nextName.trim(),
      });
    } catch {
      // Keep UI responsive; backend rename retries on next edit
    }
  };

  const clearResults = () => {
    setSolveData(null);
  };

  const payload = () => ({
    projectId: projectId || 'default',
    units,
    outerLoop,
    holes,
    material,
    supports,
    loads,
  });

  const handleMesh = async () => {
    if (!projectId) {
      notify('Missing project ID.');
      return;
    }
    if (outerLoop.length < 3) {
      notify('Draw a closed outer boundary before meshing.');
      return;
    }
    setBusyAction('mesh');
    try {
      const res = await generateMesh(projectId, payload());
      setSolveData(null);
      if (res?.mesh) {
        setMeshData(res.mesh);
        notify(
          `Mesh generated: ${res.mesh.node_count} nodes, ${res.mesh.element_count} elements.`
        );
      } else {
        notify('Mesh generated successfully.');
      }
    } catch (err: any) {
      notify(err?.message || 'Mesh generation failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSolve = async () => {
    if (!projectId) {
      notify('Missing project ID.');
      return;
    }
    if (outerLoop.length < 3) {
      notify('Draw a closed outer boundary before solving.');
      return;
    }
    setBusyAction('solve');
    try {
      const res = (await solveModel(projectId, payload())) as SolveAnalysisResponse;
      if (res?.success && res?.summary) {
        setSolveData(res);
        notify(
          `Solved! Max disp: ${res.summary.max_displacement.toExponential(2)} | Max VM: ${res.summary.von_mises_range_elements.max.toExponential(2)}`
        );
      } else {
        notify('Solve completed successfully.');
      }
    } catch (err: any) {
      notify(err?.message || 'Solve failed.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F8F9FB]">
      <TopRibbon
        projectName={projectName}
        onProjectNameChange={handleRename}
        onBack={() => navigate('/projects')}
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        units={units}
        onToggleUnits={() => setUnits((u) => (u === 'm' ? 'mm' : 'm'))}
        canUndo={false}
        canRedo={false}
        onUndo={() => {}}
        onRedo={() => {}}
        onMesh={handleMesh}
        onSolve={handleSolve}
        busyAction={busyAction}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftExplorer
          outerLoop={outerLoop}
          holes={holes}
          supports={supports}
          loads={loads}
          selected={selected}
          onSelect={setSelected}
          onDeleteHole={(id) => {
            setHoles((prev) => prev.filter((h) => h.id !== id));
            setMeshData(null);
            clearResults();
          }}
          onDeleteSupport={(id) => {
            setSupports((prev) => prev.filter((s) => s.id !== id));
            clearResults();
          }}
          onDeleteLoad={(id) => {
            setLoads((prev) => prev.filter((l) => l.id !== id));
            clearResults();
          }}
        />

        <CadCanvas
          activeTool={activeTool}
          gridSpacing={gridSpacing}
          gridSnap={gridSnap}
          vertexSnap={vertexSnap}
          ortho={ortho}
          outerLoop={outerLoop}
          holes={holes}
          supports={supports}
          loads={loads}
          meshData={meshData}
          solveData={solveData}
          onCursorMove={setCursor}
          onZoomChange={setZoom}
          onSetOuterLoop={(pts) => {
            setOuterLoop(pts);
            setMeshData(null);
            clearResults();
            setSelected({ kind: 'outer' });
          }}
          onAddHole={(h) => {
            setHoles((prev) => [...prev, h]);
            setMeshData(null);
            clearResults();
            setSelected({ kind: 'hole', id: h.id });
          }}
          onAddSupport={(pos) => {
            const s: SupportBC = { id: `sup_${Date.now()}`, position: pos, dof: 'fixed' };
            setSupports((prev) => [...prev, s]);
            clearResults();
            setSelected({ kind: 'support', id: s.id });
          }}
          onAddLoad={(pos) => {
            const l: NodalLoad = { id: `load_${Date.now()}`, position: pos, fx: 0, fy: -10 };
            setLoads((prev) => [...prev, l]);
            clearResults();
            setSelected({ kind: 'load', id: l.id });
          }}
          onNotify={notify}
        />

        <RightInspector
          units={units}
          selected={selected}
          outerLoop={outerLoop}
          holes={holes}
          supports={supports}
          loads={loads}
          material={material}
          onUpdateMaterial={(m) => {
            setMaterial(m);
            clearResults();
          }}
          onUpdateSupport={(id, next) => {
            setSupports((prev) => prev.map((s) => (s.id === id ? { ...s, ...next } : s)));
            clearResults();
          }}
          onUpdateLoad={(id, next) => {
            setLoads((prev) => prev.map((l) => (l.id === id ? { ...l, ...next } : l)));
            clearResults();
          }}
        />
      </div>

      <StatusBar
        cursor={cursor}
        units={units}
        activeTool={activeTool}
        zoom={zoom}
        gridSnap={gridSnap}
        vertexSnap={vertexSnap}
        ortho={ortho}
        onToggleGridSnap={() => setGridSnap((v) => !v)}
        onToggleVertexSnap={() => setVertexSnap((v) => !v)}
        onToggleOrtho={() => setOrtho((v) => !v)}
        backendOnline={backendOnline}
      />

      {toast && (
        <div className="fixed bottom-10 right-4 z-50 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default FinMod;