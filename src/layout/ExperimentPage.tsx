import type { ReactNode } from 'react';
import type { ExperimentDef } from '../experiments';

interface ExperimentPageProps {
  def: ExperimentDef;
  /** Tab bar or other content between the title and the grid. */
  header?: ReactNode;
  schematic: ReactNode;
  instruments: ReactNode;
  controls: ReactNode;
}

/** Common shell used by every experiment: schematic | instruments / controls. */
export function ExperimentPage({ def, header, schematic, instruments, controls }: ExperimentPageProps) {
  return (
    <div className="exp-page">
      <div className="exp-title">
        <span className="course-tag">
          {def.course === 'EE307' ? 'EE 307' : 'EE 308'} · Experiment {def.order}
        </span>
        <h2>{def.title}</h2>
      </div>
      <p className="exp-blurb">{def.blurb}</p>
      {header}
      <div className="exp-grid">
        <div className="panel schematic">
          <h4>Circuit</h4>
          {schematic}
        </div>
        <div className="panel instruments">
          <h4>Instruments</h4>
          {instruments}
        </div>
        <div className="panel controls">
          <h4>Controls</h4>
          {controls}
        </div>
      </div>
    </div>
  );
}
