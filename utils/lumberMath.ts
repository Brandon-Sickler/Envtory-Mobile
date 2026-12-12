/**
 * lumberMath.ts — Log Scaling Formulas
 *
 * Mathematical models for estimating Board Feet (BF) of lumber
 * recoverable from a raw, unprocessed log. These are industry-standard
 * scaling rules used by sawmills and forestry services.
 *
 * Board Foot (BF): A unit of volume equal to a 1" × 12" × 12" piece of lumber.
 */

/**
 * Doyle Log Scale
 *
 * The oldest and simplest rule. Widely used in the eastern United States.
 * Tends to underestimate small logs and overestimate large logs.
 *
 * Formula (LaTeX):
 *   BF = \left(\frac{D - 4}{4}\right)^{2} \times L
 *
 * Where:
 *   D = small-end diameter inside bark (inches)
 *   L = log length (feet)
 *
 * Derivation: Assumes a 1-inch slab is removed from each of the 4 faces,
 * reducing the usable diameter by 4 inches. The remaining square cross-section
 * is (D-4)/4 boards wide and (D-4)/4 boards tall, each board being
 * 1" × 12" per foot of length.
 *
 * @param diameter - Small-end diameter inside bark (inches). Minimum 4.
 * @param length   - Log length (feet).
 * @returns Estimated board feet (rounded to nearest integer).
 */
export const calculateDoyle = (diameter: number, length: number): number => {
  if (diameter < 4) return 0;
  const footage = Math.pow((diameter - 4) / 4, 2) * length;
  return Math.round(footage);
};

/**
 * International 1/4-Inch Log Rule
 *
 * Developed by Judson F. Clark (1906). Considered the most accurate of the
 * common log rules. Assumes a 1/4-inch saw kerf for each cut.
 *
 * Formula (LaTeX):
 *   BF = \left(0.199 \cdot D^{2} - 0.642 \cdot D\right) \times \frac{L}{4}
 *
 * Where:
 *   D = small-end diameter inside bark (inches)
 *   L = log length (feet)
 *
 * This formula is applied per 4-foot section. For a 16' log, L/4 = 4 sections.
 * The taper allowance of 1/2-inch per 4-foot section is built into the constants.
 *
 * The polynomial 0.199·D² − 0.642·D was derived from empirical tally data
 * of actual sawn lumber output vs. log dimensions.
 *
 * @param diameter - Small-end diameter inside bark (inches). Minimum 4.
 * @param length   - Log length (feet).
 * @returns Estimated board feet (rounded to nearest integer).
 */
export const calculateInternational14 = (diameter: number, length: number): number => {
  if (diameter < 4) return 0;
  const footage = (0.199 * Math.pow(diameter, 2) - 0.642 * diameter) * (length / 4);
  return Math.round(footage);
};

/**
 * Surface Measure (SM) for Sawn Lumber
 *
 * SM is the standard unit used in the NHLA grading system to measure
 * the face area of a board independent of its thickness.
 *
 * Formula:
 *   SM = (Width_inches × Length_feet) / 12
 *
 * Example: A board 6" wide and 10' long → SM = (6 × 10) / 12 = 5
 *
 * @param widthInches  - Board width in inches.
 * @param lengthFeet   - Board length in feet.
 * @returns Surface Measure (unrounded).
 */
export const calculateSurfaceMeasure = (widthInches: number, lengthFeet: number): number => {
  return (widthInches * lengthFeet) / 12;
};

/**
 * Thickness Multiplier
 *
 * Converts a fractional thickness string (e.g., "4/4", "8/4") into
 * a numeric multiplier for Board Feet calculation.
 *
 * Examples:
 *   "4/4" → 1.0
 *   "5/4" → 1.25
 *   "6/4" → 1.5
 *   "8/4" → 2.0
 *
 * @param thickness - Fractional thickness string.
 * @returns Numeric multiplier.
 */
export const parseThicknessMultiplier = (thickness: string): number => {
  if (!thickness) return 1;
  const cleaned = thickness.replace('"', '');
  const parts = cleaned.split('/');
  if (parts.length === 2) {
    const num = parseInt(parts[0]);
    const den = parseInt(parts[1]);
    if (!isNaN(num) && !isNaN(den) && den !== 0) return num / den;
  }
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 1 : parsed;
};

/**
 * Board Feet (BF)
 *
 * BF = SM × Thickness Multiplier
 *
 * This is the final market unit used for pricing lumber.
 *
 * @param surfaceMeasure - The SM value.
 * @param thickness      - Fractional thickness string (e.g., "4/4").
 * @returns Board feet (unrounded).
 */
export const calculateBoardFeet = (surfaceMeasure: number, thickness: string): number => {
  return surfaceMeasure * parseThicknessMultiplier(thickness);
};

/**
 * Block Tally (Pack Volume Estimation)
 *
 * Used by the Packet Station to estimate the total Board Feet in a
 * stacked pack of lumber. This is the "quick tally" method used by
 * tally men when lumber is bundled with stickers between courses.
 *
 * Formula:
 *   BF = (Pack_Width_in × Length_ft × Thickness_multiplier / 12) × Course_Count × Efficiency
 *
 * Where:
 *   Pack_Width_in  = Width of the stacker/pack in inches (default: 42")
 *   Length_ft       = Board length in feet
 *   Thickness       = Fractional thickness string (e.g., "4/4")
 *   Course_Count    = Number of courses (layers) in the pack
 *   Efficiency      = Stacking efficiency factor (0-1, accounts for gaps and air space)
 *                     Industry standard: 0.92 (tight pack), 0.85 (loose/rough green).
 *
 * @param packWidthInches  - Width of the pack/stacker in inches (default 42).
 * @param lengthFeet       - Board length in feet.
 * @param thickness        - Fractional thickness string (e.g., "4/4").
 * @param courseCount      - Number of courses (layers) in the pack.
 * @param efficiency       - Stacking efficiency (0-1). Default 0.92.
 * @returns Estimated board feet in the pack (rounded to nearest integer).
 */
export const calculateBlockTally = (
  packWidthInches: number,
  lengthFeet: number,
  thickness: string,
  courseCount: number,
  efficiency: number = 0.92
): number => {
  const thickMult = parseThicknessMultiplier(thickness);
  const bf = (packWidthInches * lengthFeet * thickMult / 12) * courseCount * efficiency;
  return Math.round(bf);
};

/** Default stacker width in inches — configurable per-mill via mill_settings */
export const DEFAULT_STACKER_WIDTH = 42;

/** Default bundle efficiency factor — configurable per-mill via mill_settings */
export const DEFAULT_BUNDLE_EFFICIENCY = 0.92;
