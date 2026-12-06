#pragma once


#include <vector>
#include <unordered_map>
#include <unordered_set>
#include <iostream>
#include <stdexcept>
#include <cmath>
#include <algorithm>
#include <string>
#include <limits>

enum class SupportType {
    FIXED,
    PINNED,
    ROLLER_X, // UX = 0, UY is free
    ROLLER_Y  // UY = 0, UX is free
};

enum class DOF {
    UX = 0,
    UY = 1
};

struct Constraint {
    int nodeId;
    DOF dof;
    double value;
};

// --------------------------------------------------
// Build a compact node-index map from mesh elements.
// Only nodes participating in elements are included.
// --------------------------------------------------

template <typename Elements>
std::unordered_map<int, int> buildNodeIndexMap(const Elements& elements) {

    std::unordered_map<int, int> nodeToIndex;

    auto insertNode = [&](int nodeId) {
        if (nodeId < 0) {
            throw std::runtime_error("Invalid negative node ID in mesh.");
        }

        if (nodeToIndex.find(nodeId) == nodeToIndex.end()) {
            nodeToIndex[nodeId] = static_cast<int>(nodeToIndex.size());
        }
    };

    for (const auto& element : elements) {
        insertNode(element.n0);
        insertNode(element.n1);
        insertNode(element.n2);
    }

    return nodeToIndex;
}


class BoundaryConditions {

private:

    std::vector<Constraint> constraints;

    // Get unique node IDs participating in the mesh.
    template <typename Elements>
    std::unordered_set<int> getActiveNodes(const Elements& elements) const {

        std::unordered_set<int> activeNodes;

        for (const auto& element : elements) {
            activeNodes.insert(element.n0);
            activeNodes.insert(element.n1);
            activeNodes.insert(element.n2);
        }

        return activeNodes;
    }

public:

    // --------------------------------------------------
    // Add support to an individual node.
    // --------------------------------------------------

    void addSupport(int nodeId, SupportType type) {

        switch (type) {

            case SupportType::FIXED:
            case SupportType::PINNED:

                addConstraint(nodeId, DOF::UX, 0.0);
                addConstraint(nodeId, DOF::UY, 0.0);
                break;

            case SupportType::ROLLER_X:

                addConstraint(nodeId, DOF::UX, 0.0);
                break;

            case SupportType::ROLLER_Y:

                addConstraint(nodeId, DOF::UY, 0.0);
                break;

            default:
                throw std::invalid_argument("Invalid support type.");
        }
    }


    // --------------------------------------------------
    // Add an individual displacement constraint.
    // --------------------------------------------------

    void addConstraint(int nodeId, DOF dof, double value) {

        if (nodeId < 0) {
            throw std::invalid_argument("Invalid node ID.");
        }

        if (dof != DOF::UX && dof != DOF::UY) {
            throw std::invalid_argument("Invalid DOF.");
        }

        if (!std::isfinite(value)) {
            throw std::invalid_argument("Displacement value must be finite.");
        }

        for (const auto& c : constraints) {

            if (c.nodeId == nodeId && c.dof == dof) {

                if (std::abs(c.value - value) > 1e-10) {
                    throw std::runtime_error(
                        "Conflicting boundary conditions at node " +
                        std::to_string(nodeId)
                    );
                }

                return;
            }
        }

        constraints.push_back({nodeId, dof, value});
    }


    // --------------------------------------------------
    // Add support to all active mesh nodes on a line.
    // --------------------------------------------------

    template <typename GeomType, typename Elements>
    int addLineSupport(
        const GeomType& geom,
        const Elements& elements,
        double x1, double y1,
        double x2, double y2,
        SupportType type,
        double tol = 1e-6
    ) {

        if (!std::isfinite(tol) || tol < 0.0) {
            throw std::invalid_argument("Invalid line tolerance.");
        }

        double dx = x2 - x1;
        double dy = y2 - y1;

        double lenSq = dx * dx + dy * dy;

        if (lenSq < 1e-18) {
            throw std::invalid_argument("Support line has zero length.");
        }

        double len = std::sqrt(lenSq);

        auto activeNodes = getActiveNodes(elements);

        int count = 0;

        for (const auto& node : geom.getNodes()) {

            if (!activeNodes.count(node.id)) {
                continue;
            }

            // Perpendicular distance from node to line.
            double crossVal =
                std::abs((node.x - x1) * dy -
                         (node.y - y1) * dx);

            double distance = crossVal / len;

            if (distance > tol) {
                continue;
            }

            // Projection onto the line segment.
            double dot =
                (node.x - x1) * dx +
                (node.y - y1) * dy;

            if (dot >= -tol * len &&
                dot <= lenSq + tol * len) {

                addSupport(node.id, type);
                count++;
            }
        }

        return count;
    }


    // --------------------------------------------------
    // Add support to active mesh nodes on a circle.
    // --------------------------------------------------

    template <typename GeomType, typename Elements>
    int addCircleSupport(
        const GeomType& geom,
        const Elements& elements,
        double cx, double cy,
        double radius,
        SupportType type,
        double tol = 1e-5
    ) {

        if (!std::isfinite(radius) || radius <= 0.0) {
            throw std::invalid_argument("Invalid circle radius.");
        }

        if (!std::isfinite(tol) || tol < 0.0) {
            throw std::invalid_argument("Invalid circle tolerance.");
        }

        auto activeNodes = getActiveNodes(elements);

        int count = 0;

        for (const auto& node : geom.getNodes()) {

            if (!activeNodes.count(node.id)) {
                continue;
            }

            double r = std::hypot(node.x - cx, node.y - cy);

            if (std::abs(r - radius) <= tol) {

                addSupport(node.id, type);
                count++;
            }
        }

        return count;
    }


    // --------------------------------------------------
    // Convert node IDs into actual global DOF indices.
    //
    // IMPORTANT:
    // nodeToIndex must be the SAME mapping used
    // during global stiffness matrix assembly.
    // --------------------------------------------------

    std::unordered_map<int, double> getPrescribedDofMap(
        const std::unordered_map<int, int>& nodeToIndex
    ) const {

        std::unordered_map<int, double> dofMap;

        dofMap.reserve(constraints.size());

        for (const auto& c : constraints) {

            auto it = nodeToIndex.find(c.nodeId);

            if (it == nodeToIndex.end()) {

                throw std::runtime_error(
                    "Support references node not present in mesh: " +
                    std::to_string(c.nodeId)
                );
            }

            int globalDof =
                2 * it->second + static_cast<int>(c.dof);

            dofMap[globalDof] = c.value;
        }

        return dofMap;
    }


    const std::vector<Constraint>& getConstraints() const {
        return constraints;
    }
    void clear() {
        constraints.clear();
    }
    void display() const {
        std::cout << "\n========== BOUNDARY CONDITIONS ==========\n";
        for (const auto& c : constraints) {
            std::cout << "Node " << c.nodeId<< " | "<< (c.dof == DOF::UX ? "UX" : "UY")<< " = " << c.value << '\n';
        }
        std::cout << "Total constrained DOFs: "<< constraints.size() << '\n';
    }
};