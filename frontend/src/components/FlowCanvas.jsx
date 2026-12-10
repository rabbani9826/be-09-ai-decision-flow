
import { useCallback, useState } from 'react';

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
} from '@xyflow/react';

import '@xyflow/react/dist/style.css';

import DecisionNode from './DecisionNode';

// Production / Local backend URL
// Production / Local backend URL
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://be-09-ai-decision-flow.onrender.com').replace(/\/$/, '');

// Node configuration
const nodeTypes = {
  decision: DecisionNode,
};

// Initial workflow
const initialNodes = [
  {
    id: '1',
    type: 'decision',
    position: { x: 250, y: 120 },
    data: {
      prompt: 'Is this a support request?',
      input: 'My internet connection is not working.',
      result: null,
      status: 'ready',
      error: null,
    },
  },
];

const initialEdges = [];

const STORAGE_KEY = 'decisionflow-workflow';

export default function FlowCanvas() {

  // Execution logs
  const [executionLogs, setExecutionLogs] = useState([]);

  // Active execution states
  const [activeNodeId, setActiveNodeId] = useState(null);
  const [activeEdgeId, setActiveEdgeId] = useState(null);

  // React Flow states
  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialNodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  // Add execution log
  const addExecutionLog = useCallback((message, type = 'info') => {
    setExecutionLogs((currentLogs) => [
      {
        id: crypto.randomUUID(),
        message,
        type,
        time: new Date().toLocaleTimeString(),
      },
      ...currentLogs,
    ]);
  }, []);

  // Update node data
  const updateNodeData = useCallback((id, key, value) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === id
          ? {
              ...node,
              data: {
                ...node.data,
                [key]: value,
              },
            }
          : node
      )
    );
  }, [setNodes]);

  // Delete decision node and connections
  const deleteDecisionNode = useCallback((id) => {
    setNodes((currentNodes) =>
      currentNodes.filter((node) => node.id !== id)
    );

    setEdges((currentEdges) =>
      currentEdges.filter(
        (edge) =>
          edge.source !== id &&
          edge.target !== id
      )
    );

    addExecutionLog(
      `Decision node ${id} deleted successfully.`,
      'success'
    );
  }, [setNodes, setEdges, addExecutionLog]);

  // Execute AI workflow
  const runDecision = useCallback(async (startId) => {

    const visited = new Set();

    setExecutionLogs([]);
    setActiveEdgeId(null);

    addExecutionLog(
      `Starting workflow from Node ${startId}`,
      'info'
    );

    const executeDecision = async (id) => {

      // Prevent infinite loops
      if (visited.has(id)) {
        addExecutionLog(
          `Node ${id} already visited. Stopping loop.`,
          'error'
        );
        return;
      }

      visited.add(id);
      setActiveNodeId(id);

      addExecutionLog(
        `Executing Node ${id}`,
        'info'
      );

      // Find node
      const node = nodes.find(
        (item) => item.id === id
      );

      if (!node) {
        addExecutionLog(
          `Node ${id} not found.`,
          'error'
        );
        return;
      }

      const { prompt, input } = node.data;

      // Validate input
      if (!prompt?.trim() || !input?.trim()) {
        updateNodeData(id, 'status', 'error');

        updateNodeData(
          id,
          'error',
          'Please enter both prompt and input.'
        );

        addExecutionLog(
          `Node ${id}: Prompt and input are required.`,
          'error'
        );

        return;
      }

      // Validate API URL
      if (!API_BASE_URL) {
        updateNodeData(id, 'status', 'error');

        updateNodeData(
          id,
          'error',
          'Backend API URL is not configured.'
        );

        addExecutionLog(
          'VITE_API_URL is not configured.',
          'error'
        );

        return;
      }

      // Loading state
      updateNodeData(id, 'status', 'running');
      updateNodeData(id, 'result', null);
      updateNodeData(id, 'error', null);

      try {

        // Backend API request
        const response = await fetch(
          `${API_BASE_URL}/api/decision`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              prompt,
              input,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Decision execution failed'
          );
        }

        // Validate AI response
        const result = data.result
          ?.trim()
          .toUpperCase();

        if (result !== 'YES' && result !== 'NO') {
          throw new Error(
            'Invalid AI decision. Expected YES or NO.'
          );
        }

        // Update result
        updateNodeData(id, 'result', result);
        updateNodeData(id, 'status', 'completed');

        addExecutionLog(
          `Node ${id} returned ${result}`,
          'success'
        );

        // Find matching branch
        const matchingEdge = edges.find(
          (edge) =>
            edge.source === id &&
            edge.sourceHandle === result.toLowerCase()
        );

        // Automatically execute connected node
        if (matchingEdge) {

          setActiveEdgeId(matchingEdge.id);

          addExecutionLog(
            `Following ${result} branch to Node ${matchingEdge.target}`,
            'info'
          );

          await executeDecision(matchingEdge.target);

        } else {

          addExecutionLog(
            `Workflow completed at Node ${id}`,
            'success'
          );

        }

      } catch (error) {

        console.error(
          `Node ${id} error:`,
          error.message
        );

        updateNodeData(id, 'status', 'error');

        updateNodeData(
          id,
          'error',
          error.message
        );

        addExecutionLog(
          `Node ${id} failed: ${error.message}`,
          'error'
        );

      }
    };

    await executeDecision(startId);

    setActiveNodeId(null);
    setActiveEdgeId(null);

    addExecutionLog(
      'Workflow execution finished',
      'success'
    );

  }, [
    nodes,
    edges,
    updateNodeData,
    addExecutionLog,
  ]);

  // Pass functions to decision nodes
  const connectedNodes = nodes.map((node) => ({
    ...node,

    className:
      node.id === activeNodeId
        ? 'active-node'
        : '',

    data: {
      ...node.data,

      isActive: node.id === activeNodeId,

      onChange: (id, prompt) =>
        updateNodeData(id, 'prompt', prompt),

      onInputChange: (id, input) =>
        updateNodeData(id, 'input', input),

      onRun: runDecision,

      onDelete: deleteDecisionNode,
    },
  }));

  // Connect YES and NO branches
  const onConnect = useCallback((connection) => {

    const branch = connection.sourceHandle;

    const newEdge = {
      ...connection,

      id: crypto.randomUUID(),

      label: branch?.toUpperCase() || '',

      type: 'smoothstep',

      animated: true,

      markerEnd: {
        type: MarkerType.ArrowClosed,
      },

      style: {
        stroke:
          branch === 'yes'
            ? '#22c55e'
            : branch === 'no'
            ? '#ef4444'
            : '#a78bfa',

        strokeWidth: 2,
      },

      labelStyle: {
        fill:
          branch === 'yes'
            ? '#22c55e'
            : branch === 'no'
            ? '#ef4444'
            : '#a78bfa',

        fontWeight: 700,
      },
    };

    setEdges((currentEdges) =>
      addEdge(newEdge, currentEdges)
    );

    addExecutionLog(
      `Connected Node ${connection.source} to Node ${connection.target} using ${branch?.toUpperCase() || 'DEFAULT'} branch`,
      'info'
    );

  }, [setEdges, addExecutionLog]);

  // Add decision node
  const addDecisionNode = () => {

    const newNode = {
      id: crypto.randomUUID(),

      type: 'decision',

      position: {
        x: 150 + Math.random() * 300,
        y: 100 + Math.random() * 200,
      },

      data: {
        prompt: 'Enter your decision question...',
        input: '',
        result: null,
        status: 'ready',
        error: null,
      },
    };

    setNodes((currentNodes) => [
      ...currentNodes,
      newNode,
    ]);

    addExecutionLog(
      `Added new decision node ${newNode.id}`,
      'info'
    );
  };

  // Reset workflow
  const resetWorkflow = () => {

    const confirmed = window.confirm(
      'Are you sure you want to reset the entire workflow?'
    );

    if (!confirmed) return;

    setNodes(
      initialNodes.map((node) => ({
        ...node,
        data: { ...node.data },
      }))
    );

    setEdges([]);
    setExecutionLogs([]);
    setActiveNodeId(null);
    setActiveEdgeId(null);
  };

  // Save workflow
  const saveWorkflow = () => {

    const workflow = {
      name: 'AI Decision Flow',
      nodes,
      edges,
      savedAt: new Date().toISOString(),
    };

    try {

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workflow)
      );

      addExecutionLog(
        'Workflow saved successfully.',
        'success'
      );

    } catch (error) {

      addExecutionLog(
        `Save failed: ${error.message}`,
        'error'
      );

    }
  };

  // Load workflow
  const loadWorkflow = () => {

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      addExecutionLog(
        'No saved workflow found.',
        'error'
      );
      return;
    }

    try {

      const workflow = JSON.parse(saved);

      if (
        !Array.isArray(workflow.nodes) ||
        !Array.isArray(workflow.edges)
      ) {
        throw new Error('Invalid workflow data.');
      }

      setNodes(workflow.nodes);
      setEdges(workflow.edges);

      setActiveNodeId(null);
      setActiveEdgeId(null);

      addExecutionLog(
        'Workflow loaded successfully.',
        'success'
      );

    } catch (error) {

      addExecutionLog(
        `Load failed: ${error.message}`,
        'error'
      );

    }
  };

  // Export workflow JSON
  const exportWorkflow = () => {

    const workflow = {
      name: 'AI Decision Flow',
      exportedAt: new Date().toISOString(),
      nodes,
      edges,
    };

    const blob = new Blob(
      [JSON.stringify(workflow, null, 2)],
      {
        type: 'application/json',
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'decisionflow-workflow.json';

    document.body.appendChild(link);

    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    addExecutionLog(
      'Workflow exported successfully.',
      'success'
    );
  };

  // Clear logs
  const clearLogs = () => {
    setExecutionLogs([]);
  };

  // Highlight active connection
  const styledEdges = edges.map((edge) => ({
    ...edge,

    style: {
      ...edge.style,

      strokeWidth:
        edge.id === activeEdgeId
          ? 4
          : edge.style?.strokeWidth || 2,
    },
  }));

  return (

    <div className="flow-editor">

      {/* Toolbar */}
      <div className="flow-toolbar">

        <div>
          <h2>Workflow Canvas</h2>
          <p>Design your AI decision workflow</p>
        </div>

        <div className="toolbar-actions">

          <button
            className="clear-logs-btn"
            onClick={saveWorkflow}
          >
            💾 Save Workflow
          </button>

          <button
            className="clear-logs-btn"
            onClick={loadWorkflow}
          >
            📂 Load Workflow
          </button>

          <button
            className="clear-logs-btn"
            onClick={exportWorkflow}
          >
            📥 Export JSON
          </button>

          <button
            className="clear-logs-btn"
            onClick={resetWorkflow}
          >
            ↻ Reset Workflow
          </button>

          <button
            className="add-node-btn"
            onClick={addDecisionNode}
          >
            + Add Decision Node
          </button>

        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flow-canvas">

        <ReactFlow
          nodes={connectedNodes}
          edges={styledEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          deleteKeyCode={['Backspace', 'Delete']}
        >

          <Background
            color="#3f3f46"
            gap={22}
          />

          <Controls />

          <MiniMap />

        </ReactFlow>
      </div>

      {/* Execution Logs */}
      <div className="execution-logs">

        <div className="logs-header">

          <div>
            <h2>Execution Logs</h2>
            <p>Monitor AI workflow execution</p>
          </div>

          <button
            className="clear-logs-btn"
            onClick={clearLogs}
          >
            Clear Logs
          </button>

        </div>

        <div className="logs-container">

          {executionLogs.length === 0 ? (

            <p className="empty-logs">
              No execution logs yet. Run a decision to get started.
            </p>

          ) : (

            executionLogs.map((log) => (

              <div
                key={log.id}
                className={`log-entry ${log.type}`}
              >

                <span className="log-time">
                  {log.time}
                </span>

                <span className="log-message">
                  {log.message}
                </span>

                <span className={`log-badge ${log.type}`}>
                  {log.type.toUpperCase()}
                </span>

              </div>

            ))

          )}

        </div>
      </div>

    </div>
  );
}
