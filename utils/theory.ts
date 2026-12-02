import { NoteName, NoteData, IntervalInfo, TuningDefinition } from '../types';

export const NOTES: NoteName[] = [
  NoteName.C, NoteName.CSharp, NoteName.D, NoteName.DSharp, NoteName.E, NoteName.F,
  NoteName.FSharp, NoteName.G, NoteName.GSharp, NoteName.A, NoteName.ASharp, NoteName.B
];

export const TUNINGS: Record<string, TuningDefinition> = {
  'standard': { id: 'standard', name: 'Estándar (E A D G B E)', offsets: [40, 45, 50, 55, 59, 64], stringCount: 6 },
  'drop-d': { id: 'drop-d', name: 'Drop D (D A D G B E)', offsets: [38, 45, 50, 55, 59, 64], stringCount: 6 },
  'eb-standard': { id: 'eb-standard', name: 'Eb Estándar (Eb Ab Db Gb Bb Eb)', offsets: [39, 44, 49, 54, 58, 63], stringCount: 6 },
  'd-standard': { id: 'd-standard', name: 'D Estándar (D G C F A D)', offsets: [38, 43, 48, 53, 57, 62], stringCount: 6 },
  'drop-c': { id: 'drop-c', name: 'Drop C (C G C F A D)', offsets: [36, 43, 48, 53, 57, 62], stringCount: 6 },
  'dadgad': { id: 'dadgad', name: 'DADGAD (D A D G A D)', offsets: [38, 45, 50, 55, 57, 62], stringCount: 6 },
  'open-g': { id: 'open-g', name: 'Open G (D G D G B D)', offsets: [38, 43, 50, 55, 59, 62], stringCount: 6 },
  'open-d': { id: 'open-d', name: 'Open D (D A D F# A D)', offsets: [38, 45, 50, 54, 57, 62], stringCount: 6 },
};

const FLATS_MAP: Record<string, string> = {
  [NoteName.CSharp]: "Db",
  [NoteName.DSharp]: "Eb",
  [NoteName.FSharp]: "Gb",
  [NoteName.GSharp]: "Ab",
  [NoteName.ASharp]: "Bb"
};

export const getNoteDisplay = (note: string, useFlats: boolean, specificAccidental?: 'b' | '#'): string => {
  const effectiveFlats = specificAccidental ? specificAccidental === 'b' : useFlats;
  if (effectiveFlats && FLATS_MAP[note]) return FLATS_MAP[note];
  return note;
};

export const getNoteAtPosition = (stringIndex: number, fret: number, tuningId: string = 'standard'): { note: NoteName, absolute: number, octave: number } => {
  const tuning = TUNINGS[tuningId] || TUNINGS['standard'];
  const safeIndex = Math.min(stringIndex, tuning.offsets.length - 1);
  const openStringAbsolute = tuning.offsets[safeIndex];

  const currentAbsolute = openStringAbsolute + fret;
  const noteIndex = currentAbsolute % 12;
  return {
    note: NOTES[noteIndex],
    absolute: currentAbsolute,
    octave: Math.floor(currentAbsolute / 12) - 1
  };
};

export const calculateInterval = (
  rootAbsolute: number,
  targetAbsolute: number,
  useFlats: boolean = false,
  specificAccidental?: 'b' | '#',
  options?: { hasMajor3?: boolean }
): IntervalInfo => {
  const diff = targetAbsolute - rootAbsolute;
  let semitones = diff % 12;
  if (semitones < 0) semitones += 12;

  const isCompound = diff > 12;
  const effectiveFlats = specificAccidental ? specificAccidental === 'b' : useFlats;

  let name = "";

  switch (semitones) {
    case 0: name = "F"; break; // Fundamental
    case 1: name = "b9"; break;
    case 2: name = isCompound ? "9" : "2"; break;
    case 3: name = "b3"; break;
    case 4: name = "3"; break;
    case 5: name = isCompound ? "11" : "4"; break;
    case 6:
      if (specificAccidental === '#') name = "#11";
      else if (effectiveFlats) name = "b5";
      else name = isCompound ? "#11" : "b5";
      break;
    case 7: name = "5"; break;
    case 8: name = effectiveFlats ? "b13" : "#5"; break;
    case 9: name = isCompound ? "13" : "6"; break;
    case 10: name = "b7"; break;
    case 11: name = "7"; break;
  }

  if (semitones === 3 && (options?.hasMajor3 || (specificAccidental === '#' && options?.hasMajor3 !== false && isCompound))) {
    name = "#9";
  }

  return { name, semitones, quality: "" };
};

export const getEnharmonicSuggestion = (root: NoteData, notes: NoteData[], useFlats: boolean): string | null => {
  if (notes.length < 2) return null;
  return null;
};

/**
 * Advanced Chord Detection Logic
 * Handles triads, 6/9, 7/9/11/13 extensions, sus2/sus4, alterations, and slash inversions.
 */
export const detectChordName = (root: NoteData | null | undefined, notes: NoteData[], useFlats: boolean = false): string | null => {
  if (notes.length < 1) return null;
  const sortedByPitch = [...notes].sort((a, b) =>
    a.absoluteSemitone !== b.absoluteSemitone
      ? a.absoluteSemitone - b.absoluteSemitone
      : a.stringIndex - b.stringIndex
  );
  const effRoot = root || sortedByPitch[0];
  if (notes.length === 1) return getNoteDisplay(effRoot.note, useFlats, effRoot.accidental);

  const intervals = new Set<number>();
  notes.forEach(n => {
    let diff = (n.absoluteSemitone - effRoot.absoluteSemitone) % 12;
    if (diff < 0) diff += 12;
    if (diff !== 0) intervals.add(diff);
  });

  const has = (i: number) => intervals.has(i);

  const hasb2 = has(1);
  const has2 = has(2);
  const hasb3 = has(3);
  const has3 = has(4);
  const has4 = has(5);
  const hasb5 = has(6);
  const has5 = has(7);
  const hasSharp5 = has(8);
  const has6 = has(9);
  const hasb7 = has(10);
  const has7 = has(11);

  const rootName = getNoteDisplay(effRoot.note, useFlats, effRoot.accidental);

  const isIntervalFlat = (semitone: number, defaultFlats: boolean) => {
    const note = notes.find(n => {
      let diff = (n.absoluteSemitone - effRoot.absoluteSemitone) % 12;
      if (diff < 0) diff += 12;
      return diff === semitone;
    });
    if (note && note.accidental === 'b') return true;
    if (note && note.accidental === '#') return false;
    return defaultFlats;
  };

  const treatSharp5AsFlat13 = hasSharp5 ? isIntervalFlat(8, useFlats) : false;

  const isMajor = has3;
  const isMinor = hasb3 && !has3;
  const isDim = hasb3 && !has3 && hasb5 && !has5;
  const isAug = has3 && hasSharp5 && !has5;
  const isSus4 = !has3 && !hasb3 && has4;
  const isSus2 = !has3 && !hasb3 && !has4 && has2;
  const isPower = has5 && !has3 && !hasb3 && !has2 && !has4 && !has6 && !hasb7 && !has7 && !hasb5 && !hasSharp5 && !hasb2;
  const noThirdWithFifth = has5 && !has3 && !hasb3 && !has2 && !has4;

  let quality = "";
  let extension = "";
  const altList: string[] = [];

  if (isPower) {
    quality = "5";
  } else if (isDim) {
    if (has7) {
      quality = has6 ? "dim7(Maj7)" : "dim(Maj7)";
    } else if (has6) {
      quality = "dim7";
    } else if (hasb7) {
      quality = has2 ? "m9" : has4 ? "m11" : "m7b5";
      if (has2 || has4) altList.push("b5");
    } else {
      quality = "dim";
    }
  } else if (isAug) {
    if (has7) {
      quality = has2 ? "Maj9" : "Maj7";
      altList.push("#5");
    } else if (hasb7) {
      if (treatSharp5AsFlat13) {
        quality = has2 ? "9" : "7";
        altList.push("b13");
      } else if (has2 || has4 || hasb2 || hasb5) {
        quality = has4 ? "11" : has2 ? "9" : "7";
        altList.push("#5");
      } else {
        quality = "+7";
      }
    } else {
      quality = "aug";
      if (has2) extension = "(add9)";
    }
  } else if (isSus4) {
    if (has7) {
      quality = has2 ? "Maj9sus4" : "Maj7sus4";
    } else if (hasb7) {
      quality = has2 ? "9sus4" : "7sus4";
    } else if (has6) {
      quality = "6sus4";
    } else {
      quality = has2 ? "sus4(add9)" : "sus4";
    }
  } else if (isSus2) {
    if (has7) {
      quality = "Maj7sus2";
    } else if (hasb7) {
      quality = "7sus2";
    } else if (has6) {
      quality = "6sus2";
    } else {
      quality = "sus2";
    }
  } else {
    quality = isMinor ? "m" : "";

    if (has7) {
      extension = "Maj7";
      if (has6) extension = "Maj13";
      else if (has4) extension = "Maj11";
      else if (has2) extension = "Maj9";
    } else if (hasb7) {
      extension = "7";
      if (has6) extension = "13";
      else if (has4) extension = "11";
      else if (has2) extension = "9";
    } else if (has6) {
      extension = has2 ? "6/9" : "6";
      if (has4) altList.push("add11");
    } else {
      if (has2 && has4) extension = "(add9,add11)";
      else if (has2) extension = isMinor ? "(add9)" : "add9";
      else if (has4) extension = isMinor ? "(add11)" : "add11";
    }

    if (noThirdWithFifth && (has7 || hasb7)) {
      altList.push("no3");
    }
  }

  // Alterations (deduplicated)
  const pushAlt = (a: string) => {
    if (!altList.includes(a)) altList.push(a);
  };

  if (hasb5 && !isDim) {
    if (has5) pushAlt("#11");
    else if (isIntervalFlat(6, useFlats)) pushAlt("b5");
    else if (has7 || hasb7 || has2) pushAlt("#11");
    else pushAlt("b5");
  }

  if (hasb2) pushAlt("b9");
  if (hasb3 && isMajor) pushAlt("#9");

  if (hasSharp5 && !isAug) {
    if (treatSharp5AsFlat13) pushAlt("b13");
    else pushAlt("#5");
  }

  const alterations = altList.length > 0 ? `(${altList.join(",")})` : "";

  const lowest = sortedByPitch[0];
  const bassPc = ((lowest.absoluteSemitone % 12) + 12) % 12;
  const rootPc = ((effRoot.absoluteSemitone % 12) + 12) % 12;
  const slash = bassPc !== rootPc ? `/${getNoteDisplay(lowest.note, useFlats, lowest.accidental)}` : "";

  return `${rootName}${quality}${extension}${alterations}${slash}`;
};

export const getGenericChordName = (chordName: string): string => {
  return chordName.replace(/^[A-G][#b]?/, "Ac. ");
};

export const playNotes = (notes: NoteData[]) => {
  if (notes.length === 0) return;
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const now = ctx.currentTime;
  const sortedNotes = [...notes].sort((a, b) => a.absoluteSemitone - b.absoluteSemitone);

  // Periodic wave for warm acoustic guitar timbre
  const n = 24;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  const harmonicWeights = [0, 1.0, 0.62, 0.40, 0.26, 0.17, 0.11, 0.07, 0.05];
  for (let h = 1; h < n; h++) {
    const sign = h % 2 === 0 ? -1 : 1;
    imag[h] = (h < harmonicWeights.length ? harmonicWeights[h] : 0.1 / h) * sign;
  }
  const guitarWave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

  // Master bus
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.9, now);
  masterGain.connect(ctx.destination);

  sortedNotes.forEach((n, i) => {
    const freq = 440 * Math.pow(2, (n.absoluteSemitone - 69) / 12);
    const startTime = now + (i * 0.045); // Natural strumming arpeggio
    const duration = 2.0;

    const osc = ctx.createOscillator();
    osc.setPeriodicWave(guitarWave);
    osc.frequency.setValueAtTime(freq, startTime);

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.setValueAtTime(210, startTime);
    bodyFilter.Q.setValueAtTime(1.3, startTime);
    bodyFilter.gain.setValueAtTime(3.0, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6500, Math.max(1800, freq * 6)), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.min(3200, Math.max(900, freq * 2.5)), startTime + 0.8);

    const gain = ctx.createGain();
    const peakVol = 0.22;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakVol, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(peakVol * 0.75, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(bodyFilter);
    bodyFilter.connect(gain);
    gain.connect(masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  });

  setTimeout(() => {
    try { ctx.close(); } catch {}
  }, 2800);
};

export const SCALE_TYPES: Record<string, { name: string, intervals: number[] }> = {
  'major': { name: 'Mayor', intervals: [0, 2, 4, 5, 7, 9, 11] },
  'minor': { name: 'Menor Natural', intervals: [0, 2, 3, 5, 7, 8, 10] },
  'pentatonic_major': { name: 'Pentatónica Mayor', intervals: [0, 2, 4, 7, 9] },
  'pentatonic_minor': { name: 'Pentatónica Menor', intervals: [0, 3, 5, 7, 10] },
  'blues': { name: 'Blues', intervals: [0, 3, 5, 6, 7, 10] },
  'dorian': { name: 'Dórico', intervals: [0, 2, 3, 5, 7, 9, 10] },
  'phrygian': { name: 'Frigio', intervals: [0, 1, 3, 5, 7, 8, 10] },
  'lydian': { name: 'Lidio', intervals: [0, 2, 4, 6, 7, 9, 11] },
  'mixolydian': { name: 'Mixolidio', intervals: [0, 2, 4, 5, 7, 9, 10] },
  'locrian': { name: 'Locrio', intervals: [0, 1, 3, 5, 6, 8, 10] },
  'harmonic_minor': { name: 'Menor Armónica', intervals: [0, 2, 3, 5, 7, 8, 11] },
  'melodic_minor': { name: 'Menor Melódica', intervals: [0, 2, 3, 5, 7, 9, 11] },
};

export const getScaleNotes = (rootAbsolute: number, scaleType: string): number[] => {
  const scale = SCALE_TYPES[scaleType];
  if (!scale) return [];
  return scale.intervals.map(interval => (rootAbsolute + interval) % 12);
};

export const getScaleNoteName = (rootNote: NoteData, noteAbsolute: number, scaleType: string, useFlatsOverride?: boolean): string => {
  const rootDisplay = getNoteDisplay(rootNote.note, rootNote.accidental === 'b', rootNote.accidental);
  const useFlats = useFlatsOverride !== undefined
    ? useFlatsOverride
    : (rootNote.accidental === 'b' || ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'].includes(rootDisplay) || (rootDisplay === 'C' && scaleType.includes('minor')));

  const noteIndex = ((noteAbsolute % 12) + 12) % 12;
  const noteName = NOTES[noteIndex];

  return getNoteDisplay(noteName, useFlats);
};