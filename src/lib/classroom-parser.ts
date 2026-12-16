export interface ClassroomEntry {
  name: string;
  number: string;
}

export const CLASSROOMS: readonly ClassroomEntry[] = [
  { name: "Agora", number: "3.028" },
  { name: "Alastalo", number: "1.035" },
  { name: "Alfa", number: "3.043" },
  { name: "Ateljee", number: "2.099" },
  { name: "Audio", number: "3.017" },
  { name: "Avignon", number: "2.008" },
  { name: "Beeta", number: "3.044" },
  { name: "Blå tornet", number: "3.003" },
  { name: "Canterbury", number: "2.012" },
  { name: "Delta", number: "3.046" },
  { name: "Dilemma", number: "3.035" },
  { name: "Galleria", number: "2.102" },
  { name: "Gamma", number: "3.045" },
  { name: "Ibérico", number: "3.009" },
  { name: "Intervalli", number: "2.029" },
  { name: "Kaarna-sali", number: "1.163" },
  { name: "Kalmar", number: "3.011" },
  { name: "Konsensus", number: "1.093" },
  { name: "Kosmos", number: "2.064" },
  { name: "Kvantti", number: "2.059" },
  { name: "Liikuntasali", number: "1.144" },
  { name: "Limerick", number: "2.010" },
  { name: "Lingva", number: "3.026" },
  { name: "Metropolis", number: "2.046" },
  { name: "Mooli", number: "2.062" },
  { name: "Niskavuori", number: "1.034" },
  { name: "Okulaari", number: "1.050" },
  { name: "Olaus Magnus", number: "2.038" },
  { name: "Pentinkulma", number: "1.036" },
  { name: "Pii", number: "3.049" },
  { name: "Pipetti", number: "2.054" },
  { name: "Porthan", number: "2.039" },
  { name: "Prosessi", number: "1.042" },
  { name: "Psyyke", number: "3.027" },
  { name: "Putkinotko", number: "1.033" },
  { name: "Religio", number: "3.029" },
  { name: "Reseptori", number: "1.052" },
  { name: "Roma", number: "2.015" },
  { name: "Schauplatz", number: "3.008" },
  { name: "Sherwood", number: "2.011" },
  { name: "Sigtuna", number: "3.010" },
  { name: "Solu", number: "1.054" },
  { name: "Spektri", number: "2.057" },
  { name: "Stonehenge", number: "2.009" },
  { name: "Synergia", number: "2.083" },
  { name: "Tacitus", number: "2.036" },
  { name: "Tekla Hultin", number: "2.037" },
  { name: "Uppsala", number: "3.012" },
  { name: "Vega", number: "1.056" },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBoundaryRegex(term: string): RegExp {
  const escaped = escapeRegExp(term);
  // Use Unicode-aware letter/digit boundaries so names with å/ä/ö/é or hyphens don't break.
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
}

interface CompiledClassroom {
  label: string;
  nameRegex: RegExp;
  numberRegex: RegExp;
}

const COMPILED_CLASSROOMS: CompiledClassroom[] = CLASSROOMS.map((entry) => ({
  label: `${entry.name} ${entry.number}`,
  nameRegex: buildBoundaryRegex(entry.name),
  numberRegex: buildBoundaryRegex(entry.number),
}));

/**
 * Extracts all matching classroom labels from an event description,
 * ordered by their first appearance in the text.
 */
export function extractClassroomLocations(
  description: string | null | undefined
): string[] {
  if (!description) return [];

  const matches: Array<{ label: string; index: number }> = [];

  for (const classroom of COMPILED_CLASSROOMS) {
    const nameMatch = classroom.nameRegex.exec(description);
    const numberMatch = classroom.numberRegex.exec(description);

    let firstIndex: number | null = null;
    if (nameMatch && numberMatch) {
      firstIndex = Math.min(nameMatch.index, numberMatch.index);
    } else if (nameMatch) {
      firstIndex = nameMatch.index;
    } else if (numberMatch) {
      firstIndex = numberMatch.index;
    }

    if (firstIndex !== null) {
      matches.push({ label: classroom.label, index: firstIndex });
    }
  }

  matches.sort((a, b) => a.index - b.index);
  return matches.map((m) => m.label);
}

/**
 * Extracts classroom location(s) from an event description.
 * Returns `"<Name> <Number>"` for a single match, `"<Name> <Number> (+<N> muuta)"`
 * for multiple distinct classrooms (where N is the remaining count), or `null` when none match.
 */
export function extractClassroomLocation(
  description: string | null | undefined
): string | null {
  const labels = extractClassroomLocations(description);
  if (labels.length === 0) return null;

  const firstLabel = labels[0];
  return labels.length > 1
    ? `${firstLabel} (+${labels.length - 1} muuta)`
    : firstLabel;
}
