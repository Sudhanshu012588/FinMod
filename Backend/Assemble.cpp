#include <iostream>
#include <vector>
#include <array>
#include <string>
#include <cstring>
#include <algorithm>
#include <cmath>
#include <queue>
#include <stack>
#include <deque>
#include <set>
#include <map>
#include <unordered_set>
#include <unordered_map>
#include <list>
#include <numeric>
#include <functional>
#include <iomanip>
#include <limits>
#include <climits>
#include <cfloat>
#include <cassert>
#include <bitset>
#include <tuple>
#include <sstream>
#include "./Meshing/TwoDimensionObj.h"
#include "./Supports/Supports.h"
#include "./Loading/Loads.h"
using namespace std;

using ll = long long;
using ull = unsigned long long;
using ld = long double;
inline bool exportFEMModelSVG(
    const Geometry& geom,
    const std::vector<TriangleElement>& elements,
    const std::unordered_map<int, int>& nodeToIndex,
    const BoundaryConditions& bc,
    const std::vector<double>& globalForceVector,
    const std::string& filename = "fem_model.svg",
    bool showNodeIds = false,
    double minForceThreshold = 1e-6
) {
    if (elements.empty() || nodeToIndex.empty()) return false;

    std::filesystem::path outPath(filename);
    if (outPath.has_parent_path()) {
        std::error_code ec;
        std::filesystem::create_directories(outPath.parent_path(), ec);
    }

    std::ofstream file(outPath);
    if (!file) return false;

    // 1. Compute bounding box over active mesh nodes
    double minX = DBL_MAX, minY = DBL_MAX;
    double maxX = -DBL_MAX, maxY = -DBL_MAX;

    for (const auto& [nodeId, idx] : nodeToIndex) {
        const Node* n = geom.getNode(nodeId);
        if (!n) continue;
        minX = std::min(minX, n->x);
        minY = std::min(minY, n->y);
        maxX = std::max(maxX, n->x);
        maxY = std::max(maxY, n->y);
    }

    double width = std::max(maxX - minX, 1e-9);
    double height = std::max(maxY - minY, 1e-9);

    const double canvasWidth = 1100.0;
    const double canvasHeight = 800.0;
    const double padding = 95.0;      // Extra margin for external force arrows & support symbols
    const double headerHeight = 45.0;
    const double legendHeight = 75.0;
    double drawHeight = canvasHeight - headerHeight - legendHeight;

    double scale = std::min(
        (canvasWidth - 2.0 * padding) / width,
        (drawHeight - 2.0 * padding) / height
    );

    double offsetX = (canvasWidth - width * scale) / 2.0;
    double offsetY = (drawHeight - height * scale) / 2.0;

    auto transform = [&](double x, double y) -> std::pair<double, double> {
        double sx = offsetX + (x - minX) * scale;
        double sy = headerHeight + drawHeight - (offsetY + (y - minY) * scale);
        return {sx, sy};
    };

    // 2. Group constraints per node so we can draw Fixed/Pinned vs Roller X vs Roller Y
    struct NodeSupportState {
        bool hasUx = false;
        bool hasUy = false;
        double uxVal = 0.0;
        double uyVal = 0.0;
    };
    std::unordered_map<int, NodeSupportState> supportStates;
    for (const auto& c : bc.getConstraints()) {
        auto& st = supportStates[c.nodeId];
        if (c.dof == DOF::UX) { st.hasUx = true; st.uxVal = c.value; }
        if (c.dof == DOF::UY) { st.hasUy = true; st.uyVal = c.value; }
    }

    // 3. Find maximum nodal force magnitude for proportional arrow scaling
    double maxForceMag = 0.0;
    int loadedNodeCount = 0;
    for (const auto& [nodeId, idx] : nodeToIndex) {
        if (2 * idx + 1 >= static_cast<int>(globalForceVector.size())) continue;
        double fx = globalForceVector[2 * idx];
        double fy = globalForceVector[2 * idx + 1];
        double mag = std::hypot(fx, fy);
        if (mag > minForceThreshold) {
            maxForceMag = std::max(maxForceMag, mag);
            loadedNodeCount++;
        }
    }

    // Start SVG
    file << "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" << canvasWidth
         << "\" height=\"" << canvasHeight << "\" viewBox=\"0 0 "
         << canvasWidth << " " << canvasHeight << "\">\n";

    // Arrowhead marker definition
    file << "<defs>\n"
         << "  <marker id=\"forceArrow\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" "
         << "markerWidth=\"6\" markerHeight=\"6\" orient=\"auto-start-reverse\">\n"
         << "    <path d=\"M 0 1.5 L 10 5 L 0 8.5 z\" fill=\"#dc2626\"/>\n"
         << "  </marker>\n"
         << "  <marker id=\"dispArrow\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" "
         << "markerWidth=\"6\" markerHeight=\"6\" orient=\"auto-start-reverse\">\n"
         << "    <path d=\"M 0 1.5 L 10 5 L 0 8.5 z\" fill=\"#7c3aed\"/>\n"
         << "  </marker>\n"
         << "</defs>\n";

    file << "<rect width=\"100%\" height=\"100%\" fill=\"#f8fafc\"/>\n";

    // Title
    file << "<text x=\"" << canvasWidth / 2.0 << "\" y=\"30\" text-anchor=\"middle\" "
         << "font-family=\"sans-serif\" font-size=\"20\" font-weight=\"bold\" fill=\"#0f172a\">"
         << "2D FEM Assembly: Mesh (" << elements.size() << " Elements), Supports &amp; Loads</text>\n";

    // ---------------------------------------------------------
    // LAYER 1: MESH TRIANGLES
    // ---------------------------------------------------------
    for (const auto& el : elements) {
        const Node* n0 = geom.getNode(el.n0);
        const Node* n1 = geom.getNode(el.n1);
        const Node* n2 = geom.getNode(el.n2);
        if (!n0 || !n1 || !n2) continue;

        auto [x0, y0] = transform(n0->x, n0->y);
        auto [x1, y1] = transform(n1->x, n1->y);
        auto [x2, y2] = transform(n2->x, n2->y);

        file << "<polygon points=\"" << x0 << "," << y0 << " "
             << x1 << "," << y1 << " " << x2 << "," << y2
             << "\" fill=\"#dcfce7\" fill-opacity=\"0.75\" stroke=\"#0284c7\" "
             << "stroke-width=\"0.85\" stroke-linejoin=\"round\"/>\n";
    }

    // ---------------------------------------------------------
    // LAYER 2: GEOMETRY BOUNDARIES & HOLES
    // ---------------------------------------------------------
    for (const auto& loop : geom.getLoops()) {
        if (loop.nodeIds.size() < 3) continue;
        file << "<polygon points=\"";
        for (int id : loop.nodeIds) {
            const Node* node = geom.getNode(id);
            if (!node) continue;
            auto [x, y] = transform(node->x, node->y);
            file << x << "," << y << " ";
        }
        file << "\" fill=\"" << (loop.isHole ? "#f8fafc" : "none")
             << "\" stroke=\"" << (loop.isHole ? "#475569" : "#15803d")
             << "\" stroke-width=\"2.0\" stroke-linejoin=\"round\"/>\n";
    }

    // ---------------------------------------------------------
    // LAYER 3: MESH NODES
    // ---------------------------------------------------------
    for (const auto& [nodeId, idx] : nodeToIndex) {
        const Node* node = geom.getNode(nodeId);
        if (!node) continue;
        auto [x, y] = transform(node->x, node->y);
        file << "<circle cx=\"" << x << "\" cy=\"" << y << "\" r=\"2.0\" fill=\"#1e3a8a\"/>\n";
        if (showNodeIds) {
            file << "<text x=\"" << x + 4 << "\" y=\"" << y - 4
                 << "\" font-family=\"monospace\" font-size=\"9\" fill=\"#334155\">"
                 << nodeId << "</text>\n";
        }
    }

    // ---------------------------------------------------------
    // LAYER 4: BOUNDARY CONDITIONS (SUPPORTS)
    // ---------------------------------------------------------
    for (const auto& [nodeId, st] : supportStates) {
        if (!nodeToIndex.count(nodeId)) continue;
        const Node* node = geom.getNode(nodeId);
        if (!node) continue;
        auto [sx, sy] = transform(node->x, node->y);

        if (st.hasUx && st.hasUy && std::abs(st.uxVal) < 1e-10 && std::abs(st.uyVal) < 1e-10) {
            // FIXED / PINNED: Solid triangle pointing to node + ground bar
            file << "<polygon points=\"" << sx << "," << sy << " "
                 << (sx - 7) << "," << (sy + 12) << " "
                 << (sx + 7) << "," << (sy + 12)
                 << "\" fill=\"#059669\" fill-opacity=\"0.85\" stroke=\"#064e3b\" stroke-width=\"1.2\"/>\n";
            file << "<line x1=\"" << (sx - 9) << "\" y1=\"" << (sy + 12)
                 << "\" x2=\"" << (sx + 9) << "\" y2=\"" << (sy + 12)
                 << "\" stroke=\"#064e3b\" stroke-width=\"1.8\"/>\n";
        } else if (st.hasUy && !st.hasUx && std::abs(st.uyVal) < 1e-10) {
            // ROLLER_Y (Vertical restrained, horizontal free): Triangle + wheels + ground line
            file << "<polygon points=\"" << sx << "," << sy << " "
                 << (sx - 6) << "," << (sy + 10) << " "
                 << (sx + 6) << "," << (sy + 10)
                 << "\" fill=\"#d97706\" fill-opacity=\"0.85\" stroke=\"#78350f\" stroke-width=\"1.2\"/>\n";
            file << "<circle cx=\"" << (sx - 3.5) << "\" cy=\"" << (sy + 12.5) << "\" r=\"2.0\" fill=\"#78350f\"/>\n";
            file << "<circle cx=\"" << (sx + 3.5) << "\" cy=\"" << (sy + 12.5) << "\" r=\"2.0\" fill=\"#78350f\"/>\n";
            file << "<line x1=\"" << (sx - 9) << "\" y1=\"" << (sy + 15)
                 << "\" x2=\"" << (sx + 9) << "\" y2=\"" << (sy + 15)
                 << "\" stroke=\"#78350f\" stroke-width=\"1.5\"/>\n";
        } else if (st.hasUx && !st.hasUy && std::abs(st.uxVal) < 1e-10) {
            // ROLLER_X (Horizontal restrained, vertical free): Sideways triangle + wheels + vertical wall
            file << "<polygon points=\"" << sx << "," << sy << " "
                 << (sx - 10) << "," << (sy - 6) << " "
                 << (sx - 10) << "," << (sy + 6)
                 << "\" fill=\"#2563eb\" fill-opacity=\"0.85\" stroke=\"#1e3a8a\" stroke-width=\"1.2\"/>\n";
            file << "<circle cx=\"" << (sx - 12.5) << "\" cy=\"" << (sy - 3.5) << "\" r=\"2.0\" fill=\"#1e3a8a\"/>\n";
            file << "<circle cx=\"" << (sx - 12.5) << "\" cy=\"" << (sy + 3.5) << "\" r=\"2.0\" fill=\"#1e3a8a\"/>\n";
            file << "<line x1=\"" << (sx - 15) << "\" y1=\"" << (sy - 9)
                 << "\" x2=\"" << (sx - 15) << "\" y2=\"" << (sy + 9)
                 << "\" stroke=\"#1e3a8a\" stroke-width=\"1.5\"/>\n";
        } else {
            // Non-zero prescribed displacement
            file << "<circle cx=\"" << sx << "\" cy=\"" << sy
                 << "\" r=\"5\" fill=\"none\" stroke=\"#7c3aed\" stroke-width=\"2\"/>\n";
        }
    }

    // ---------------------------------------------------------
    // LAYER 5: NODAL, DISTRIBUTED & BODY FORCE VECTORS
    // ---------------------------------------------------------
    if (maxForceMag > minForceThreshold) {
        const double maxArrowPx = 58.0;
        const double minArrowPx = 14.0;

        for (const auto& [nodeId, idx] : nodeToIndex) {
            if (2 * idx + 1 >= static_cast<int>(globalForceVector.size())) continue;
            double fx = globalForceVector[2 * idx];
            double fy = globalForceVector[2 * idx + 1];
            double mag = std::hypot(fx, fy);

            if (mag <= minForceThreshold) continue;

            const Node* node = geom.getNode(nodeId);
            if (!node) continue;
            auto [tx, ty] = transform(node->x, node->y);

            // Unit force direction in SVG screen coordinates (note: +fy in physics is -y in SVG)
            double ux = fx / mag;
            double uy = -fy / mag;

            // Square-root scaling keeps both large point loads and small gravity/UDL vectors readable
            double ratio = std::sqrt(mag / maxForceMag);
            double arrowLen = minArrowPx + ratio * (maxArrowPx - minArrowPx);

            // Arrow points INTO the node (tip at node, tail offset backwards)
            double tailX = tx - ux * arrowLen;
            double tailY = ty - uy * arrowLen;
            double tipX  = tx - ux * 3.0;
            double tipY  = ty - uy * 3.0;

            bool isMajorLoad = (mag > 0.25 * maxForceMag);
            double strokeW = isMajorLoad ? 2.4 : 1.2;
            double opacity = isMajorLoad ? 0.95 : 0.72;

            file << "<line x1=\"" << tailX << "\" y1=\"" << tailY
                 << "\" x2=\"" << tipX << "\" y2=\"" << tipY
                 << "\" stroke=\"#dc2626\" stroke-width=\"" << strokeW
                 << "\" stroke-opacity=\"" << opacity
                 << "\" marker-end=\"url(#forceArrow)\"/>\n";

            // Label peak forces (> 50% of maxForceMag)
            if (mag >= 0.5 * maxForceMag) {
                std::ostringstream oss;
                oss << std::fixed << std::setprecision(1) << (mag / 1000.0) << " kN";
                file << "<text x=\"" << (tailX + 5) << "\" y=\"" << (tailY - 4)
                     << "\" font-family=\"sans-serif\" font-size=\"11\" font-weight=\"bold\" fill=\"#b91c1c\">"
                     << oss.str() << "</text>\n";
            }
        }
    }

    // ---------------------------------------------------------
    // LAYER 6: LEGEND
    // ---------------------------------------------------------
    double legY = canvasHeight - legendHeight + 10.0;
    file << "<rect x=\"30\" y=\"" << legY << "\" width=\"" << (canvasWidth - 60)
         << "\" height=\"52\" rx=\"8\" fill=\"white\" stroke=\"#cbd5e1\"/>\n";

    // Mesh item
    file << "<rect x=\"50\" y=\"" << (legY + 17) << "\" width=\"18\" height=\"18\" fill=\"#dcfce7\" stroke=\"#0284c7\"/>\n";
    file << "<text x=\"75\" y=\"" << (legY + 31) << "\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#1e293b\">Mesh Elements</text>\n";

    // Fixed support item
    file << "<polygon points=\"195," << (legY + 17) << " 188," << (legY + 31) << " 202," << (legY + 31)
         << "\" fill=\"#059669\" stroke=\"#064e3b\"/>\n";
    file << "<text x=\"210\" y=\"" << (legY + 31) << "\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#1e293b\">Fixed / Pinned</text>\n";

    // Roller Y item
    file << "<polygon points=\"330," << (legY + 17) << " 324," << (legY + 28) << " 336," << (legY + 28)
         << "\" fill=\"#d97706\" stroke=\"#78350f\"/>\n";
    file << "<circle cx=\"327\" cy=\"" << (legY + 31) << "\" r=\"1.8\" fill=\"#78350f\"/>\n";
    file << "<circle cx=\"333\" cy=\"" << (legY + 31) << "\" r=\"1.8\" fill=\"#78350f\"/>\n";
    file << "<text x=\"344\" y=\"" << (legY + 31) << "\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#1e293b\">Roller Y (UY=0)</text>\n";

    // Roller X item
    file << "<polygon points=\"475," << (legY + 25) << " 465," << (legY + 19) << " 465," << (legY + 31)
         << "\" fill=\"#2563eb\" stroke=\"#1e3a8a\"/>\n";
    file << "<text x=\"483\" y=\"" << (legY + 31) << "\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#1e293b\">Roller X (UX=0)</text>\n";

    // Force vector item
    file << "<line x1=\"605\" y1=\"" << (legY + 26) << "\" x2=\"635\" y2=\"" << (legY + 26)
         << "\" stroke=\"#dc2626\" stroke-width=\"2.2\" marker-end=\"url(#forceArrow)\"/>\n";
    file << "<text x=\"643\" y=\"" << (legY + 31) << "\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#1e293b\">"
         << "Applied &amp; Body Forces (" << loadedNodeCount << " loaded nodes)</text>\n";

    file << "</svg>\n";
    file.close();
    return true;
}
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    Geometry geo;

    // 4x4 outer square boundary
    vector<int> outerNodes;
    outerNodes.push_back(geo.addNode(0.0, 0.0));
    outerNodes.push_back(geo.addNode(4.0, 0.0));
    outerNodes.push_back(geo.addNode(4.0, 4.0));
    outerNodes.push_back(geo.addNode(0.0, 4.0));
    int outerLoop = geo.addBoundaryLoop(outerNodes, false, true);

    double meshQuality=0.3;
    meshQuality = clamp01(meshQuality);

    // Circular hole resolution also follows the quality value (16 to 80 segments)
    double holeRadius = 1.0;
    int holeSegments = 16 + static_cast<int>(std::round(meshQuality * 64.0));
    int circularHole = geo.addCircularHole(2.0, 2.0, holeRadius, holeSegments);

    if (outerLoop < 0 || circularHole < 0) {
        cerr << "Failed to construct geometry loops.\n";
        return 1;
    }

    int steel = geo.addMaterial(210e9, 0.3, 7850, 0.01);
    int region = geo.addRegion({outerLoop, circularHole}, steel);
    geo.addSurface({outerLoop, circularHole}, {region});

    PlanarMesher mesher(geo);

    PlanarMesher::MeshConfig config;
    config.meshQuality = meshQuality;
    config.enableEdgeFlipping = true;
    config.smoothingIterations = 3;

    if (!mesher.meshRegion(region, config)) {
        cerr << "Meshing failed.\n";
        return 1;
    }
    BoundaryConditions bc;
    const auto& elements = mesher.getElements();
    int fixedLeftNodes = bc.addLineSupport(
        geo,
        elements,
        0.0, 0.0,
        0.0, 4.0,
        SupportType::FIXED
    );
    int rollerBottomNodes = bc.addLineSupport(
        geo,
        elements,
        0.0, 0.0,
        4.0, 0.0,
        SupportType::ROLLER_Y
    );

    

    cout << "\nFixed left-edge nodes: "<< fixedLeftNodes << '\n';
    cout << "Bottom roller nodes: "<< rollerBottomNodes << '\n';
    bc.display();
    auto nodeToIndex = buildNodeIndexMap(elements);
    int totalNodes = static_cast<int>(nodeToIndex.size());
    int totalDOFs = 2 * totalNodes;


    LoadConditions loads;
    loads.addLineLoad(0, 4, 4, 4, 0.0, -1000.0);   // 1000 N/m downward on the top edge
    loads.addPointLoad(4.0, 0.0, 500.0, 0.0);      // 500 N in +x at the corner (4,0)
    vector<double> F = loads.assembleLoads(geo,elements,nodeToIndex,0,0); // geometry, elements, nodes, acceleration x , acceleration y

    exportFEMModelSVG(
        geo,
        elements,
        nodeToIndex,
        bc,
        F,
        "fem_assembly.svg",
        false // Set to true if you want node IDs printed next to every vertex
    );

    // cout << "\n========== GLOBAL FEM INFORMATION ==========\n";
    // cout << "Active mesh nodes: " << totalNodes << '\n';
    // cout << "Total DOFs: " << totalDOFs << '\n';
    // auto prescribedDOFs = bc.getPrescribedDofMap(nodeToIndex);
    // cout << "Constrained global DOFs: "<< prescribedDOFs.size() << '\n';
    // mesher.visualizeMesh("meshed_surface.svg", false);
    return 0;
}