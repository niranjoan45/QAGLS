# Quantum AI Models Repository

This directory contains the core logic and pre-trained configurations for our logistics AI engines. 

## 1. Quantum QAOA Model (`quantum_qaoa_model.py`)
- **Framework**: Xanadu PennyLane QML
- **Purpose**: Translates the Capacitated Vehicle Routing Problem (CVRP) into a Quadratic Unconstrained Binary Optimization (QUBO) matrix. 
- **Mechanism**: Solves the matrix using Quantum Approximate Optimization Algorithm (QAOA) to find the absolute minimum energy state (the optimal route avoiding traffic and minimizing emissions).

## 2. Self-Healing Agent (`self_healing_agent.py`)
- **Framework**: Autonomous Multi-Agent System
- **Purpose**: Detects hardware failures (via simulated IoT OBD sensors) and massive demand surges.
- **Mechanism**: Automatically re-calculates capacity constraints across the fleet and dynamically dispatches neighboring "Surge Responders" to absorb load.

## 3. Disaster Mode QUBO (`disaster_mode_qubo.py`)
- **Framework**: Dynamic Matrix Perturbation
- **Purpose**: Handles real-time catastrophic events (Floods, Cyclones, Road Closures).
- **Mechanism**: Dynamically injects massive penalty costs into the QUBO matrix in real-time. When the quantum state is re-annealed, the solver naturally repels all routes away from the disaster zone coordinates.

## 4. Classical Heuristic Baseline (`classical_baseline.py`)
- **Framework**: Google OR-Tools
- **Purpose**: Acts as the classical benchmark to prove Quantum Advantage. Solves the CVRP using standard heuristic search parameters (PATH_CHEAPEST_ARC).
