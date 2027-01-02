/** Tonhöhen als MIDI-Nummern. Darunter geben Handylautsprecher die Töne schlecht wieder. */
export const LOWEST_MIDI = 55; // g
export const HIGHEST_MIDI = 79; // g''
/** Abstände zu benennen fällt in der Höhe schwerer als nur höher oder tiefer. */
export const HIGHEST_NAMING_MIDI = 76; // e''

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}
