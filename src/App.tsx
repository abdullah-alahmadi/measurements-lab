import { HomePage } from './layout/HomePage';
import { findExperiment } from './experiments';
import { useHashRoute } from './hooks/useHashRoute';

export function App() {
  const route = useHashRoute();
  const expId = route.replace(/^\//, '');
  const def = expId ? findExperiment(expId) : undefined;

  return (
    <>
      <header className="app-header">
        <h1>Virtual Measurements Lab</h1>
        <span className="sub">EE 307 · EE 308 — Electrical Engineering, Majmaah University</span>
        <span style={{ flex: 1 }} />
        {def && <a href="#/">← All experiments</a>}
      </header>
      {def?.Component ? <def.Component def={def} /> : <HomePage />}
    </>
  );
}
