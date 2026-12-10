
import { Handle, Position } from '@xyflow/react';

import {
  Brain,
  CircleCheck,
  CircleX,
  Play,
  Trash2,
} from 'lucide-react';

import ExecutionPanel from './ExecutionPanel';

export default function DecisionNode({ id, data, selected }) {

  const handleDelete = () => {

    const confirmed = window.confirm(
      'Are you sure you want to delete this decision node?'
    );

    if (confirmed && data.onDelete) {
      data.onDelete(id);
    }

  };

  return (
    <div className={`decision-node ${selected ? 'selected' : ''}`}>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
      />

      {/* Node Header */}
      <div className="node-header">

        <Brain size={18} />

        <span>AI DECISION</span>

        <span className="node-status">
          {data.status === 'running'
            ? 'RUNNING'
            : data.status === 'completed'
            ? 'COMPLETED'
            : data.status === 'error'
            ? 'ERROR'
            : 'READY'}
        </span>

        {/* Delete Button */}
        <button
          className="delete-node-btn nodrag"
          onClick={handleDelete}
          title="Delete Decision Node"
          disabled={data.status === 'running'}
        >
          <Trash2 size={16} />
        </button>

      </div>

      {/* Node Body */}
      <div className="node-body">

        <label>Decision Prompt</label>

        <textarea
          className="nodrag"
          value={data.prompt || ''}
          onChange={(e) =>
            data.onChange(id, e.target.value)
          }
          placeholder="Enter decision question..."
        />

        <label>Input Data</label>

        <textarea
          className="nodrag"
          value={data.input || ''}
          onChange={(e) =>
            data.onInputChange(id, e.target.value)
          }
          placeholder="Enter input data..."
        />

        <p className="node-description">
          AI must return YES or NO
        </p>

        {/* Run Decision */}
        <button
          className="run-btn nodrag"
          onClick={() => data.onRun(id)}
          disabled={data.status === 'running'}
        >
          <Play size={16} />

          {data.status === 'running'
            ? 'Running...'
            : 'Run Decision'}
        </button>

        {/* Execution Result */}
        <ExecutionPanel
          result={data.result}
          loading={data.status === 'running'}
          error={data.error}
        />

      </div>

      {/* Output Branches */}
      <div className="node-outputs">

        <div className="output yes">
          <CircleCheck size={14} />
          YES
        </div>

        <div className="output no">
          <CircleX size={14} />
          NO
        </div>

      </div>

      {/* YES Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="yes"
        style={{
          left: '25%',
          background: '#22c55e',
        }}
      />

      {/* NO Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="no"
        style={{
          left: '75%',
          background: '#ef4444',
        }}
      />

    </div>
  );
}
