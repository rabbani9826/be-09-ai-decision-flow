
import FlowCanvas from './components/FlowCanvas';
import './App.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <div>
            <h1>DecisionFlow AI</h1>
            <p>Visual AI Workflow Builder</p>
          </div>
        </div>

        <div className="header-status">
          <span className="status-dot"></span>
          Workflow Editor
        </div>
      </header>

      <main className="main-content">
        <FlowCanvas />
      </main>
    </div>
  );
}

export default App;
