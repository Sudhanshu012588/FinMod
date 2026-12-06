export const SUITE_MODULES = [
  {
    id: 'finmod',
    slug: 'finmod',
    route: '/services/finmod',
    eyebrow: 'Flagship Solver',
    name: 'FinMod',
    tagline: '3D Finite Element Modeling. Calibrated to IS 800 & IS 808.',
    description:
      'Automated tetrahedral C3D4 meshing, Julia-powered sparse matrix assembly, and instant von Mises stress visualization calibrated to Indian Standard rolled steel sections.',
    theme: 'dark',
    architecture: 'Julia (Oxygen.jl · Ferrite.jl · Gmsh.jl) + React Three Fiber WebGL',
    metrics: [
      { label: 'Mesh Engine', value: 'C3D4 Tetrahedral' },
      { label: 'Design Code', value: 'IS 800 / IS 808' },
      { label: 'Solve Latency', value: '< 180 ms' },
    ],
    highlights: [
      'Direct section lookup for ISMB, ISMC, and ISHB rolled steel profiles',
      'Interactive nodal displacement amplification & von Mises stress probe',
      'Browser-native 3D viewport with zero desktop installation required',
      'Automated boundary condition assignment and limit-state checks',
    ],
  },
  {
    id: 'drcs',
    slug: 'drcs',
    route: '/services/drcs',
    eyebrow: 'Parametric CAD',
    name: 'DRCS',
    tagline: 'Architectural plot geometry at keyboard speed.',
    description:
      'Browser-native structural and floor-plan drafting with orthogonal locking, live bearing overlays, and Tab-key coordinate entry.',
    theme: 'light',
    architecture: 'React · TypeScript · HTML5 2D Precision Canvas · FastAPI',
    metrics: [
      { label: 'Precision', value: '0.001 m Snap' },
      { label: 'Input Mode', value: 'Tab-Lock CAD' },
      { label: 'Constraints', value: '0° / 90° Ortho' },
    ],
    highlights: [
      'Instant bay spacing and structural column grid generation',
      'Deterministic undo/redo state graph for rapid layout iterations',
      'Live distance and bearing angle overlays while drafting',
      'Direct coordinate export to FinMod structural boundary conditions',
    ],
  },
  {
    id: 'granulovision',
    slug: 'granulovision',
    route: '/services/granulovision',
    eyebrow: 'Photogranulometry',
    name: 'GranuloVision',
    tagline: 'Sieve curves from a single photograph.',
    description:
      'Instance segmentation and fiducial scale calibration for automated coarse aggregate gradation and IS 2386 particle shape profiling.',
    theme: 'light',
    architecture: 'YOLOv8 + SAM (ViT-H) · OpenCV ArUco · Volumetric Physics Engine',
    metrics: [
      { label: 'Calibration', value: '43mm ArUco' },
      { label: 'Standard', value: 'IS 2386 Part I' },
      { label: 'Outputs', value: 'D10 · D50 · D90' },
    ],
    highlights: [
      'Sub-millimeter D10, D50, and D90 gradation curve reconstruction',
      'Automated 2D flakiness and elongation proxy estimation',
      'Adaptive IQR statistical filtering against background noise',
      'Eliminates manual mechanical sieving bottlenecks on site',
    ],
  },
  {
    id: 'mixlab',
    slug: 'mixlab',
    route: '/services/mixlab',
    eyebrow: 'Concrete Proportioning',
    name: 'MixLab',
    tagline: 'Volumetric mix design without spreadsheet drift.',
    description:
      'Absolute-volume concrete proportioning with real-time water-cement ratio adjustments, specific gravity corrections, and batch yield verification.',
    theme: 'dark',
    architecture: 'Deterministic Volumetric Solver · IS 10262:2019 & IS 456',
    metrics: [
      { label: 'Method', value: 'IS 10262:2019' },
      { label: 'Tolerance', value: '±0.5 kg/m³' },
      { label: 'Verification', value: '1.000 m³ Yield' },
    ],
    highlights: [
      'Live aggregate moisture absorption and surface water compensation',
      'Target mean compressive strength and standard deviation tracking',
      'Admixture dosage optimization and entrapped air volume accounting',
      'One-click batch sheet export for Ready-Mix Concrete (RMC) plants',
    ],
  },
];