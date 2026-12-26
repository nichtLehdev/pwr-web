"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  Accidental,
  BarlineType,
  Beam,
  Dot,
  Formatter,
  Fraction,
  Renderer,
  RendererBackends,
  Stave,
  StaveNote,
  StaveTie,
  Voice,
  VoiceMode,
  VoltaType,
} from "vexflow/bravura";
import { useTheme } from "@/app/_components/general/theme-provider";
import { notationColors } from "../../../_lib/notation-theme";
import { ensureVexFlowFonts } from "../../../_lib/vexflow-compact";
import type { Clef, MelodyBar, MelodyNote } from "../_lib/types";

export type MelodyStaffProps = {
  /** Neues Lied: alle Noten treten auf; sonst nur die neuen Takte. */
  songId: string;
  bars: MelodyBar[];
  musicKey: string;
  time: string;
  clef: Clef;
  /** Ganzes Lied: Schlussstrich am Ende, etwas kleinere Noten. */
  complete?: boolean;
  /** Stelle der Note, die gerade klingt. */
  activeNote?: number | null;
};

const ROW_HEIGHT = 104;
const MARGIN = 4;
/** Abstand zwischen zwei auftretenden Noten; ein ganzes Lied braucht höchstens `ENTRANCE_MS`. */
const NOTE_STEP_MS = 70;
const ENTRANCE_MS = 1300;

const NOTE_NAMES: Record<string, string> = {
  c: "C",
  d: "D",
  e: "E",
  f: "F",
  g: "G",
  a: "A",
  b: "H",
  "f#": "Fis",
  "c#": "Cis",
  "g#": "Gis",
  "d#": "Dis",
  "a#": "Ais",
  bb: "B",
  eb: "Es",
  ab: "As",
  db: "Des",
  gb: "Ges",
};
const DURATION_NAMES: Record<string, string> = {
  w: "Ganze",
  h: "Halbe",
  q: "Viertel",
  "8": "Achtel",
  "16": "Sechzehntel",
};

/** Noten als Text für Vorleseprogramme. */
export function describeBars(bars: MelodyBar[]): string {
  return bars
    .map((bar) =>
      bar.notes
        .map((note) => {
          const name = note.key
            ? (NOTE_NAMES[note.key.split("/")[0]!] ?? note.key)
            : "Pause";
          return `${name} ${note.dotted ? "punktierte " : ""}${DURATION_NAMES[note.duration]}`;
        })
        .join(", "),
    )
    .join(" | ");
}

/** Im Bassschlüssel klingt die Melodie eine Oktave tiefer. */
function forClef(key: string, clef: Clef): string {
  if (clef === "treble") return key;
  const [name, octave] = key.split("/");
  return `${name}/${Number(octave) - 1}`;
}

function barWidth(bar: MelodyBar): number {
  const notes = bar.notes.reduce((sum, n) => sum + 20 + n.beats * 9, 0);
  return notes + 16 + (bar.time ? 26 : 0) + (bar.repeatBegin ? 18 : 0);
}

/** Verteilt die Takte auf Zeilen, die in die Breite passen. */
function layoutRows(bars: MelodyBar[], width: number, headWidth: number) {
  const rows: { bars: MelodyBar[]; used: number }[] = [];
  for (const bar of bars) {
    const needed = barWidth(bar);
    const row = rows.at(-1);
    if (row && row.used + needed <= width) {
      row.bars.push(bar);
      row.used += needed;
    } else {
      rows.push({ bars: [bar], used: headWidth + needed });
    }
  }
  return rows;
}

function staveNote(note: MelodyNote, clef: Clef): StaveNote {
  const rest = note.key === null;
  const result = new StaveNote({
    keys: [
      note.key ? forClef(note.key, clef) : clef === "bass" ? "d/3" : "b/4",
    ],
    duration: `${note.duration}${rest ? "r" : ""}`,
    dots: note.dotted ? 1 : 0,
    clef,
    autoStem: !rest,
  });
  if (note.dotted) Dot.buildAndAttach([result], { all: true });
  return result;
}

export function MelodyStaff({
  songId,
  bars,
  musicKey,
  time,
  clef,
  complete = false,
  activeNote = null,
}: MelodyStaffProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const noteElements = useRef<(SVGElement | undefined)[]>([]);
  const entrance = useRef<{
    songId: string;
    bars: MelodyBar[];
    /** Ab diesem Takt treten Noten auf. */
    from: number;
    until: number;
  } | null>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  const draw = useCallback(async () => {
    await ensureVexFlowFonts();
    const el = containerRef.current;
    if (!el) return;

    const previous = entrance.current;
    if (previous?.bars !== bars) {
      const known = previous?.songId === songId ? previous.bars.length : 0;
      entrance.current = {
        songId,
        bars,
        from: known < bars.length ? known : Infinity,
        until: performance.now() + ENTRANCE_MS,
      };
    }
    // Neu zeichnen wegen Breite oder Farbe soll den Auftritt nicht wiederholen.
    const { from, until } = entrance.current!;
    const animateFrom = performance.now() < until ? from : Infinity;
    const newNotes = bars
      .slice(from)
      .reduce((sum, bar) => sum + bar.notes.length, 0);
    const step = Math.min(NOTE_STEP_MS, ENTRANCE_MS / Math.max(1, newNotes));
    let entered = 0;
    let barNumber = 0;
    noteElements.current = [];

    const boxWidth = Math.max(240, el.clientWidth);
    const wide = boxWidth >= 640;
    const scale = complete ? (wide ? 1.05 : 0.8) : wide ? 1.35 : 0.95;
    const width = boxWidth / scale;
    const colors = notationColors(dark);
    const rows = layoutRows(bars, width - MARGIN * 2, 100);

    el.innerHTML = "";
    const renderer = new Renderer(el, RendererBackends.SVG);
    renderer.resize(boxWidth, rows.length * ROW_HEIGHT * scale);
    const ctx = renderer.getContext();
    ctx.scale(scale, scale);
    ctx.setFillStyle(colors.stave);
    ctx.setStrokeStyle(colors.stave);

    let currentTime = time;
    let tieFrom: { note: StaveNote; row: number } | null = null;
    const drawTie = (first?: StaveNote, last?: StaveNote) =>
      new StaveTie({
        firstNote: first,
        lastNote: last,
        firstIndexes: [0],
        lastIndexes: [0],
      })
        .setContext(ctx)
        .draw();

    rows.forEach((row, rowIndex) => {
      const lastRow = rowIndex === rows.length - 1;
      const full = width - MARGIN * 2;
      // Eine kurze letzte Zeile bleibt kurz, statt auf volle Breite zu dehnen.
      const target =
        lastRow && row.used < full * 0.75
          ? Math.min(full, row.used * 1.2)
          : full;
      const stretch = target / row.used;
      let x = MARGIN;

      row.bars.forEach((bar, barIndex) => {
        const firstInRow = barIndex === 0;
        const lastBar = lastRow && barIndex === row.bars.length - 1;
        const barW = (barWidth(bar) + (firstInRow ? 100 : 0)) * stretch;
        const enters = barNumber++ >= animateFrom;
        const group = ctx.openGroup("takt") as SVGGElement;
        const stave = new Stave(x, rowIndex * ROW_HEIGHT - 6, barW);

        if (bar.time) currentTime = bar.time;
        if (firstInRow) stave.addClef(clef).addKeySignature(musicKey);
        if ((firstInRow && rowIndex === 0) || bar.time) {
          stave.addTimeSignature(currentTime);
        }
        if (bar.volta) {
          stave.setVoltaType(
            bar.volta === "1" ? VoltaType.BEGIN_END : VoltaType.BEGIN,
            `${bar.volta}.`,
            30,
          );
        }
        if (bar.repeatBegin) stave.setBegBarType(BarlineType.REPEAT_BEGIN);
        else if (!firstInRow) stave.setBegBarType(BarlineType.NONE);
        stave.setEndBarType(
          bar.repeatEnd
            ? BarlineType.REPEAT_END
            : bar.fine === "end"
              ? BarlineType.END
              : bar.doubleBar || bar.daCapo
                ? BarlineType.DOUBLE
                : bar.openEnd
                  ? BarlineType.NONE
                  : lastBar && complete
                    ? BarlineType.END
                    : BarlineType.SINGLE,
        );
        stave.setContext(ctx).draw();
        const staveParts = group.childElementCount;

        const notes = bar.notes.map((note) => staveNote(note, clef));
        for (const note of notes) {
          note.setStyle({ fillStyle: colors.note, strokeStyle: colors.note });
        }
        const voice = new Voice({ numBeats: 4, beatValue: 4 })
          .setMode(VoiceMode.SOFT)
          .addTickables(notes);
        Accidental.applyAccidentals([voice], musicKey);

        // Kein Balken über ein Atemzeichen hinweg.
        const beams: Beam[] = [];
        let run: StaveNote[] = [];
        const closeRun = () => {
          beams.push(
            ...Beam.generateBeams(
              run,
              currentTime === "6/8" ? { groups: [new Fraction(3, 8)] } : {},
            ),
          );
          run = [];
        };
        bar.notes.forEach((note, i) => {
          run.push(notes[i]!);
          if (note.breath) closeRun();
        });
        closeRun();

        new Formatter().joinVoices([voice]).formatToStave([voice], stave);
        voice.draw(ctx, stave);
        for (const beam of beams) {
          beam.setStyle({ fillStyle: colors.note, strokeStyle: colors.note });
          beam.setContext(ctx).draw();
        }

        const top = stave.getYForLine(0);
        const right = stave.getX() + stave.getWidth();
        bar.notes.forEach((note, i) => {
          const drawn = notes[i]!;
          if (tieFrom) {
            if (tieFrom.row === rowIndex) drawTie(tieFrom.note, drawn);
            else {
              drawTie(tieFrom.note, undefined);
              drawTie(undefined, drawn);
            }
            tieFrom = null;
          }
          if (note.tie) tieFrom = { note: drawn, row: rowIndex };
          if (note.breath) {
            const from = drawn.getNoteHeadEndX();
            const next = notes[i + 1];
            const breathX = next
              ? (from + next.getNoteHeadBeginX()) / 2
              : Math.max(from + 10, right - 9);
            ctx.setLineWidth(1.5);
            ctx.beginPath();
            ctx.moveTo(breathX, top - 6);
            ctx.lineTo(breathX, top + 5);
            ctx.stroke();
            ctx.setLineWidth(1);
          }
        });

        const mark = bar.daCapo ? "D.C. al Fine" : bar.fine ? "Fine" : null;
        if (mark) {
          ctx.save();
          ctx.setFont("Academico", 11, "bold");
          ctx.fillText(
            mark,
            bar.fine === "inline"
              ? notes[0]!.getAbsoluteX()
              : right - (bar.daCapo ? 70 : 26),
            stave.getYForLine(4) + 28,
          );
          ctx.restore();
        }
        ctx.closeGroup();

        const elements = notes.map((note) => note.getSVGElement());
        noteElements.current.push(...elements);
        if (enters) {
          const parts = Array.from(group.children) as SVGElement[];
          const begin = entered * step;
          const end = begin + notes.length * step;
          parts.forEach((part, i) => {
            if (elements.includes(part)) return;
            part.classList.add("choral-einblenden");
            part.style.animationDelay = `${i < staveParts ? begin : end}ms`;
          });
          for (const element of elements) {
            element?.classList.add("choral-note");
            if (element) element.style.animationDelay = `${entered * step}ms`;
            entered += 1;
          }
        }
        x += barW;
      });
    });
  }, [bars, clef, complete, dark, musicKey, songId, time]);

  useEffect(() => {
    void draw();
  }, [draw]);

  useEffect(() => {
    if (activeNote === null) return;
    const element = noteElements.current[activeNote];
    element?.classList.add("choral-klingt");
    return () => element?.classList.remove("choral-klingt");
  }, [activeNote]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let lastWidth = el.clientWidth;
    let timer: number | null = null;
    const observer = new ResizeObserver(() => {
      // Nur die Breite zählt: Die Höhe setzt das Notenbild selbst.
      if (el.clientWidth === lastWidth) return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        lastWidth = el.clientWidth;
        void draw();
      }, 100);
    });
    observer.observe(el);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [draw]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Melodie im ${clef === "bass" ? "Bassschlüssel" : "Violinschlüssel"}, ${time}-Takt: ${describeBars(bars)}`}
      className="min-h-[104px] w-full overflow-hidden"
    />
  );
}
