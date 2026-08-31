import { experiments } from '../experiments';

const COURSES = [
  { key: 'EE307' as const, name: 'EE 307 — Analog and Digital Measurements' },
  { key: 'EE308' as const, name: 'EE 308 — Measurements and Control Lab' },
];

export function HomePage() {
  return (
    <div className="home">
      <p className="intro">
        A virtual laboratory for the Electrical Engineering measurements courses. Each
        experiment is a working simulation of the real bench: turn the knobs, connect the
        meters, and take readings — then analyse them following your lab manual.
      </p>
      {COURSES.map((c) => (
        <section key={c.key}>
          <h2>{c.name}</h2>
          <div className="card-grid">
            {experiments
              .filter((e) => e.course === c.key)
              .sort((a, b) => a.order - b.order)
              .map((e) =>
                e.Component ? (
                  <a key={e.id} className="exp-card" href={`#/${e.id}`}>
                    <span className="num">Experiment {e.order}</span>
                    <h3>{e.title}</h3>
                    <p>{e.blurb}</p>
                  </a>
                ) : (
                  <div key={e.id} className="exp-card disabled">
                    <span className="num">Experiment {e.order}</span>
                    <h3>{e.title}</h3>
                    <p>{e.blurb}</p>
                    <span className="soon">coming soon</span>
                  </div>
                ),
              )}
          </div>
        </section>
      ))}
    </div>
  );
}
