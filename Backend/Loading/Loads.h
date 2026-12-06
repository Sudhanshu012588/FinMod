#pragma once

#include <vector>
#include <unordered_map>
#include <map>
#include <cmath>
#include <iostream>
#include <stdexcept>
#include <algorithm>
#include <limits>

#include "../Meshing/TwoDimensionObj.h"
using namespace std;

class LoadConditions {

private:

    struct NodalLoad {
        int nodeId;
        double fx, fy;
    };

    // Point load given by coordinates; resolved to the nearest mesh node at assembly
    struct PointLoad {
        double x, y;
        double fx, fy;
    };

    struct LineLoad {
        double x1, y1;
        double x2, y2;
        double qx, qy;   // force per unit edge length (N/m), thickness already included
    };

    vector<NodalLoad> nodalLoads;
    vector<PointLoad> pointLoads;
    vector<LineLoad> lineLoads;

    // ------------------------------------------------
    // Add force to the global force vector
    // ------------------------------------------------
    static void addForce(
        vector<double>& F,
        const unordered_map<int, int>& nodeToIndex,
        int nodeId,
        double fx,
        double fy
    ) {
        auto it = nodeToIndex.find(nodeId);

        if (it == nodeToIndex.end())
            throw runtime_error("Load applied to node " + to_string(nodeId) +
                                " which is not present in the mesh.");

        int index = it->second;

        F[2 * index]     += fx;
        F[2 * index + 1] += fy;
    }

    // ------------------------------------------------
    // Is a point on a segment? tol is an absolute distance.
    // ------------------------------------------------
    static bool pointOnSegment(
        double px, double py,
        double x1, double y1,
        double x2, double y2,
        double tol
    ) {
        double dx = x2 - x1;
        double dy = y2 - y1;

        double length = hypot(dx, dy);

        if (length < 1e-14)
            return false;

        double t = ((px - x1) * dx + (py - y1) * dy) / (length * length);
        double tTol = tol / length;

        if (t < -tTol || t > 1.0 + tTol)
            return false;

        double closestX = x1 + t * dx;
        double closestY = y1 + t * dy;

        return hypot(px - closestX, py - closestY) <= tol;
    }

    // ------------------------------------------------
    // Boundary edges = edges used by exactly one triangle
    // ------------------------------------------------
    static vector<pair<int, int>> getBoundaryEdges(
        const vector<TriangleElement>& elements
    ) {
        map<pair<int, int>, int> edgeCount;

        auto addEdge = [&](int a, int b) {
            if (a > b)
                swap(a, b);
            edgeCount[{a, b}]++;
        };

        for (const auto& el : elements) {
            addEdge(el.n0, el.n1);
            addEdge(el.n1, el.n2);
            addEdge(el.n2, el.n0);
        }

        vector<pair<int, int>> boundaryEdges;

        for (const auto& [edge, count] : edgeCount) {
            if (count == 1)
                boundaryEdges.push_back(edge);
        }

        return boundaryEdges;
    }

public:

    // =================================================
    // 0. NODE ID -> DOF INDEX MAP
    // =================================================
    // Use this same map in your stiffness assembly so loads and
    // stiffness share one numbering. Only nodes used by elements
    // get an index (unused geometry nodes would give zero rows).

    static unordered_map<int, int> buildNodeIndex(
        const vector<TriangleElement>& elements
    ) {
        vector<int> ids;
        ids.reserve(elements.size() * 3);

        for (const auto& el : elements) {
            ids.push_back(el.n0);
            ids.push_back(el.n1);
            ids.push_back(el.n2);
        }

        sort(ids.begin(), ids.end());
        ids.erase(unique(ids.begin(), ids.end()), ids.end());

        unordered_map<int, int> nodeToIndex;

        for (int i = 0; i < static_cast<int>(ids.size()); i++)
            nodeToIndex[ids[i]] = i;

        return nodeToIndex;
    }

    // =================================================
    // 1. NODAL FORCE (by node id)
    // =================================================
    void addNodalLoad(int nodeId, double fx, double fy) {

        if (!isfinite(fx) || !isfinite(fy))
            throw invalid_argument("Invalid nodal force.");

        nodalLoads.push_back({nodeId, fx, fy});
    }

    // =================================================
    // 1b. POINT FORCE (by coordinates)
    // =================================================
    // Meshing creates new nodes, so ids are hard to know in advance.
    // The load goes to the mesh node at (x, y); assembly throws if
    // no node lies there.

    void addPointLoad(double x, double y, double fx, double fy) {

        if (!isfinite(x) || !isfinite(y) || !isfinite(fx) || !isfinite(fy))
            throw invalid_argument("Invalid point load.");

        pointLoads.push_back({x, y, fx, fy});
    }

    // =================================================
    // 2. DISTRIBUTED LINE LOAD
    // =================================================
    // qx, qy are force per unit length of edge (N/m). For plane
    // stress, thickness is NOT applied here, so pass q already
    // multiplied by thickness if your load is a pressure (N/m^2).

    void addLineLoad(
        double x1, double y1,
        double x2, double y2,
        double qx, double qy
    ) {
        if (!isfinite(x1) || !isfinite(y1) ||
            !isfinite(x2) || !isfinite(y2) ||
            !isfinite(qx) || !isfinite(qy))
            throw invalid_argument("Invalid line load.");

        if (hypot(x2 - x1, y2 - y1) < 1e-12)
            throw invalid_argument("Line load has zero length.");

        lineLoads.push_back({x1, y1, x2, y2, qx, qy});
    }

    // =================================================
    // 3. ASSEMBLE GLOBAL FORCE VECTOR
    // =================================================
    // ax, ay: body acceleration, e.g. ay = -9.81 for gravity.

    vector<double> assembleLoads(
        const Geometry& geom,
        const vector<TriangleElement>& elements,
        const unordered_map<int, int>& nodeToIndex,
        double ax = 0.0,
        double ay = 0.0
    ) const {

        if (nodeToIndex.empty() || elements.empty())
            throw runtime_error("Mesh contains no active nodes or elements.");

        if (!isfinite(ax) || !isfinite(ay))
            throw invalid_argument("Invalid body acceleration.");

        int totalDOFs = 2 * static_cast<int>(nodeToIndex.size());
        vector<double> F(totalDOFs, 0.0);

        // Mesh size, used for tolerances
        double minX = numeric_limits<double>::max(), minY = minX;
        double maxX = -minX, maxY = -minX;

        for (const auto& [id, idx] : nodeToIndex) {
            const Node* n = geom.getNode(id);
            if (!n)
                throw runtime_error("Mesh node " + to_string(id) + " not found in geometry.");
            minX = min(minX, n->x); maxX = max(maxX, n->x);
            minY = min(minY, n->y); maxY = max(maxY, n->y);
        }

        double diag = hypot(maxX - minX, maxY - minY);
        double tol = 1e-6 * max(diag, 1e-12);

        // ---------------------------------------------
        // A. NODAL LOADS (by id)
        // ---------------------------------------------
        for (const auto& load : nodalLoads)
            addForce(F, nodeToIndex, load.nodeId, load.fx, load.fy);

        // ---------------------------------------------
        // A2. POINT LOADS (by coordinates)
        // ---------------------------------------------
        for (const auto& load : pointLoads) {

            int bestId = -1;
            double bestDist = numeric_limits<double>::max();

            for (const auto& [id, idx] : nodeToIndex) {
                const Node* n = geom.getNode(id);
                double d = hypot(n->x - load.x, n->y - load.y);
                if (d < bestDist) {
                    bestDist = d;
                    bestId = id;
                }
            }

            if (bestId < 0 || bestDist > tol)
                throw runtime_error("No mesh node at point load location (" +
                                    to_string(load.x) + ", " + to_string(load.y) +
                                    "). Nearest node is " + to_string(bestDist) + " away.");

            addForce(F, nodeToIndex, bestId, load.fx, load.fy);
        }

        // ---------------------------------------------
        // B. DISTRIBUTED LINE LOADS
        // ---------------------------------------------
        auto boundaryEdges = getBoundaryEdges(elements);

        for (const auto& load : lineLoads) {

            double loadLength = hypot(load.x2 - load.x1, load.y2 - load.y1);
            double matchedLength = 0.0;
            int matchedEdges = 0;

            for (const auto& [n1, n2] : boundaryEdges) {

                const Node* a = geom.getNode(n1);
                const Node* b = geom.getNode(n2);

                if (!a || !b)
                    throw runtime_error("Invalid boundary node.");

                bool onSegment =
                    pointOnSegment(a->x, a->y, load.x1, load.y1, load.x2, load.y2, tol) &&
                    pointOnSegment(b->x, b->y, load.x1, load.y1, load.x2, load.y2, tol);

                if (!onSegment)
                    continue;

                double length = hypot(b->x - a->x, b->y - a->y);

                // Uniform load on a linear edge: half of the total to each end node
                double fx = load.qx * length / 2.0;
                double fy = load.qy * length / 2.0;

                addForce(F, nodeToIndex, n1, fx, fy);
                addForce(F, nodeToIndex, n2, fx, fy);

                matchedLength += length;
                matchedEdges++;
            }

            if (matchedEdges == 0)
                throw runtime_error("Line load from (" +
                                    to_string(load.x1) + ", " + to_string(load.y1) +
                                    ") to (" + to_string(load.x2) + ", " + to_string(load.y2) +
                                    ") does not lie on any mesh boundary edge.");

            if (abs(matchedLength - loadLength) > 1e-4 * loadLength)
                cerr << "Warning: line load covers " << matchedLength
                     << " of boundary but was defined with length " << loadLength
                     << ". Part of it is not on the boundary.\n";
        }

        // ---------------------------------------------
        // C. BODY FORCES
        // ---------------------------------------------
        if (ax != 0.0 || ay != 0.0) {

            for (const auto& el : elements) {

                const Node* n0 = geom.getNode(el.n0);
                const Node* n1 = geom.getNode(el.n1);
                const Node* n2 = geom.getNode(el.n2);

                if (!n0 || !n1 || !n2)
                    throw runtime_error("Invalid element connectivity.");

                double cross =
                    (n1->x - n0->x) * (n2->y - n0->y) -
                    (n2->x - n0->x) * (n1->y - n0->y);

                double area = 0.5 * abs(cross);

                if (area <= 1e-14)
                    throw runtime_error("Degenerate triangular element.");

                const Region* region = geom.getRegion(el.regionId);
                if (!region)
                    throw runtime_error("Invalid element region.");

                const Material* material = geom.getMaterial(region->materialId);
                if (!material)
                    throw runtime_error("Invalid material.");

                double rho = material->density;
                double thickness = material->thickness;

                if (!isfinite(rho) || rho < 0.0 ||
                    !isfinite(thickness) || thickness <= 0.0)
                    throw runtime_error("Invalid material density or thickness.");

                // Total body force on the triangle, split equally among 3 nodes
                double fx = rho * thickness * area * ax / 3.0;
                double fy = rho * thickness * area * ay / 3.0;

                addForce(F, nodeToIndex, el.n0, fx, fy);
                addForce(F, nodeToIndex, el.n1, fx, fy);
                addForce(F, nodeToIndex, el.n2, fx, fy);
            }
        }

        return F;
    }

    // =================================================
    // 4. CLEAR LOADS
    // =================================================
    void clear() {
        nodalLoads.clear();
        pointLoads.clear();
        lineLoads.clear();
    }
};