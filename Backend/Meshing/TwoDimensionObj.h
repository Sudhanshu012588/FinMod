#pragma once

#include <iostream>
#include <vector>
#include <string>
#include <cstring>
#include <cerrno>
#include <cmath>
#include <algorithm>
#include <unordered_set>
#include <unordered_map>
#include <fstream>
#include <cfloat>
#include <limits>
#include <filesystem>

using namespace std;

constexpr double PI = 3.14159265358979323846;
inline double clamp01(double v) {
    return v < 0.0 ? 0.0 : (v > 1.0 ? 1.0 : v);
}
struct Node {
    int id;
    double x, y;
};

struct Edge {
    int id;
    int startNodeId;
    int endNodeId;
};

struct TriangleElement {
    int id;
    int n0, n1, n2; // Node IDs
    int regionId;
};

struct BoundaryLoop {
    int id;
    vector<int> nodeIds;
    bool isHole;
};

struct Region {
    int id;
    int materialId;
    vector<int> boundaryLoopIds;
};

struct Surface {
    int id;
    vector<int> boundaryLoopIds;
    vector<int> regionIds;
};

struct Material {
    int id;
    double E;
    double poissonRatio;
    double density;
    double thickness;
};

class Geometry {
private:
    vector<Node> nodes;
    vector<Edge> edges;
    vector<BoundaryLoop> loops;
    vector<Region> regions;
    vector<Surface> surfaces;
    vector<Material> materials;

    int nextNodeId = 0;
    int nextEdgeId = 0;
    int nextLoopId = 0;
    int nextRegionId = 0;
    int nextSurfaceId = 0;
    int nextMaterialId = 0;

    unordered_map<int, int> nodeIndex;
    unordered_map<int, int> edgeIndex;
    unordered_map<int, int> loopIndex;
    unordered_map<int, int> regionIndex;
    unordered_map<int, int> surfaceIndex;
    unordered_map<int, int> materialIndex;

public:
    const Material* getMaterial(int id) const {
        auto it = materialIndex.find(id);

        if (it == materialIndex.end())
            return nullptr;

        return &materials[it->second];
    }
    int addNode(double x, double y) {
        // Reuse existing node if coordinates match within tolerance (useful for connecting arches/slits)
        for (const auto& n : nodes) {
            if (std::abs(n.x - x) < 1e-9 && std::abs(n.y - y) < 1e-9) {
                return n.id;
            }
        }
        int id = nextNodeId++;
        nodes.push_back({id, x, y});
        nodeIndex[id] = static_cast<int>(nodes.size()) - 1;
        return id;
    }

    bool deleteNode(int id) {
        if (!nodeIndex.count(id)) return false;

        for (const auto& edge : edges) {
            if (edge.startNodeId == id || edge.endNodeId == id) return false;
        }
        for (const auto& loop : loops) {
            if (find(loop.nodeIds.begin(), loop.nodeIds.end(), id) != loop.nodeIds.end())
                return false;
        }

        int idx = nodeIndex[id];
        nodes.erase(nodes.begin() + idx);
        nodeIndex.erase(id);
        rebuildNodeIndex();
        return true;
    }

    bool updateNode(int id, double x, double y) {
        if (!nodeIndex.count(id)) return false;
        nodes[nodeIndex[id]].x = x;
        nodes[nodeIndex[id]].y = y;
        return true;
    }

    void rebuildNodeIndex() {
        nodeIndex.clear();
        for (int i = 0; i < (int)nodes.size(); i++)
            nodeIndex[nodes[i].id] = i;
    }

    const Node* getNode(int id) const {
        auto it = nodeIndex.find(id);
        if (it == nodeIndex.end()) return nullptr;
        return &nodes[it->second];
    }

    int addEdge(int u, int v) {
        if (!nodeIndex.count(u) || !nodeIndex.count(v) || u == v) return -1;
        int id = nextEdgeId++;
        edges.push_back({id, u, v});
        edgeIndex[id] = static_cast<int>(edges.size()) - 1;
        return id;
    }

    // Generates nodes along a circular arc from startAngleDeg to endAngleDeg
    vector<int> addCircularArcNodes(double cx, double cy, double radius,
                                    double startAngleDeg, double endAngleDeg,
                                    int segments) {
        vector<int> arcNodeIds;
        if (radius <= 0 || segments < 1) return arcNodeIds;

        double startRad = startAngleDeg * PI / 180.0;
        double endRad = endAngleDeg * PI / 180.0;

        for (int i = 0; i <= segments; ++i) {
            double t = static_cast<double>(i) / segments;
            double theta = startRad + t * (endRad - startRad);
            double x = cx + radius * std::cos(theta);
            double y = cy + radius * std::sin(theta);
            arcNodeIds.push_back(addNode(x, y));
        }
        return arcNodeIds;
    }

    // Creates a closed circular hole loop with `segments` subdivisions
    int addCircularHole(double cx, double cy, double radius, int segments = 24) {
        if (radius <= 0 || segments < 3) return -1;
        vector<int> holeNodes;
        for (int i = 0; i < segments; ++i) {
            // Clockwise angle progression for hole
            double theta = -2.0 * PI * static_cast<double>(i) / segments;
            double x = cx + radius * std::cos(theta);
            double y = cy + radius * std::sin(theta);
            holeNodes.push_back(addNode(x, y));
        }
        return addHole(holeNodes);
    }

    // allowDiscontinuities = true permits internal slits/cracks that retrace a path
    int addBoundaryLoop(const vector<int>& rawIds, bool isHole = false, bool allowDiscontinuities = true) {
        vector<int> ids;
        ids.reserve(rawIds.size());

        // Automatically remove consecutive duplicate node IDs (e.g., where an arch meets a straight edge)
        for (int id : rawIds) {
            if (!nodeIndex.count(id)) return -1;
            if (ids.empty() || ids.back() != id) {
                ids.push_back(id);
            }
        }

        // Remove closing duplicate if last node equals first node
        if (ids.size() > 1 && ids.front() == ids.back()) {
            ids.pop_back();
        }

        if (ids.size() < 3) return -1;

        if (!allowDiscontinuities) {
            unordered_set<int> seen;
            for (int id : ids) {
                if (!seen.insert(id).second) return -1;
            }
        }

        int id = nextLoopId++;
        loops.push_back({id, ids, isHole});
        loopIndex[id] = static_cast<int>(loops.size()) - 1;
        return id;
    }

    int addHole(const vector<int>& nodeIds) {
        return addBoundaryLoop(nodeIds, true, false);
    }

    int addMaterial(double E, double poissonRatio, double density, double thickness) {
        if (E <= 0 || poissonRatio <= -1 || poissonRatio >= 0.5 || density < 0 || thickness <= 0)
            return -1;
        int id = nextMaterialId++;
        materials.push_back({id, E, poissonRatio, density, thickness});
        materialIndex[id] = static_cast<int>(materials.size()) - 1;
        return id;
    }

    int addRegion(const vector<int>& loopIds, int materialId) {
        if (loopIds.empty() || !materialIndex.count(materialId)) return -1;
        unordered_set<int> seen;
        for (int id : loopIds) {
            if (!loopIndex.count(id)) return -1;
            if (!seen.insert(id).second) return -1;
        }
        int id = nextRegionId++;
        regions.push_back({id, materialId, loopIds});
        regionIndex[id] = static_cast<int>(regions.size()) - 1;
        return id;
    }

    int addSurface(const vector<int>& loopIds, const vector<int>& regionIds) {
        if (loopIds.empty() || regionIds.empty()) return -1;
        for (int id : loopIds) if (!loopIndex.count(id)) return -1;
        for (int id : regionIds) if (!regionIndex.count(id)) return -1;

        int id = nextSurfaceId++;
        surfaces.push_back({id, loopIds, regionIds});
        surfaceIndex[id] = static_cast<int>(surfaces.size()) - 1;
        return id;
    }

    const BoundaryLoop* getLoop(int id) const {
        auto it = loopIndex.find(id);
        return (it == loopIndex.end()) ? nullptr : &loops[it->second];
    }

    const Region* getRegion(int id) const {
        auto it = regionIndex.find(id);
        return (it == regionIndex.end()) ? nullptr : &regions[it->second];
    }

    const vector<Node>& getNodes() const { return nodes; }
    const vector<BoundaryLoop>& getLoops() const { return loops; }
    const vector<Region>& getRegions() const { return regions; }
    const vector<Surface>& getSurfaces() const { return surfaces; }

    void display() const {
        cout << "\n========== GEOMETRY SUMMARY ==========\n";
        cout << "Total Nodes: " << nodes.size() << "\n";
        cout << "Total Boundary Loops: " << loops.size() << "\n";
        for (const auto& loop : loops) {
            cout << "  Loop " << loop.id << (loop.isHole ? " [HOLE]" : " [OUTER]")
                 << " -> " << loop.nodeIds.size() << " nodes\n";
        }
    }
};

// ============================================================================
// COMMERCIAL-FREE 2D PLANAR MESHER (Ear Clipping + Hole Bridging + Bisection)
// ============================================================================
class PlanarMesher {
public:
    struct MeshConfig {
        double meshQuality = 0.5;        // 0.0 = coarsest, 1.0 = finest (any value in between)
        bool enableEdgeFlipping = true;  // Swaps diagonals to improve triangle angles
        int smoothingIterations = 3;     // Relaxes interior nodes for uniform element sizes
    };

private:
    Geometry& geom;
    vector<TriangleElement> meshElements;
    int nextElementId = 0;

    static uint64_t makeEdgeKey(int u, int v) {
        uint32_t a = static_cast<uint32_t>(min(u, v));
        uint32_t b = static_cast<uint32_t>(max(u, v));
        return (static_cast<uint64_t>(a) << 32) | b;
    }

    double cross(int idA, int idB, int idC) const {
        const Node* a = geom.getNode(idA);
        const Node* b = geom.getNode(idB);
        const Node* c = geom.getNode(idC);
        return (b->x - a->x) * (c->y - a->y) - (b->y - a->y) * (c->x - a->x);
    }

    double distSq(int idA, int idB) const {
        const Node* a = geom.getNode(idA);
        const Node* b = geom.getNode(idB);
        return (a->x - b->x) * (a->x - b->x) + (a->y - b->y) * (a->y - b->y);
    }

    double signedArea(const vector<int>& ring) const {
        double area = 0.0;
        for (size_t i = 0; i < ring.size(); ++i) {
            const Node* p1 = geom.getNode(ring[i]);
            const Node* p2 = geom.getNode(ring[(i + 1) % ring.size()]);
            area += (p1->x * p2->y - p2->x * p1->y);
        }
        return area * 0.5;
    }

    // Dynamically subdivides boundary/hole segments so wall resolution matches targetEdgeLength
    vector<int> resampleRing(const vector<int>& ring, double maxEdgeLen) {
        vector<int> refined;
        if (ring.empty() || maxEdgeLen <= 1e-9) return ring;

        for (size_t i = 0; i < ring.size(); ++i) {
            int idA = ring[i];
            int idB = ring[(i + 1) % ring.size()];
            refined.push_back(idA);

            const Node* a = geom.getNode(idA);
            const Node* b = geom.getNode(idB);
            double len = std::sqrt(distSq(idA, idB));

            if (len > maxEdgeLen) {
                int splits = static_cast<int>(std::ceil(len / maxEdgeLen));
                for (int s = 1; s < splits; ++s) {
                    double t = static_cast<double>(s) / splits;
                    int midId = geom.addNode(a->x + t * (b->x - a->x),
                                             a->y + t * (b->y - a->y));
                    refined.push_back(midId);
                }
            }
        }
        return refined;
    }

    bool pointInTriangle(int idP, int idA, int idB, int idC) const {
        double c1 = cross(idA, idB, idP);
        double c2 = cross(idB, idC, idP);
        double c3 = cross(idC, idA, idP);
        bool has_neg = (c1 < -1e-9) || (c2 < -1e-9) || (c3 < -1e-9);
        bool has_pos = (c1 > 1e-9) || (c2 > 1e-9) || (c3 > 1e-9);
        return !(has_neg && has_pos);
    }

    bool raySegmentIntersect(const Node* rayOrigin, int idA, int idB, double& outX) const {
        const Node* a = geom.getNode(idA);
        const Node* b = geom.getNode(idB);
        if ((a->y > rayOrigin->y) == (b->y > rayOrigin->y)) return false;
        double t = (rayOrigin->y - a->y) / (b->y - a->y);
        double intersectX = a->x + t * (b->x - a->x);
        if (intersectX >= rayOrigin->x - 1e-9) {
            outX = intersectX;
            return true;
        }
        return false;
    }

    vector<int> mergeHole(vector<int> outerRing, const vector<int>& holeRing) {
        size_t maxHolePos = 0;
        for (size_t i = 1; i < holeRing.size(); ++i) {
            if (geom.getNode(holeRing[i])->x > geom.getNode(holeRing[maxHolePos])->x) {
                maxHolePos = i;
            }
        }
        int mId = holeRing[maxHolePos];
        const Node* M = geom.getNode(mId);

        double minX = numeric_limits<double>::max();
        size_t bestEdgePos = 0;
        bool foundEdge = false;

        for (size_t i = 0; i < outerRing.size(); ++i) {
            int idA = outerRing[i];
            int idB = outerRing[(i + 1) % outerRing.size()];
            double hitX;
            if (raySegmentIntersect(M, idA, idB, hitX)) {
                if (hitX < minX) {
                    minX = hitX;
                    bestEdgePos = i;
                    foundEdge = true;
                }
            }
        }
        if (!foundEdge) return outerRing;

        int idA = outerRing[bestEdgePos];
        int idB = outerRing[(bestEdgePos + 1) % outerRing.size()];
        size_t targetOuterPos = (geom.getNode(idA)->x > geom.getNode(idB)->x)
                                ? bestEdgePos
                                : (bestEdgePos + 1) % outerRing.size();

        int pId = outerRing[targetOuterPos];
        const Node* P = geom.getNode(pId);

        double bestAngle = numeric_limits<double>::max();
        for (size_t i = 0; i < outerRing.size(); ++i) {
            int candId = outerRing[i];
            if (candId == pId) continue;
            const Node* cand = geom.getNode(candId);
            if (cand->x >= M->x && cand->x <= max(minX, P->x)) {
                double c1 = (minX - M->x) * (cand->y - M->y);
                double c2 = (P->x - minX) * (cand->y - M->y) - (P->y - M->y) * (cand->x - minX);
                double c3 = (M->x - P->x) * (cand->y - P->y) - (M->y - P->y) * (cand->x - P->x);
                bool has_neg = (c1 < -1e-9) || (c2 < -1e-9) || (c3 < -1e-9);
                bool has_pos = (c1 > 1e-9) || (c2 > 1e-9) || (c3 > 1e-9);
                if (!(has_neg && has_pos)) {
                    double angle = std::abs(std::atan2(cand->y - M->y, cand->x - M->x));
                    if (angle < bestAngle) {
                        bestAngle = angle;
                        targetOuterPos = i;
                    }
                }
            }
        }

        vector<int> merged;
        for (size_t i = 0; i <= targetOuterPos; ++i) merged.push_back(outerRing[i]);
        for (size_t i = 0; i < holeRing.size(); ++i)
            merged.push_back(holeRing[(maxHolePos + i) % holeRing.size()]);
        merged.push_back(holeRing[maxHolePos]);
        for (size_t i = targetOuterPos; i < outerRing.size(); ++i) merged.push_back(outerRing[i]);

        return merged;
    }

    void earClip(vector<int> poly, int regionId) {
        int guard = 0;
        int maxGuard = static_cast<int>(poly.size() * poly.size()) + 500;

        while (poly.size() > 3 && guard++ < maxGuard) {
            bool earFound = false;
            size_t n = poly.size();

            for (size_t i = 0; i < n; ++i) {
                int prev = poly[(i + n - 1) % n];
                int curr = poly[i];
                int next = poly[(i + 1) % n];

                if (cross(prev, curr, next) <= 1e-9) continue;

                bool containsPoint = false;
                for (size_t j = 0; j < n; ++j) {
                    int testId = poly[j];
                    if (testId == prev || testId == curr || testId == next) continue;
                    if (pointInTriangle(testId, prev, curr, next)) {
                        containsPoint = true;
                        break;
                    }
                }

                if (!containsPoint) {
                    meshElements.push_back({nextElementId++, prev, curr, next, regionId});
                    poly.erase(poly.begin() + i);
                    earFound = true;
                    break;
                }
            }

            if (!earFound) {
                bool removedCollinear = false;
                for (size_t i = 0; i < n; ++i) {
                    int prev = poly[(i + n - 1) % n];
                    int curr = poly[i];
                    int next = poly[(i + 1) % n];
                    if (std::abs(cross(prev, curr, next)) <= 1e-9) {
                        poly.erase(poly.begin() + i);
                        removedCollinear = true;
                        break;
                    }
                }
                if (!removedCollinear) {
                    meshElements.push_back({nextElementId++, poly[0], poly[1], poly[2], regionId});
                    poly.erase(poly.begin() + 1);
                }
            }
        }

        if (poly.size() == 3 && std::abs(cross(poly[0], poly[1], poly[2])) > 1e-9) {
            meshElements.push_back({nextElementId++, poly[0], poly[1], poly[2], regionId});
        }
    }

    // Dynamic refinement driven directly by targetEdgeLength
    void refineInterior(double targetEdgeLength, double domainArea,
                        unordered_set<uint64_t>& lockedBoundaryEdges,
                        unordered_set<int>& boundaryNodes) {
        double targetArea = (std::sqrt(3.0) / 4.0) * targetEdgeLength * targetEdgeLength;
        double maxEdgeSq = targetEdgeLength * targetEdgeLength;

        size_t dynamicMaxElements = static_cast<size_t>((domainArea / max(targetArea, 1e-7)) * 4.0) + 500;
        dynamicMaxElements = min(dynamicMaxElements, static_cast<size_t>(100000));

        while (meshElements.size() < dynamicMaxElements) {
            int targetIdx = -1;
            double worstScore = 1.0;

            for (size_t i = 0; i < meshElements.size(); ++i) {
                const auto& el = meshElements[i];
                double area = 0.5 * std::abs(cross(el.n0, el.n1, el.n2));
                double maxLenSq = max({distSq(el.n0, el.n1), distSq(el.n1, el.n2), distSq(el.n2, el.n0)});

                double score = max(area / targetArea, maxLenSq / maxEdgeSq);
                if (score > worstScore) {
                    worstScore = score;
                    targetIdx = static_cast<int>(i);
                }
            }

            if (targetIdx == -1) break;

            TriangleElement t = meshElements[targetIdx];
            double d01 = distSq(t.n0, t.n1);
            double d12 = distSq(t.n1, t.n2);
            double d20 = distSq(t.n2, t.n0);

            int a, b, c;
            if (d01 >= d12 && d01 >= d20) { a = t.n0; b = t.n1; c = t.n2; }
            else if (d12 >= d01 && d12 >= d20) { a = t.n1; b = t.n2; c = t.n0; }
            else { a = t.n2; b = t.n0; c = t.n1; }

            const Node* na = geom.getNode(a);
            const Node* nb = geom.getNode(b);
            int mId = geom.addNode(0.5 * (na->x + nb->x), 0.5 * (na->y + nb->y));

            // If a boundary edge was split, propagate boundary lock to mId and both sub-edges
            uint64_t splitKey = makeEdgeKey(a, b);
            if (lockedBoundaryEdges.count(splitKey)) {
                lockedBoundaryEdges.erase(splitKey);
                lockedBoundaryEdges.insert(makeEdgeKey(a, mId));
                lockedBoundaryEdges.insert(makeEdgeKey(mId, b));
                boundaryNodes.insert(mId);
            }

            meshElements[targetIdx] = {t.id, a, mId, c, t.regionId};
            meshElements.push_back({nextElementId++, mId, b, c, t.regionId});

            // Split adjacent triangle sharing edge (a, b) to keep mesh 100% conforming
            for (size_t i = 0; i < meshElements.size() - 1; ++i) {
                if (static_cast<int>(i) == targetIdx) continue;
                TriangleElement adj = meshElements[i];
                if ((adj.n0 == a && adj.n1 == b) || (adj.n0 == b && adj.n1 == a)) {
                    meshElements[i] = {adj.id, adj.n0, mId, adj.n2, adj.regionId};
                    meshElements.push_back({nextElementId++, mId, adj.n1, adj.n2, adj.regionId});
                    break;
                } else if ((adj.n1 == a && adj.n2 == b) || (adj.n1 == b && adj.n2 == a)) {
                    meshElements[i] = {adj.id, adj.n1, mId, adj.n0, adj.regionId};
                    meshElements.push_back({nextElementId++, mId, adj.n2, adj.n0, adj.regionId});
                    break;
                } else if ((adj.n2 == a && adj.n0 == b) || (adj.n2 == b && adj.n0 == a)) {
                    meshElements[i] = {adj.id, adj.n2, mId, adj.n1, adj.regionId};
                    meshElements.push_back({nextElementId++, mId, adj.n0, adj.n1, adj.regionId});
                    break;
                }
            }
        }
    }

    void flipEdges(const unordered_set<uint64_t>& lockedBoundaryEdges) {
        auto inCircumcircle = [&](int idA, int idB, int idC, int idD) -> bool {
            const Node* a = geom.getNode(idA);
            const Node* b = geom.getNode(idB);
            const Node* c = geom.getNode(idC);
            const Node* d = geom.getNode(idD);

            double ax = a->x - d->x, ay = a->y - d->y;
            double bx = b->x - d->x, by = b->y - d->y;
            double cx = c->x - d->x, cy = c->y - d->y;

            double det = (ax * ax + ay * ay) * (bx * cy - cx * by)
                       - (bx * bx + by * by) * (ax * cy - cx * ay)
                       + (cx * cx + cy * cy) * (ax * by - bx * ay);
            return det > 1e-9;
        };

        bool flipped = true;
        int pass = 0;
        while (flipped && pass++ < 15) {
            flipped = false;
            for (size_t i = 0; i < meshElements.size(); ++i) {
                for (size_t j = i + 1; j < meshElements.size(); ++j) {
                    int t1[3] = {meshElements[i].n0, meshElements[i].n1, meshElements[i].n2};
                    int t2[3] = {meshElements[j].n0, meshElements[j].n1, meshElements[j].n2};

                    int shared[2], opp1 = -1, opp2 = -1, sharedCount = 0;
                    for (int u = 0; u < 3; ++u) {
                        bool isShared = false;
                        for (int v = 0; v < 3; ++v) {
                            if (t1[u] == t2[v]) {
                                if (sharedCount < 2) shared[sharedCount] = t1[u];
                                sharedCount++;
                                isShared = true;
                            }
                        }
                        if (!isShared) opp1 = t1[u];
                    }
                    if (sharedCount != 2) continue;
                    if (lockedBoundaryEdges.count(makeEdgeKey(shared[0], shared[1]))) continue;

                    for (int v = 0; v < 3; ++v) {
                        if (t2[v] != shared[0] && t2[v] != shared[1]) opp2 = t2[v];
                    }

                    if (cross(opp1, shared[0], opp2) * cross(opp1, opp2, shared[1]) <= 1e-9) continue;

                    int a = shared[0], b = shared[1], c = opp1;
                    if (cross(a, b, c) < 0) swap(a, b);

                    if (inCircumcircle(a, b, c, opp2)) {
                        meshElements[i].n0 = opp1; meshElements[i].n1 = a; meshElements[i].n2 = opp2;
                        if (cross(meshElements[i].n0, meshElements[i].n1, meshElements[i].n2) < 0)
                            swap(meshElements[i].n1, meshElements[i].n2);

                        meshElements[j].n0 = opp2; meshElements[j].n1 = b; meshElements[j].n2 = opp1;
                        if (cross(meshElements[j].n0, meshElements[j].n1, meshElements[j].n2) < 0)
                            swap(meshElements[j].n1, meshElements[j].n2);

                        flipped = true;
                        break;
                    }
                }
                if (flipped) break;
            }
        }
    }

    void smoothInteriorNodes(const unordered_set<int>& boundaryNodeIds, int passes) {
        for (int p = 0; p < passes; ++p) {
            unordered_map<int, vector<int>> adj;
            for (const auto& el : meshElements) {
                adj[el.n0].push_back(el.n1); adj[el.n0].push_back(el.n2);
                adj[el.n1].push_back(el.n0); adj[el.n1].push_back(el.n2);
                adj[el.n2].push_back(el.n0); adj[el.n2].push_back(el.n1);
            }

            for (auto& [nodeId, neighbors] : adj) {
                if (boundaryNodeIds.count(nodeId)) continue;

                sort(neighbors.begin(), neighbors.end());
                neighbors.erase(unique(neighbors.begin(), neighbors.end()), neighbors.end());
                if (neighbors.empty()) continue;

                double sumX = 0.0, sumY = 0.0;
                for (int nbId : neighbors) {
                    const Node* nb = geom.getNode(nbId);
                    sumX += nb->x;
                    sumY += nb->y;
                }
                double newX = sumX / neighbors.size();
                double newY = sumY / neighbors.size();

                const Node* curr = geom.getNode(nodeId);
                double oldX = curr->x, oldY = curr->y;
                geom.updateNode(nodeId, newX, newY);

                bool valid = true;
                for (const auto& el : meshElements) {
                    if (el.n0 == nodeId || el.n1 == nodeId || el.n2 == nodeId) {
                        if (cross(el.n0, el.n1, el.n2) <= 1e-9) {
                            valid = false;
                            break;
                        }
                    }
                }
                if (!valid) geom.updateNode(nodeId, oldX, oldY);
            }
        }
    }

public:
    PlanarMesher(Geometry& geometry) : geom(geometry) {}

    void clear() {
        meshElements.clear();
        nextElementId = 0;
    }

        // Maps quality in [0,1] to an edge length, scaled by the domain's characteristic size.
    // quality 0 -> charLength / 2 (coarse), quality 1 -> charLength / 40 (fine)
    static double qualityToEdgeLength(double quality, double charLength) {
        double q = clamp01(quality);
        double hCoarse = charLength / 2.0;
        double hFine   = charLength / 40.0;
        return hCoarse * std::pow(hFine / hCoarse, q);
    }

    double usedEdgeLength = 0.0;  // Edge length actually used by the last meshRegion call

    bool meshRegion(int regionId, const MeshConfig& config) {
        clear();
        const Region* region = geom.getRegion(regionId);
        if (!region || !std::isfinite(config.meshQuality)) return false;

        vector<int> outerRing;
        vector<vector<int>> holeRings;

        for (int loopId : region->boundaryLoopIds) {
            const BoundaryLoop* loop = geom.getLoop(loopId);
            if (!loop) continue;
            if (loop->isHole) holeRings.push_back(loop->nodeIds);
            else outerRing = loop->nodeIds;
        }
        if (outerRing.size() < 3) return false;

        if (signedArea(outerRing) < 0) reverse(outerRing.begin(), outerRing.end());
        double domainArea = std::abs(signedArea(outerRing));
        if (domainArea <= 1e-12) return false;

        // Convert the 0..1 quality value into an actual edge length
        double h = qualityToEdgeLength(config.meshQuality, std::sqrt(domainArea));
        usedEdgeLength = h;

        // 1. Resample boundary & hole edges to match the target edge length
        outerRing = resampleRing(outerRing, h);
        for (auto& hole : holeRings) {
            if (signedArea(hole) > 0) reverse(hole.begin(), hole.end());
            hole = resampleRing(hole, h);
        }

        unordered_set<uint64_t> lockedBoundaryEdges;
        unordered_set<int> boundaryNodes;

        auto lockRing = [&](const vector<int>& r) {
            for (size_t i = 0; i < r.size(); ++i) {
                boundaryNodes.insert(r[i]);
                lockedBoundaryEdges.insert(makeEdgeKey(r[i], r[(i + 1) % r.size()]));
            }
        };
        lockRing(outerRing);
        for (const auto& hRing : holeRings) lockRing(hRing);

        // 2. Sort & merge holes into outer ring
        sort(holeRings.begin(), holeRings.end(), [&](const vector<int>& h1, const vector<int>& h2) {
            auto maxX = [&](const vector<int>& r) {
                double m = -DBL_MAX;
                for (int id : r) m = max(m, geom.getNode(id)->x);
                return m;
            };
            return maxX(h1) > maxX(h2);
        });
        for (const auto& hole : holeRings) {
            outerRing = mergeHole(outerRing, hole);
        }

        // 3. Initial triangulation + interior refinement
        earClip(outerRing, regionId);
        refineInterior(h, domainArea, lockedBoundaryEdges, boundaryNodes);

        // 4. Optional quality optimization
        if (config.enableEdgeFlipping) flipEdges(lockedBoundaryEdges);
        if (config.smoothingIterations > 0)
            smoothInteriorNodes(boundaryNodes, config.smoothingIterations);

        return true;
    }

    const vector<TriangleElement>& getElements() const { return meshElements; }
    // (Keep your visualizeMesh method right below here)

    // Renders both the boundary geometry and the generated finite-element triangles to SVG
    bool visualizeMesh(const string& filename = "meshed_surface.svg", bool showNodeLabels = false) const {
        const auto& nodes = geom.getNodes();
        const auto& loops = geom.getLoops();
        if (nodes.empty() || meshElements.empty()) return false;

        filesystem::path outPath(filename);
        if (outPath.has_parent_path()) {
            error_code ec;
            filesystem::create_directories(outPath.parent_path(), ec);
        }

        ofstream file(outPath);
        if (!file) return false;

        double minX = DBL_MAX, minY = DBL_MAX, maxX = -DBL_MAX, maxY = -DBL_MAX;
        for (const auto& node : nodes) {
            minX = min(minX, node.x); minY = min(minY, node.y);
            maxX = max(maxX, node.x); maxY = max(maxY, node.y);
        }

        double width = maxX - minX;
        double height = maxY - minY;
        const double canvasWidth = 1000, canvasHeight = 720, padding = 70, legendHeight = 70;
        double drawHeight = canvasHeight - legendHeight;

        double scale = min((canvasWidth - 2 * padding) / width, (drawHeight - 2 * padding) / height);
        double offsetX = (canvasWidth - width * scale) / 2.0;
        double offsetY = (drawHeight - height * scale) / 2.0;

        auto transform = [&](double x, double y) {
            double sx = offsetX + (x - minX) * scale;
            double sy = drawHeight - (offsetY + (y - minY) * scale);
            return pair<double, double>{sx, sy};
        };

        file << "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1000\" height=\"720\" viewBox=\"0 0 1000 720\">\n";
        file << "<rect width=\"100%\" height=\"100%\" fill=\"#f8fafc\"/>\n";
        file << "<text x=\"500\" y=\"32\" text-anchor=\"middle\" font-size=\"20\" font-weight=\"bold\" fill=\"#0f172a\">"
             << "2D Surface Mesh (" << meshElements.size() << " Elements, " << nodes.size() << " Nodes)</text>\n";

        // 1. Draw Mesh Triangles
        for (const auto& el : meshElements) {
            const Node* n0 = geom.getNode(el.n0);
            const Node* n1 = geom.getNode(el.n1);
            const Node* n2 = geom.getNode(el.n2);
            auto [x0, y0] = transform(n0->x, n0->y);
            auto [x1, y1] = transform(n1->x, n1->y);
            auto [x2, y2] = transform(n2->x, n2->y);

            file << "<polygon points=\"" << x0 << "," << y0 << " "
                 << x1 << "," << y1 << " " << x2 << "," << y2
                 << "\" fill=\"#bbf7d0\" fill-opacity=\"0.75\" stroke=\"#0284c7\" stroke-width=\"0.9\" stroke-linejoin=\"round\"/>\n";
        }

        // 2. Highlight Outer Boundaries, Arches, Discontinuities, and Holes
        for (const auto& loop : loops) {
            file << "<polygon points=\"";
            for (int id : loop.nodeIds) {
                const Node* node = geom.getNode(id);
                auto [x, y] = transform(node->x, node->y);
                file << x << "," << y << " ";
            }
            file << "\" fill=\"" << (loop.isHole ? "#f8fafc" : "none")
                 << "\" stroke=\"" << (loop.isHole ? "#dc2626" : "#15803d")
                 << "\" stroke-width=\"2.2\" stroke-linejoin=\"round\"/>\n";
        }

        // 3. Draw Mesh Nodes
        for (const auto& node : nodes) {
            auto [x, y] = transform(node.x, node.y);
            file << "<circle cx=\"" << x << "\" cy=\"" << y << "\" r=\"2.2\" fill=\"#1e3a8a\"/>\n";
            if (showNodeLabels) {
                file << "<text x=\"" << x + 4 << "\" y=\"" << y - 4 << "\" font-size=\"9\" fill=\"#334155\">N" << node.id << "</text>\n";
            }
        }

        // 4. Legend
        file << "<rect x=\"30\" y=\"650\" width=\"940\" height=\"50\" rx=\"8\" fill=\"white\" stroke=\"#cbd5e1\"/>\n";
        file << "<rect x=\"55\" y=\"667\" width=\"18\" height=\"18\" fill=\"#bbf7d0\" stroke=\"#0284c7\"/>\n";
        file << "<text x=\"82\" y=\"681\" font-size=\"13\">Mesh Elements</text>\n";
        file << "<line x1=\"210\" y1=\"676\" x2=\"235\" y2=\"676\" stroke=\"#15803d\" stroke-width=\"3\"/>\n";
        file << "<text x=\"245\" y=\"681\" font-size=\"13\">Outer / Arch / Slit Boundary</text>\n";
        file << "<rect x=\"455\" y=\"667\" width=\"18\" height=\"18\" fill=\"#f8fafc\" stroke=\"#dc2626\" stroke-width=\"2\"/>\n";
        file << "<text x=\"482\" y=\"681\" font-size=\"13\">Circular &amp; Polygonal Holes</text>\n";

        file << "</svg>\n";
        file.close();
        cout << "Mesh visualization saved to: " << filesystem::absolute(outPath) << '\n';
        return true;
    }
};

// int main() {
//     // Geometry geometry;

//     // // ------------------------------------------------------------------------
//     // // 1. OUTER BOUNDARY WITH A CIRCULAR ARCH + AN INTERNAL DISCONTINUITY SLIT
//     // // ------------------------------------------------------------------------
//     // vector<int> outerNodes;

//     // // Bottom edge: (0,0) -> (12,0)
//     // outerNodes.push_back(geometry.addNode(0.0, 0.0));
//     // outerNodes.push_back(geometry.addNode(12.0, 0.0));

//     // // Right edge up to arch springline: (12,0) -> (12,6)
//     // outerNodes.push_back(geometry.addNode(12.0, 6.0));

//     // // Top circular arch centered at (6, 6) with radius 6, sweeping 0 deg -> 180 deg
//     // vector<int> topArch = geometry.addCircularArcNodes(6.0, 6.0, 6.0, 0.0, 180.0, 24);
//     // outerNodes.insert(outerNodes.end(), topArch.begin(), topArch.end());

//     // // Left edge down to a horizontal discontinuity (crack/slit) at y = 3.0
//     // outerNodes.push_back(geometry.addNode(0.0, 3.1));
//     // int slitTip = geometry.addNode(3.2, 3.0); // Crack tip penetrating inside the surface
//     // outerNodes.push_back(slitTip);
//     // outerNodes.push_back(geometry.addNode(0.0, 2.9)); // Return wall of the crack

//     // int outerLoop = geometry.addBoundaryLoop(outerNodes, false, true);

//     // // ------------------------------------------------------------------------
//     // // 2. HOLES (BOTH CIRCULAR HOLES AND IRREGULAR POLYGONAL HOLES)
//     // // ------------------------------------------------------------------------
//     // // Circular hole #1 in the arch dome
//     // int circularHole1 = geometry.addCircularHole(6.0, 8.5, 1.5, 24);

//     // // Circular hole #2 on the right side
//     // int circularHole2 = geometry.addCircularHole(9.0, 3.0, 1.3, 24);

//     // // Irregular polygonal hole on the bottom-left
//     // int h0 = geometry.addNode(4.2, 1.0);
//     // int h1 = geometry.addNode(6.2, 0.8);
//     // int h2 = geometry.addNode(6.5, 2.3);
//     // int h3 = geometry.addNode(4.8, 2.6);
//     // int polyHole = geometry.addHole({h0, h1, h2, h3});

//     // if (outerLoop < 0 || circularHole1 < 0 || circularHole2 < 0 || polyHole < 0) {
//     //     cerr << "Failed to construct geometry loops.\n";
//     //     return 1;
//     // }

//     // // ------------------------------------------------------------------------
//     // // 3. MATERIAL, REGION & INTERIOR MESHING
//     // // ------------------------------------------------------------------------
//     // int steel = geometry.addMaterial(210e9, 0.3, 7850, 0.01);
//     // int region = geometry.addRegion({outerLoop, circularHole1, circularHole2, polyHole}, steel);
//     // geometry.addSurface({outerLoop, circularHole1, circularHole2, polyHole}, {region});

//     // PlanarMesher mesher(geometry);
//     // // Mesh the region with maximum triangle area = 0.35
//     // if (!mesher.meshRegion(region, 0.35)) {
//     //     cerr << "Meshing failed.\n";
//     //     return 1;
//     // }

//     // geometry.display();
//     // cout << "Generated " << mesher.getElements().size() << " triangular elements.\n";

//     // // Saves full mesh + circular arches + holes + crack to SVG
//     // mesher.visualizeMesh("Backend/Meshing/meshed_surface.svg", false);
//     return 0;
// }

/// cd /Users/sudhanshujha/Documents/FinMod/Backend/Meshing
// g++ -std=c++17 TwoDimensionObj.cpp -o geom && ./geom
