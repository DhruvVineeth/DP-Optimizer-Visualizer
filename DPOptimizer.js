import React, { useState, useCallback, useRef, useEffect } from 'react';
import './DPOptimizer.css';

// ============================================
// UTILITY FUNCTIONS
// ============================================

const generateId = () => Math.random().toString(36).substr(2, 9);

// Add roundRect to CanvasRenderingContext2D if not exists
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    return this;
  };
}

// ============================================
// ALGORITHM IMPLEMENTATIONS
// ============================================

// ---------- 0-1 KNAPSACK - DP Version ----------
const knapsackDP = (weights, values, capacity, onProgress) => {
  const n = weights.length;
  const dp = Array(n + 1).fill().map(() => Array(capacity + 1).fill(0));
  let cellsFilled = 0;
  const fillOrder = [];
  
  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      cellsFilled++;
      if (weights[i - 1] <= w) {
        dp[i][w] = Math.max(
          dp[i - 1][w],
          dp[i - 1][w - weights[i - 1]] + values[i - 1]
        );
      } else {
        dp[i][w] = dp[i - 1][w];
      }
      fillOrder.push({ i, w, value: dp[i][w] });
      if (onProgress) onProgress(cellsFilled, dp[i][w], i, w, [...fillOrder]);
    }
  }
  
  // Traceback to find selected items
  let w = capacity;
  const selected = [];
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(i - 1);
      w -= weights[i - 1];
    }
  }
  
  return { value: dp[n][capacity], selected, cellsFilled, dp, fillOrder };
};

// ---------- 0-1 KNAPSACK - Naive Recursive Version ----------
const knapsackNaive = (weights, values, capacity, onProgress) => {
  let callCount = 0;
  let maxDepth = 0;
  const callTree = [];
  let redundantCalls = 0;
  const memo = new Map();
  
  const solve = (index, remainingCap, depth, parentId = null) => {
    const stateKey = `${index},${remainingCap}`;
    
    if (memo.has(stateKey)) {
      redundantCalls++;
      return memo.get(stateKey);
    }
    
    callCount++;
    maxDepth = Math.max(maxDepth, depth);
    const nodeId = generateId();
    const isBaseCase = (index === 0 || remainingCap === 0);
    const nodeType = depth === 0 ? 'root' : (isBaseCase ? 'base' : 'internal');
    
    callTree.push({ 
      id: nodeId, 
      parentId,
      index, 
      capacity: remainingCap, 
      depth, 
      type: nodeType,
      label: `${index},${remainingCap}`
    });
    if (onProgress) onProgress(callCount, maxDepth, [...callTree], redundantCalls);
    
    if (index === 0 || remainingCap === 0) {
      memo.set(stateKey, 0);
      return 0;
    }
    
    if (weights[index - 1] > remainingCap) {
      const result = solve(index - 1, remainingCap, depth + 1, nodeId);
      memo.set(stateKey, result);
      return result;
    }
    
    const exclude = solve(index - 1, remainingCap, depth + 1, nodeId);
    const include = values[index - 1] + solve(index - 1, remainingCap - weights[index - 1], depth + 1, nodeId);
    const result = Math.max(include, exclude);
    memo.set(stateKey, result);
    return result;
  };
  
  const startTime = performance.now();
  const result = solve(weights.length, capacity, 0);
  const runtime = performance.now() - startTime;
  
  return { result, callCount, maxDepth, callTree, runtime, redundantCalls };
};

// ---------- LONGEST COMMON SUBSEQUENCE - DP Version ----------
const lcsDP = (str1, str2, onProgress) => {
  const m = str1.length;
  const n = str2.length;
  const dp = Array(m + 1).fill().map(() => Array(n + 1).fill(0));
  let cellsFilled = 0;
  const fillOrder = [];
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      cellsFilled++;
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
      fillOrder.push({ i, j, value: dp[i][j] });
      if (onProgress) onProgress(cellsFilled, dp[i][j], i, j, [...fillOrder]);
    }
  }
  
  // Reconstruct LCS
  let i = m, j = n;
  let lcs = '';
  while (i > 0 && j > 0) {
    if (str1[i - 1] === str2[j - 1]) {
      lcs = str1[i - 1] + lcs;
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  
  return { length: dp[m][n], sequence: lcs, cellsFilled, dp, fillOrder };
};

// ---------- LONGEST COMMON SUBSEQUENCE - Naive Version ----------
const lcsNaive = (str1, str2, onProgress) => {
  let callCount = 0;
  let maxDepth = 0;
  const callTree = [];
  let redundantCalls = 0;
  const memo = new Map();
  
  const solve = (i, j, depth, parentId = null) => {
    const stateKey = `${i},${j}`;
    
    if (memo.has(stateKey)) {
      redundantCalls++;
      return memo.get(stateKey);
    }
    
    callCount++;
    maxDepth = Math.max(maxDepth, depth);
    const nodeId = generateId();
    const isBaseCase = (i === 0 || j === 0);
    const nodeType = depth === 0 ? 'root' : (isBaseCase ? 'base' : 'internal');
    
    callTree.push({ 
      id: nodeId, 
      parentId,
      i, j, 
      depth, 
      type: nodeType,
      label: `${i},${j}`
    });
    if (onProgress) onProgress(callCount, maxDepth, [...callTree], redundantCalls);
    
    if (i === 0 || j === 0) {
      memo.set(stateKey, 0);
      return 0;
    }
    
    if (str1[i - 1] === str2[j - 1]) {
      const result = 1 + solve(i - 1, j - 1, depth + 1, nodeId);
      memo.set(stateKey, result);
      return result;
    }
    
    const result = Math.max(solve(i - 1, j, depth + 1, nodeId), solve(i, j - 1, depth + 1, nodeId));
    memo.set(stateKey, result);
    return result;
  };
  
  const startTime = performance.now();
  const result = solve(str1.length, str2.length, 0);
  const runtime = performance.now() - startTime;
  
  return { result, callCount, maxDepth, callTree, runtime, redundantCalls };
};

// ---------- MATRIX CHAIN - DP Version ----------
const matrixChainDP = (dims, onProgress) => {
  const n = dims.length - 1;
  const m = Array(n).fill().map(() => Array(n).fill(0));
  const s = Array(n).fill().map(() => Array(n).fill(0));
  let cellsFilled = 0;
  const fillOrder = [];
  
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i < n - length + 1; i++) {
      const j = i + length - 1;
      m[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        cellsFilled++;
        const cost = m[i][k] + m[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1];
        if (cost < m[i][j]) {
          m[i][j] = cost;
          s[i][j] = k;
        }
        fillOrder.push({ i, j, k, value: m[i][j] });
        if (onProgress) onProgress(cellsFilled, m[i][j], i, j, [...fillOrder]);
      }
    }
  }
  
  const getOrder = (i, j) => {
    if (i === j) return `A${i + 1}`;
    return `(${getOrder(i, s[i][j])} × ${getOrder(s[i][j] + 1, j)})`;
  };
  
  return { cost: m[0][n - 1], order: getOrder(0, n - 1), cellsFilled, m, s, fillOrder };
};

// ---------- MATRIX CHAIN - Naive Version ----------
const matrixChainNaive = (dims, onProgress) => {
  let callCount = 0;
  let maxDepth = 0;
  const callTree = [];
  let redundantCalls = 0;
  const memo = new Map();
  
  const solve = (i, j, depth, parentId = null) => {
    const stateKey = `${i},${j}`;
    
    if (memo.has(stateKey)) {
      redundantCalls++;
      return memo.get(stateKey);
    }
    
    callCount++;
    maxDepth = Math.max(maxDepth, depth);
    const nodeId = generateId();
    const isBaseCase = (i === j);
    const nodeType = depth === 0 ? 'root' : (isBaseCase ? 'base' : 'internal');
    
    callTree.push({ 
      id: nodeId, 
      parentId,
      i, j, 
      depth, 
      type: nodeType,
      label: `${i},${j}`
    });
    if (onProgress) onProgress(callCount, maxDepth, [...callTree], redundantCalls);
    
    if (i === j) {
      memo.set(stateKey, 0);
      return 0;
    }
    
    let minCost = Infinity;
    for (let k = i; k < j; k++) {
      const cost = solve(i, k, depth + 1, nodeId) + solve(k + 1, j, depth + 1, nodeId) + dims[i] * dims[k + 1] * dims[j + 1];
      minCost = Math.min(minCost, cost);
    }
    memo.set(stateKey, minCost);
    return minCost;
  };
  
  const startTime = performance.now();
  const result = solve(0, dims.length - 2, 0);
  const runtime = performance.now() - startTime;
  
  return { result, callCount, maxDepth, callTree, runtime, redundantCalls };
};

// ---------- FIBONACCI - DP Version ----------
const fibonacciDP = (n, onProgress) => {
  if (n <= 1) return { value: n, cellsFilled: n + 1, dp: Array(n + 1).fill().map((_, i) => i), fillOrder: [] };
  
  const dp = Array(n + 1).fill(0);
  dp[0] = 0;
  dp[1] = 1;
  const fillOrder = [];
  
  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
    fillOrder.push({ i, value: dp[i] });
    if (onProgress) onProgress(i, dp[i], i, null, [...fillOrder]);
  }
  
  return { value: dp[n], cellsFilled: n, dp, fillOrder };
};

// ---------- FIBONACCI - Naive Version ----------
const fibonacciNaive = (n, onProgress) => {
  let callCount = 0;
  let maxDepth = 0;
  const callTree = [];
  let redundantCalls = 0;
  const memo = new Map();
  
  const fib = (k, depth, parentId = null) => {
    if (memo.has(k)) {
      redundantCalls++;
      return memo.get(k);
    }
    
    callCount++;
    maxDepth = Math.max(maxDepth, depth);
    const nodeId = generateId();
    const isBaseCase = (k <= 1);
    const nodeType = depth === 0 ? 'root' : (isBaseCase ? 'base' : 'internal');
    
    callTree.push({ 
      id: nodeId, 
      parentId,
      value: k, 
      depth, 
      type: nodeType,
      label: `F(${k})`
    });
    if (onProgress) onProgress(callCount, maxDepth, [...callTree], redundantCalls);
    
    if (k <= 1) {
      memo.set(k, k);
      return k;
    }
    
    const result = fib(k - 1, depth + 1, nodeId) + fib(k - 2, depth + 1, nodeId);
    memo.set(k, result);
    return result;
  };
  
  const startTime = performance.now();
  const result = fib(n, 0);
  const runtime = performance.now() - startTime;
  
  return { result, callCount, maxDepth, callTree, runtime, redundantCalls };
};

// ============================================
// ENHANCED RECURSION TREE COMPONENT
// ============================================

const RecursionTree = ({ callTree, maxDepth, algorithm, onNodeClick }) => {
  const canvasRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  
  useEffect(() => {
    if (!canvasRef.current || !callTree || callTree.length === 0) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const width = canvas.clientWidth;
    const height = Math.max(400, callTree.length * 2);
    canvas.width = width;
    canvas.height = height;
    
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, width, height);
    
    // Build tree structure with positions
    const nodesByDepth = {};
    const nodeMap = new Map();
    
    callTree.forEach(node => {
      nodeMap.set(node.id, node);
      if (!nodesByDepth[node.depth]) nodesByDepth[node.depth] = [];
      nodesByDepth[node.depth].push(node);
    });
    
    const depths = Object.keys(nodesByDepth).sort((a, b) => a - b);
    const nodeWidth = 70;
    const nodeHeight = 30;
    const verticalSpacing = 65;
    
    // Calculate positions
    depths.forEach((depth, depthIdx) => {
      const nodesAtDepth = nodesByDepth[depth];
      const spacing = width / (nodesAtDepth.length + 1);
      
      nodesAtDepth.forEach((node, idx) => {
        node.x = (idx + 1) * spacing - nodeWidth / 2;
        node.y = depthIdx * verticalSpacing + 40;
      });
    });
    
    // Draw edges (bezier curves)
    callTree.forEach(node => {
      if (node.parentId) {
        const parent = nodeMap.get(node.parentId);
        if (parent && parent.x !== undefined) {
          const startX = parent.x + nodeWidth / 2;
          const startY = parent.y + nodeHeight;
          const endX = node.x + nodeWidth / 2;
          const endY = node.y;
          
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.bezierCurveTo(startX, startY + (endY - startY) * 0.3, endX, endY - (endY - startY) * 0.3, endX, endY);
          ctx.strokeStyle = '#3a3a5a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    });
    
    // Draw nodes
    callTree.forEach(node => {
      if (node.x === undefined) return;
      
      let bgColor;
      switch (node.type) {
        case 'root':
          bgColor = '#FFD700';
          break;
        case 'internal':
          bgColor = '#ff5722';
          break;
        case 'base':
          bgColor = '#4a4a6a';
          break;
        default:
          bgColor = '#3a3a5a';
      }
      
      if (hoveredNode === node.id) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = bgColor;
        ctx.fillStyle = bgColor;
      } else {
        ctx.fillStyle = bgColor;
      }
      
      ctx.beginPath();
      ctx.roundRect(node.x, node.y, nodeWidth, nodeHeight, 6);
      ctx.fill();
      
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
      
      ctx.fillStyle = node.type === 'root' ? '#1a1a2e' : '#fff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, node.x + nodeWidth / 2, node.y + 18);
      
      ctx.shadowBlur = 0;
    });
  }, [callTree, hoveredNode]);
  
  if (!callTree || callTree.length === 0) {
    return <div className="tree-placeholder">🌳 Click Play to see recursion tree</div>;
  }
  
  if (maxDepth > 15) {
    return (
      <div className="tree-overflow-warning">
        <div className="warning-icon">⚠️</div>
        <div className="warning-text">Tree too large to display ({callTree.length} nodes, depth {maxDepth})</div>
        <div className="warning-suggestion">Try a smaller input size</div>
      </div>
    );
  }
  
  return (
    <div className="recursion-tree-container">
      <canvas 
        ref={canvasRef} 
        style={{ width: '100%', height: '100%', minHeight: '400px' }}
      />
      {maxDepth > 12 && <div className="depth-warning">⚠️ Depth: {maxDepth}</div>}
      <div className="tree-legend">
        <span><span className="legend-root"></span> Root</span>
        <span><span className="legend-internal"></span> Internal</span>
        <span><span className="legend-base"></span> Base Case</span>
      </div>
    </div>
  );
};

// ============================================
// ENHANCED DP TABLE COMPONENT
// ============================================

const DPTable = ({ dp, algorithm, inputData }) => {
  if (!dp || dp.length === 0) {
    return <div className="table-placeholder">📊 DP Table will appear here</div>;
  }
  
  const maxRows = Math.min(dp.length, 20);
  const maxCols = dp[0] ? Math.min(dp[0].length, 20) : 0;
  
  // Generate headers based on algorithm
  const getRowHeaders = () => {
    if (algorithm === 'knapsack') {
      return ['0', ...Array(maxRows - 1).fill().map((_, i) => `Item ${i + 1}`)];
    } else if (algorithm === 'lcs') {
      return ['', ...(inputData?.str1?.slice(0, maxRows - 1).split('') || [])];
    } else if (algorithm === 'fibonacci') {
      return Array(maxRows).fill().map((_, i) => `F(${i})`);
    }
    return Array(maxRows).fill().map((_, i) => i);
  };
  
  const getColHeaders = () => {
    if (algorithm === 'knapsack') {
      return Array(maxCols).fill().map((_, i) => i);
    } else if (algorithm === 'lcs') {
      return ['', ...(inputData?.str2?.slice(0, maxCols - 1).split('') || [])];
    }
    return Array(maxCols).fill().map((_, i) => i);
  };
  
  const rowHeaders = getRowHeaders();
  const colHeaders = getColHeaders();
  
  return (
    <div className="dp-table-container">
      <div className="dp-table">
        <table>
          <thead>
            <tr>
              <th className="corner-cell"></th>
              {colHeaders.map((header, idx) => (
                <th key={idx} className="col-header">{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dp.slice(0, maxRows).map((row, i) => (
              <tr key={i}>
                <th className="row-header">{rowHeaders[i]}</th>
                {row.slice(0, maxCols).map((cell, j) => (
                  <td key={j} className={cell > 0 ? 'filled' : ''}>
                    {cell}
                  </td>
                ))}
                {row.length > maxCols && <td className="ellipsis">...</td>}
              </tr>
            ))}
            {dp.length > maxRows && (
              <tr><td colSpan={maxCols + 1} className="ellipsis">...</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================
// CALL LOG COMPONENT
// ============================================

const CallLog = ({ callTree, maxDepth, redundantCalls }) => {
  const [filter, setFilter] = useState('all');
  
  if (!callTree || callTree.length === 0) {
    return <div className="call-log-placeholder">📋 Call log will appear here</div>;
  }
  
  const filteredCalls = callTree.filter(call => {
    if (filter === 'internal') return call.type === 'internal';
    if (filter === 'base') return call.type === 'base';
    return true;
  });
  
  return (
    <div className="call-log-container">
      <div className="call-log-controls">
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          All ({callTree.length})
        </button>
        <button className={filter === 'internal' ? 'active' : ''} onClick={() => setFilter('internal')}>
          Internal
        </button>
        <button className={filter === 'base' ? 'active' : ''} onClick={() => setFilter('base')}>
          Base Cases
        </button>
      </div>
      {redundantCalls > 0 && (
        <div className="redundant-badge">
          🔄 {redundantCalls} redundant calls avoided by DP
        </div>
      )}
      <div className="call-log-list">
        {filteredCalls.slice(-50).reverse().map((call, idx) => (
          <div key={idx} className={`call-log-entry ${call.type}`}>
            <span className="call-depth">{'  '.repeat(call.depth)}└─ </span>
            <span className="call-label">{call.label}</span>
          </div>
        ))}
        {filteredCalls.length > 50 && (
          <div className="call-log-more">... and {filteredCalls.length - 50} more</div>
        )}
      </div>
    </div>
  );
};

// ============================================
// FILL ORDER COMPONENT
// ============================================

const FillOrder = ({ fillOrder, algorithm }) => {
  const [showDetails, setShowDetails] = useState(false);
  
  if (!fillOrder || fillOrder.length === 0) {
    return <div className="fill-order-placeholder">⏳ Fill order will appear here</div>;
  }
  
  return (
    <div className="fill-order-container">
      <div className="fill-order-header">
        <span>📋 Fill Order ({fillOrder.length} cells)</span>
        <button onClick={() => setShowDetails(!showDetails)}>
          {showDetails ? 'Hide Details' : 'Show Details'}
        </button>
      </div>
      {showDetails && (
        <div className="fill-order-list">
          {fillOrder.slice(0, 100).map((step, idx) => (
            <div key={idx} className="fill-order-entry">
              <span className="step-num">{idx + 1}.</span>
              {algorithm === 'knapsack' && (
                <span>dp[{step.i}][{step.w}] = {step.value}</span>
              )}
              {algorithm === 'lcs' && (
                <span>dp[{step.i}][{step.j}] = {step.value}</span>
              )}
              {algorithm === 'matrixChain' && (
                <span>m[{step.i}][{step.j}] (k={step.k}) = {step.value}</span>
              )}
              {algorithm === 'fibonacci' && (
                <span>F({step.i}) = {step.value}</span>
              )}
            </div>
          ))}
          {fillOrder.length > 100 && (
            <div className="fill-order-more">... and {fillOrder.length - 100} more</div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================
// TAB PANEL COMPONENT
// ============================================

const TabPanel = ({ activeTab, tabId, children }) => {
  if (activeTab !== tabId) return null;
  return <div className="tab-panel">{children}</div>;
};

// ============================================
// INPUT PANEL COMPONENT
// ============================================

const InputPanel = ({ algorithm, inputData, onInputChange, onRandomize }) => {
  const [localKnapsack, setLocalKnapsack] = useState({
    weights: '',
    values: '',
    capacity: ''
  });
  const [localLCS, setLocalLCS] = useState({ str1: '', str2: '' });
  const [localMatrix, setLocalMatrix] = useState({ dims: '' });
  const [localFibonacci, setLocalFibonacci] = useState({ n: '' });
  const [errors, setErrors] = useState({});
  
  const validateKnapsack = () => {
    const newErrors = {};
    const weightsArr = localKnapsack.weights.split(',').map(Number).filter(n => !isNaN(n));
    const valuesArr = localKnapsack.values.split(',').map(Number).filter(n => !isNaN(n));
    const capacity = Number(localKnapsack.capacity);
    
    if (weightsArr.length === 0) newErrors.weights = 'Weights required';
    if (valuesArr.length === 0) newErrors.values = 'Values required';
    if (weightsArr.length !== valuesArr.length) newErrors.mismatch = 'Weights and values must have same length';
    if (weightsArr.some(isNaN) || valuesArr.some(isNaN)) newErrors.invalid = 'All values must be valid numbers';
    if (isNaN(capacity) || capacity <= 0) newErrors.capacity = 'Capacity must be a positive number';
    if (weightsArr.length > 20) newErrors.size = 'Maximum 20 items for performance';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const validateLCS = () => {
    const newErrors = {};
    if (!localLCS.str1) newErrors.str1 = 'String 1 required';
    if (!localLCS.str2) newErrors.str2 = 'String 2 required';
    if (localLCS.str1.length > 50) newErrors.str1 = 'String 1 too long (max 50)';
    if (localLCS.str2.length > 50) newErrors.str2 = 'String 2 too long (max 50)';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const validateMatrix = () => {
    const newErrors = {};
    const dimsArr = localMatrix.dims.split(',').map(Number).filter(n => !isNaN(n));
    if (dimsArr.length < 2) newErrors.dims = 'Need at least 2 dimensions';
    if (dimsArr.length > 10) newErrors.size = 'Maximum 10 matrices for performance';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const validateFibonacci = () => {
    const newErrors = {};
    const n = Number(localFibonacci.n);
    if (isNaN(n)) newErrors.n = 'Please enter a number';
    if (n < 0) newErrors.n = 'N must be non-negative';
    if (n > 40) newErrors.n = 'N must be 40 or less for performance';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleKnapsackApply = () => {
    if (validateKnapsack()) {
      const weights = localKnapsack.weights.split(',').map(Number).filter(n => !isNaN(n));
      const values = localKnapsack.values.split(',').map(Number).filter(n => !isNaN(n));
      const capacity = Number(localKnapsack.capacity);
      onInputChange({ weights, values, capacity });
    }
  };
  
  const handleLCSApply = () => {
    if (validateLCS()) {
      onInputChange({ str1: localLCS.str1.toUpperCase(), str2: localLCS.str2.toUpperCase() });
    }
  };
  
  const handleMatrixApply = () => {
    if (validateMatrix()) {
      const dims = localMatrix.dims.split(',').map(Number).filter(n => !isNaN(n));
      onInputChange({ dims });
    }
  };
  
  const handleFibonacciApply = () => {
    if (validateFibonacci()) {
      onInputChange({ n: Number(localFibonacci.n) });
    }
  };
  
  // Initialize local values from props when algorithm changes
  React.useEffect(() => {
    if (algorithm === 'knapsack' && inputData?.weights) {
      setLocalKnapsack({
        weights: inputData.weights.join(','),
        values: inputData.values.join(','),
        capacity: String(inputData.capacity)
      });
    } else if (algorithm === 'lcs' && inputData?.str1) {
      setLocalLCS({ str1: inputData.str1, str2: inputData.str2 });
    } else if (algorithm === 'matrixChain' && inputData?.dims) {
      setLocalMatrix({ dims: inputData.dims.join(',') });
    } else if (algorithm === 'fibonacci' && inputData?.n !== undefined) {
      setLocalFibonacci({ n: String(inputData.n) });
    }
  }, [algorithm, inputData]);
  
  const renderKnapsackInput = () => (
    <div className="input-section">
      <h4>0-1 Knapsack Input</h4>
      <div className="input-group">
        <label>Weights (comma-separated):</label>
        <input 
          type="text" 
          value={localKnapsack.weights}
          onChange={(e) => setLocalKnapsack({...localKnapsack, weights: e.target.value})}
          placeholder="e.g., 2,3,4,5"
        />
      </div>
      <div className="input-group">
        <label>Values (comma-separated):</label>
        <input 
          type="text" 
          value={localKnapsack.values}
          onChange={(e) => setLocalKnapsack({...localKnapsack, values: e.target.value})}
          placeholder="e.g., 3,4,5,6"
        />
      </div>
      <div className="input-group">
        <label>Capacity:</label>
        <input 
          type="number" 
          value={localKnapsack.capacity}
          onChange={(e) => setLocalKnapsack({...localKnapsack, capacity: e.target.value})}
          placeholder="e.g., 5"
        />
      </div>
      {Object.values(errors).map((err, i) => (
        <div key={i} className="error-message">{err}</div>
      ))}
      <div className="input-actions">
        <button onClick={handleKnapsackApply}>Apply Custom Input</button>
        <button onClick={onRandomize}>Random Generate</button>
      </div>
    </div>
  );
  
  const renderLCSInput = () => (
    <div className="input-section">
      <h4>Longest Common Subsequence Input</h4>
      <div className="input-group">
        <label>String 1:</label>
        <input 
          type="text" 
          value={localLCS.str1}
          onChange={(e) => setLocalLCS({...localLCS, str1: e.target.value})}
          placeholder="e.g., ABCDEF"
        />
      </div>
      <div className="input-group">
        <label>String 2:</label>
        <input 
          type="text" 
          value={localLCS.str2}
          onChange={(e) => setLocalLCS({...localLCS, str2: e.target.value})}
          placeholder="e.g., ACDF"
        />
      </div>
      {errors.str1 && <div className="error-message">{errors.str1}</div>}
      {errors.str2 && <div className="error-message">{errors.str2}</div>}
      <div className="input-actions">
        <button onClick={handleLCSApply}>Apply Custom Input</button>
        <button onClick={onRandomize}>Random Generate</button>
      </div>
    </div>
  );
  
  const renderMatrixInput = () => (
    <div className="input-section">
      <h4>Matrix Chain Multiplication Input</h4>
      <div className="input-group">
        <label>Dimensions (comma-separated):</label>
        <input 
          type="text" 
          value={localMatrix.dims}
          onChange={(e) => setLocalMatrix({...localMatrix, dims: e.target.value})}
          placeholder="e.g., 10,20,30,40"
        />
        <small>For matrices A₁(10×20), A₂(20×30), A₃(30×40)</small>
      </div>
      {errors.dims && <div className="error-message">{errors.dims}</div>}
      {errors.size && <div className="error-message">{errors.size}</div>}
      <div className="input-actions">
        <button onClick={handleMatrixApply}>Apply Custom Input</button>
        <button onClick={onRandomize}>Random Generate</button>
      </div>
    </div>
  );
  
  const renderFibonacciInput = () => (
    <div className="input-section">
      <h4>Fibonacci Input</h4>
      <div className="input-group">
        <label>N (0-40):</label>
        <input 
          type="number" 
          value={localFibonacci.n}
          onChange={(e) => setLocalFibonacci({...localFibonacci, n: e.target.value})}
          placeholder="e.g., 10"
          min="0"
          max="40"
        />
      </div>
      {errors.n && <div className="error-message">{errors.n}</div>}
      <div className="input-actions">
        <button onClick={handleFibonacciApply}>Apply Custom Input</button>
        <button onClick={onRandomize}>Random Generate</button>
      </div>
    </div>
  );
  
  return (
    <div className="input-panel">
      <div className="input-panel-header">
        <h3>✏️ Custom Input Editor</h3>
        <p>Edit inputs manually or use random generation</p>
      </div>
      {algorithm === 'knapsack' && renderKnapsackInput()}
      {algorithm === 'lcs' && renderLCSInput()}
      {algorithm === 'matrixChain' && renderMatrixInput()}
      {algorithm === 'fibonacci' && renderFibonacciInput()}
    </div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

const DPOptimizer = () => {
  // State
  const [algorithm, setAlgorithm] = useState('knapsack');
  const [isRunning, setIsRunning] = useState(false);
  const [inputSize, setInputSize] = useState(6);
  const [speed] = useState(1);
  
  // Tab states
  const [naiveTab, setNaiveTab] = useState('tree');
  const [dpTab, setDpTab] = useState('table');
  
  // Naive side state
  const [naiveResult, setNaiveResult] = useState(null);
  const [naiveRuntime, setNaiveRuntime] = useState(0);
  const [naiveCalls, setNaiveCalls] = useState(0);
  const [naiveMaxDepth, setNaiveMaxDepth] = useState(0);
  const [naiveCallTree, setNaiveCallTree] = useState([]);
  const [naiveRedundant, setNaiveRedundant] = useState(0);
  const [naiveIsComputing, setNaiveIsComputing] = useState(false);
  
  // DP side state
  const [dpResult, setDpResult] = useState(null);
  const [dpRuntime, setDpRuntime] = useState(0);
  const [dpCells, setDpCells] = useState(0);
  const [dpTable, setDpTable] = useState(null);
  const [dpFillOrder, setDpFillOrder] = useState([]);
  const [dpIsComputing, setDpIsComputing] = useState(false);
  
  // Input data
  const [knapsackData, setKnapsackData] = useState({ weights: [2,3,4,5], values: [3,4,5,6], capacity: 5 });
  const [lcsData, setLcsData] = useState({ str1: 'ABCDGH', str2: 'AEDFHR' });
  const [matrixData, setMatrixData] = useState({ dims: [10,20,30,40,50] });
  const [fibonacciData, setFibonacciData] = useState({ n: 10 });
  
  const cancelRef = useRef(false);
  
  // Algorithm info for footer
  const algorithmInfo = {
    knapsack: {
      name: '0-1 Knapsack',
      description: 'Select items with given weights and values to maximize total value without exceeding capacity.',
      complexityDP: 'O(n·W)',
      complexityNaive: 'O(2ⁿ)'
    },
    lcs: {
      name: 'Longest Common Subsequence',
      description: 'Find the longest subsequence common to two strings.',
      complexityDP: 'O(m·n)',
      complexityNaive: 'O(2ⁿ)'
    },
    matrixChain: {
      name: 'Matrix Chain Multiplication',
      description: 'Find the most efficient way to multiply a chain of matrices.',
      complexityDP: 'O(n³)',
      complexityNaive: 'O(Catalan(n))'
    },
    fibonacci: {
      name: 'Fibonacci Sequence',
      description: 'Compute the nth Fibonacci number using overlapping subproblems.',
      complexityDP: 'O(n)',
      complexityNaive: 'O(2ⁿ)'
    }
  };
  
  // Generate random data
  const generateRandomData = useCallback(() => {
    if (algorithm === 'knapsack') {
      const n = inputSize;
      const weights = Array(n).fill().map(() => Math.floor(Math.random() * 20) + 1);
      const values = Array(n).fill().map(() => Math.floor(Math.random() * 50) + 1);
      const capacity = Math.floor(weights.reduce((a,b) => a + b, 0) * 0.5);
      setKnapsackData({ weights, values, capacity });
    } else if (algorithm === 'lcs') {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const str1 = Array(inputSize).fill().map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
      const str2 = Array(inputSize).fill().map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
      setLcsData({ str1, str2 });
    } else if (algorithm === 'matrixChain') {
      const dims = Array(inputSize + 1).fill().map(() => Math.floor(Math.random() * 30) + 5);
      setMatrixData({ dims });
    } else if (algorithm === 'fibonacci') {
      setFibonacciData({ n: inputSize });
    }
  }, [algorithm, inputSize]);
  
  // Generate on mount and changes
  useEffect(() => {
    generateRandomData();
  }, [generateRandomData]);
  
  // Run algorithms
  const runAlgorithms = async () => {
    cancelRef.current = false;
    setIsRunning(true);
    setNaiveResult(null);
    setDpResult(null);
    setNaiveCallTree([]);
    setDpTable(null);
    setDpFillOrder([]);
    
    // Run Naive
    setNaiveIsComputing(true);
    setNaiveRuntime(0);
    setNaiveCalls(0);
    
    if (algorithm === 'knapsack') {
      const result = knapsackNaive(
        knapsackData.weights, 
        knapsackData.values, 
        knapsackData.capacity,
        (calls, depth, tree, redundant) => {
          setNaiveCalls(calls);
          setNaiveMaxDepth(depth);
          setNaiveCallTree(tree);
          setNaiveRedundant(redundant || 0);
        }
      );
      setNaiveResult(result.result);
      setNaiveRuntime(result.runtime);
    } else if (algorithm === 'lcs') {
      const result = lcsNaive(lcsData.str1, lcsData.str2, (calls, depth, tree, redundant) => {
        setNaiveCalls(calls);
        setNaiveMaxDepth(depth);
        setNaiveCallTree(tree);
        setNaiveRedundant(redundant || 0);
      });
      setNaiveResult(result.result);
      setNaiveRuntime(result.runtime);
    } else if (algorithm === 'matrixChain') {
      const result = matrixChainNaive(matrixData.dims, (calls, depth, tree, redundant) => {
        setNaiveCalls(calls);
        setNaiveMaxDepth(depth);
        setNaiveCallTree(tree);
        setNaiveRedundant(redundant || 0);
      });
      setNaiveResult(result.result);
      setNaiveRuntime(result.runtime);
    } else if (algorithm === 'fibonacci') {
      const result = fibonacciNaive(fibonacciData.n, (calls, depth, tree, redundant) => {
        setNaiveCalls(calls);
        setNaiveMaxDepth(depth);
        setNaiveCallTree(tree);
        setNaiveRedundant(redundant || 0);
      });
      setNaiveResult(result.result);
      setNaiveRuntime(result.runtime);
    }
    
    setNaiveIsComputing(false);
    
    // Run DP
    setDpIsComputing(true);
    setDpRuntime(0);
    setDpCells(0);
    
    if (algorithm === 'knapsack') {
      const result = knapsackDP(
        knapsackData.weights, 
        knapsackData.values, 
        knapsackData.capacity,
        (cells, value, i, w, order) => {
          setDpCells(cells);
          setDpFillOrder(order);
        }
      );
      setDpResult(result.value);
      setDpRuntime(result.cellsFilled * 0.001);
      setDpCells(result.cellsFilled);
      setDpTable(result.dp);
      setDpFillOrder(result.fillOrder);
    } else if (algorithm === 'lcs') {
      const result = lcsDP(lcsData.str1, lcsData.str2, (cells, len, i, j, order) => {
        setDpCells(cells);
        setDpFillOrder(order);
      });
      setDpResult(result.length);
      setDpRuntime(result.cellsFilled * 0.001);
      setDpCells(result.cellsFilled);
      setDpTable(result.dp);
      setDpFillOrder(result.fillOrder);
    } else if (algorithm === 'matrixChain') {
      const result = matrixChainDP(matrixData.dims, (cells, cost, i, j, order) => {
        setDpCells(cells);
        setDpFillOrder(order);
      });
      setDpResult(result.cost);
      setDpRuntime(result.cellsFilled * 0.001);
      setDpCells(result.cellsFilled);
      setDpTable(result.m);
      setDpFillOrder(result.fillOrder);
    } else if (algorithm === 'fibonacci') {
      const result = fibonacciDP(fibonacciData.n, (cells, value, i, j, order) => {
        setDpCells(cells);
        setDpFillOrder(order);
      });
      setDpResult(result.value);
      setDpRuntime(result.cellsFilled * 0.001);
      setDpCells(result.cellsFilled);
      setDpTable(result.dp);
      setDpFillOrder(result.fillOrder);
    }
    
    setDpIsComputing(false);
    setIsRunning(false);
  };
  
  const resetAll = () => {
    cancelRef.current = true;
    setIsRunning(false);
    setNaiveResult(null);
    setDpResult(null);
    setNaiveCallTree([]);
    setDpTable(null);
    setNaiveCalls(0);
    setDpCells(0);
    setNaiveRuntime(0);
    setDpRuntime(0);
    generateRandomData();
  };
  
  const speedup = naiveRuntime > 0 && dpRuntime > 0 ? (naiveRuntime / dpRuntime).toFixed(1) : null;
  const reductionPercent = naiveCalls > 0 && dpCells > 0 ? ((naiveCalls - dpCells) / naiveCalls * 100).toFixed(0) : null;
  
  return (
    <div className="dp-optimizer">
      <header className="header">
        <h1> Dynamic Programming Optimizer</h1>
        <p>Compare Naive Recursive vs Dynamic Programming implementations</p>
      </header>
      
      {/* Controls */}
      <div className="controls-bar">
        <div className="control-group">
          <label>Algorithm:</label>
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} disabled={isRunning}>
            <option value="knapsack"> 0-1 Knapsack</option>
            <option value="matrixChain"> Matrix Chain Multiplication</option>
            <option value="lcs"> Longest Common Subsequence</option>
          </select>
        </div>
        
        <div className="control-group">
          <label>Input Size:</label>
          <input 
            type="range" 
            min={algorithm === 'fibonacci' ? 1 : 3} 
            max={algorithm === 'fibonacci' ? 40 : (algorithm === 'matrixChain' ? 8 : 12)}
            value={inputSize}
            onChange={(e) => setInputSize(parseInt(e.target.value))}
            disabled={isRunning}
          />
          <span className="size-value">{inputSize}</span>
        </div>
        
        <div className="action-buttons">
          <button className="btn-play" onClick={runAlgorithms} disabled={isRunning}>
            {isRunning ? '⏳ Running...' : '▶ Compare'}
          </button>
          <button className="btn-reset" onClick={resetAll} disabled={isRunning}>
            🔄 Reset
          </button>
        </div>
      </div>
      
      {/* Input Panel */}
      <InputPanel 
        algorithm={algorithm}
        inputData={
          algorithm === 'knapsack' ? knapsackData : 
          algorithm === 'lcs' ? lcsData : 
          algorithm === 'matrixChain' ? matrixData : 
          fibonacciData
        }
        onInputChange={(data) => {
          if (algorithm === 'knapsack') setKnapsackData(data);
          else if (algorithm === 'lcs') setLcsData(data);
          else if (algorithm === 'matrixChain') setMatrixData(data);
          else setFibonacciData(data);
        }}
        onRandomize={generateRandomData}
      />
      
      {/* Input Display */}
      <div className="input-display">
        {algorithm === 'knapsack' && (
          <div>
            <strong>Weights:</strong> [{knapsackData.weights.join(', ')}] &nbsp;
            <strong>Values:</strong> [{knapsackData.values.join(', ')}] &nbsp;
            <strong>Capacity:</strong> {knapsackData.capacity}
          </div>
        )}
        {algorithm === 'lcs' && (
          <div>
            <strong>String 1:</strong> {lcsData.str1} &nbsp;
            <strong>String 2:</strong> {lcsData.str2}
          </div>
        )}
        {algorithm === 'matrixChain' && (
          <div>
            <strong>Dimensions:</strong> [{matrixData.dims.join(' × ')}]
          </div>
        )}
        {algorithm === 'fibonacci' && (
          <div>
            <strong>N =</strong> {fibonacciData.n}
          </div>
        )}
      </div>
      
      {/* Split Screen */}
      <div className="split-screen">
        {/* Left Panel - Naive */}
        <div className="panel naive-panel">
          <div className="panel-header">
            <h2> NAIVE RECURSIVE</h2>
            <span className="complexity">
              {algorithmInfo[algorithm]?.complexityNaive || 'O(2ⁿ)'}
            </span>
          </div>
          
          {/* Tabs */}
          <div className="panel-tabs">
            <button 
              className={naiveTab === 'tree' ? 'active' : ''} 
              onClick={() => setNaiveTab('tree')}
              disabled={isRunning}
            >
               Recursion Tree
            </button>
            <button 
              className={naiveTab === 'log' ? 'active' : ''} 
              onClick={() => setNaiveTab('log')}
              disabled={isRunning}
            >
               Call Log
            </button>
          </div>
          
          <div className="visualization">
            {naiveTab === 'tree' ? (
              <RecursionTree 
                callTree={naiveCallTree} 
                maxDepth={naiveMaxDepth}
                algorithm={algorithm}
              />
            ) : (
              <CallLog 
                callTree={naiveCallTree} 
                maxDepth={naiveMaxDepth}
                redundantCalls={naiveRedundant}
              />
            )}
          </div>
          
          <div className="metrics">
            <div className="metric">
              <span className="metric-label"> Runtime: </span>
              <span className="metric-value">{naiveRuntime.toFixed(2)} ms</span>
            </div>
            <div className="metric">
              <span className="metric-label"> Recursive Calls: </span>
              <span className="metric-value">{naiveCalls.toLocaleString()}</span>
            </div>
            <div className="metric">
              <span className="metric-label"> Max Depth: </span>
              <span className="metric-value">{naiveMaxDepth}</span>
            </div>
          </div>
          
          <div className="result">
            <div className="result-label"> Optimal Result: </div>
            <div className="result-value">
              {naiveIsComputing ? 'Computing...' : naiveResult !== null ? naiveResult : '—'}
            </div>
          </div>
        </div>
        
        {/* Right Panel - DP */}
        <div className="panel dp-panel">
          <div className="panel-header">
            <h2> DYNAMIC PROGRAMMING</h2>
            <span className="complexity dp">
              {algorithmInfo[algorithm]?.complexityDP || 'O(n·W)'}
            </span>
          </div>
          
          {/* Tabs */}
          <div className="panel-tabs">
            <button 
              className={dpTab === 'table' ? 'active' : ''} 
              onClick={() => setDpTab('table')}
              disabled={isRunning}
            >
               DP Table
            </button>
            <button 
              className={dpTab === 'order' ? 'active' : ''} 
              onClick={() => setDpTab('order')}
              disabled={isRunning}
            >
               Fill Order
            </button>
          </div>
          
          <div className="visualization">
            {dpTab === 'table' ? (
              <DPTable 
                dp={dpTable} 
                algorithm={algorithm}
                inputData={algorithm === 'lcs' ? lcsData : (algorithm === 'knapsack' ? knapsackData : null)}
              />
            ) : (
              <FillOrder 
                fillOrder={dpFillOrder} 
                algorithm={algorithm}
              />
            )}
          </div>
          
          <div className="metrics">
            <div className="metric">
              <span className="metric-label"> Runtime: </span>
              <span className="metric-value">{dpRuntime.toFixed(2)} ms</span>
            </div>
            <div className="metric">
              <span className="metric-label"> Operations: </span>
              <span className="metric-value">{dpCells.toLocaleString()}</span>
            </div>
            <div className="metric">
              <span className="metric-label"> Memory: </span>
              <span className="metric-value">{dpTable ? `${((dpTable.length * (dpTable[0]?.length || 1) * 8) / 1024).toFixed(1)} KB` : '—'}</span>
            </div>
          </div>
          
          <div className="result">
            <div className="result-label"> Optimal Result: </div>
            <div className="result-value">
              {dpIsComputing ? 'Computing...' : dpResult !== null ? dpResult : '—'}
            </div>
          </div>
        </div>
      </div>
      
      {/* Performance Summary */}
      {naiveRuntime > 0 && dpRuntime > 0 && (
        <div className="performance-summary">
          <div className="speedup-card">
            <span className="speedup-label">DP Speedup: </span>
            <span className="speedup-value">{speedup}×</span>
            <span className="speedup-detail">faster than naive</span>
          </div>
          {reductionPercent && (
            <div className="reduction-card">
              <span className="reduction-label">Call Reduction: </span>
              <span className="reduction-value">{reductionPercent}%</span>
              <span className="reduction-detail">fewer operations</span>
            </div>
          )}
          {naiveRedundant > 0 && (
            <div className="overlap-card">
              <span className="overlap-label">Overlap Avoided: </span>
              <span className="overlap-value">{naiveRedundant}</span>
              <span className="overlap-detail">redundant calls skipped</span>
            </div>
          )}
          <div className="comparison-bar">
            <div className="bar-label">Naive: {naiveRuntime.toFixed(0)}ms</div>
            <div className="bar-container">
              <div className="bar naive-bar" style={{ width: `${Math.min(100, (naiveRuntime / dpRuntime) * 10)}%` }}></div>
            </div>
            <div className="bar-label">DP: {dpRuntime.toFixed(0)}ms</div>
            <div className="bar-container">
              <div className="bar dp-bar" style={{ width: `${Math.min(100, (dpRuntime / naiveRuntime) * 100)}%` }}></div>
            </div>
          </div>
        </div>
      )}
      
      {/* Footer with Algorithm Info */}
      <footer className="footer">
        <div className="algorithm-note">
          <strong>{algorithmInfo[algorithm]?.name}</strong> — {algorithmInfo[algorithm]?.description}
          <br />
          <small>
            Naive: {algorithmInfo[algorithm]?.complexityNaive} | 
            DP: {algorithmInfo[algorithm]?.complexityDP}
          </small>
        </div>
      </footer>
    </div>
  );
};

export default DPOptimizer;