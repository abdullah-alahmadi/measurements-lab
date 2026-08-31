// DC (slide-wire) Potentiometer — experiment model.
//
// Working battery Vw drives current I through rheostat Rw and the slide-wire
// (200 cm, 1 Ω/cm). The wire drop per cm opposes the cell under test through
// the galvanometer. Standardized when I = 10 mA → 10 mV/cm, so the standard
// cell (1.0186 V) nulls at exactly 101.86 cm.

export const WIRE_LEN_CM = 200;
export const WIRE_OHM_PER_CM = 1;
export const E_STANDARD = 1.0186;
export const CAL_MV_PER_CM = 10;
export const GALVO_FSD = [1e-3, 100e-6, 10e-6, 1e-6];

export interface PotentiometerInputs {
  /** Working battery EMF (drifts with age). */
  vWork: number;
  /** Rheostat setting, ohms. */
  rRheo: number;
  /** Slide-wire tap position, cm. */
  tapCm: number;
  mode: 'standardize' | 'measure';
  /** The unknown EMF (measure mode). */
  eUnknown: number;
  galvoRangeIndex: number;
}

export interface PotentiometerOutputs {
  /** Working current, amperes. */
  current: number;
  /** Wire voltage at the tap. */
  vTap: number;
  iGalvo: number;
  deflection: number;
  /** Scale reading assuming calibration: tap × 10 mV/cm. */
  reading: number;
  /** Rheostat value that standardizes the wire exactly. */
  rRheoRequired: number;
}

export function solvePotentiometer(u: PotentiometerInputs): PotentiometerOutputs {
  const wireR = WIRE_LEN_CM * WIRE_OHM_PER_CM;
  const current = u.vWork / (u.rRheo + wireR);
  const vTap = current * u.tapCm * WIRE_OHM_PER_CM;
  const opposing = u.mode === 'standardize' ? E_STANDARD : u.eUnknown;
  // detector loop: tap Thévenin resistance + cell internal + galvo (~600 Ω)
  const iGalvo = (vTap - opposing) / 600;
  return {
    current,
    vTap,
    iGalvo,
    deflection: iGalvo / GALVO_FSD[u.galvoRangeIndex],
    reading: (u.tapCm * CAL_MV_PER_CM) / 1000,
    rRheoRequired: u.vWork / ((CAL_MV_PER_CM / 1000) / WIRE_OHM_PER_CM) - wireR,
  };
}
