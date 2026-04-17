# About my project

Interactive visualization tool that compares Naive Recursive vs Dynamic Programming implementations side-by-side. Watch exponential vs polynomial growth in real-time!

## Overview
The **Dynamic Programming Optimizer** is an educational web application that demonstrates the power of Dynamic Programming by comparing it against naive recursive approaches. It provides real-time visualizations of recursion trees, DP tables, call logs, and fill orders, making abstract algorithmic concepts tangible and understandable.


### Why this project?

Understanding *why* Dynamic Programming works is often challenging for students. While textbooks explain the theory, they rarely show the **exponential explosion** of naive recursion or the **systematic efficiency** of DP. This tool bridges that gap by visualizing both approaches simultaneously.



#### Features

#  Visualization Components

| Component | Description |
|-----------|-------------|
| Recursion Tree | Color-coded tree with bezier curve edges (Gold=Root, Red=Internal, Dim=Base Case) |
| DP Table | Interactive table with proper row/column headers for each algorithm |
| Call Log | Chronological list of all recursive calls with depth indentation |
| Fill Order | Step-by-step sequence of DP table cell calculations |

##  Input Options

- Manual Input Editor - Type your own test cases with real-time validation
- Random Generator- Generate random data with adjustable size
- Input Validation - Prevents crashes with clear error messages
- Size Slider - Control problem complexity (3-12 depending on algorithm)

###  Performance Analytics

- Speedup Multiplier - Shows how many times faster DP is
- Call Reduction % - Percentage of operations saved
- Overlap Avoided - Count of redundant recursive calls DP skipped
- Real-time Metrics - Runtime, operations count, memory usage

#### Algorithm Support

| Algorithm | Naive Complexity | DP Complexity | Use Case |
|-----------|:----------------:|:-------------:|----------|
| 0-1 Knapsack | O(2ⁿ) | O(n·W) | Resource allocation |
| LCS | O(2ⁿ) | O(m·n) | DNA/string alignment |
| Matrix Chain | O(Catalan(n)) | O(n³) | Optimized multiplication |


##### 💻 Installation

# Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Setup Instructions

```bash
# Clone the repository
git clone https://github.com/yourusername/dp-optimizer.git

# Navigate to project directory
cd dp-optimizer

# Install dependencies
npm install

# Start the development server
npm start
