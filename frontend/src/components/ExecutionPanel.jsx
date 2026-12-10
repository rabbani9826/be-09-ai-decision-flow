
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function ExecutionPanel({
  result,
  loading,
  error,
}) {
  return (
    <div className="execution-panel">
      <h3>Execution Result</h3>

      {loading && (
        <p>
          <Loader2 size={16} className="spin" />
          Running AI decision...
        </p>
      )}

      {error && (
        <p className="decision-error">
          <XCircle size={16} />
          {error}
        </p>
      )}

      {result === 'YES' && (
        <p className="decision-yes">
          <CheckCircle size={18} />
          YES — Decision approved
        </p>
      )}

      {result === 'NO' && (
        <p className="decision-no">
          <XCircle size={18} />
          NO — Decision rejected
        </p>
      )}

      {!loading && !error && !result && (
        <p>No execution yet.</p>
      )}
    </div>
  );
}
