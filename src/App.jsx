import './App.css';
import { StrategyFlowSection } from './components/StrategyFlowSection';

function App() {
  return (
    <div className="app-root">
      <nav className="app-nav">
        <div className="nav-inner">
          <span className="nav-logo">SniperThink</span>
          <span className="nav-pill">Strategy Engine Preview</span>
        </div>
      </nav>
      <main>
        <StrategyFlowSection />
      </main>
    </div>
  );
}

export default App;
