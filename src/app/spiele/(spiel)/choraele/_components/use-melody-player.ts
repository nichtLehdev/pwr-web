"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  gainForVolume,
  loadVolume,
  VOLUME_CHANGED_EVENT,
} from "../../../_lib/volume";
import { frequency, type Tone } from "../_lib/playback";

const OUTPUT_GAIN = 0.16;

/** Spielt eine Melodie mit weichem, blechähnlichem Klang ohne Klangdateien. */
export function useMelodyPlayer() {
  const contextRef = useRef<AudioContext | null>(null);
  const outputRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const frameRef = useRef(0);
  /** Zählt jeden Start und Stopp; ein überholter Start darf nicht mehr klingen. */
  const turnRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  /** Stelle der gerade klingenden Note. */
  const [activeNote, setActiveNote] = useState<number | null>(null);

  const stop = useCallback(() => {
    turnRef.current++;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    cancelAnimationFrame(frameRef.current);
    setActiveNote(null);
    // Den Ausgang trennen bringt alle geplanten Töne zugleich zum Schweigen.
    outputRef.current?.disconnect();
    outputRef.current = null;
    setPlaying(false);
  }, []);

  /** Direkt im Tippen aufrufen: Nach dem Warten aufs Netz gäbe Safari den Ton nicht mehr frei. */
  const unlock = useCallback(() => {
    if (typeof window.AudioContext === "undefined") return;
    const ctx = (contextRef.current ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume();
  }, []);

  const play = useCallback(
    async (tones: Tone[], octaveDown = false) => {
      stop();
      if (typeof window.AudioContext === "undefined") return;
      const ctx = (contextRef.current ??= new AudioContext());
      const turn = turnRef.current;
      if (ctx.state === "suspended") await ctx.resume();
      if (turn !== turnRef.current) return;

      const output = ctx.createGain();
      output.gain.value = OUTPUT_GAIN * gainForVolume(loadVolume());
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = octaveDown ? 1100 : 1700;
      output.connect(filter);
      filter.connect(ctx.destination);
      outputRef.current = output;

      const begin = ctx.currentTime + 0.08;
      for (const tone of tones) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = frequency(tone.key) / (octaveDown ? 2 : 1);
        const envelope = ctx.createGain();
        const start = begin + tone.start;
        const end = start + tone.duration * 0.94;
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(1, start + 0.03);
        envelope.gain.setValueAtTime(0.85, Math.max(start + 0.03, end - 0.06));
        envelope.gain.linearRampToValueAtTime(0, end);
        osc.connect(envelope);
        envelope.connect(output);
        osc.start(start);
        osc.stop(end + 0.02);
      }

      setPlaying(true);
      const follow = () => {
        const now = ctx.currentTime - begin;
        const sounding = tones.filter((tone) => tone.start <= now).at(-1);
        setActiveNote(sounding?.note ?? null);
        frameRef.current = requestAnimationFrame(follow);
      };
      frameRef.current = requestAnimationFrame(follow);
      const last = tones.at(-1);
      const seconds = last ? last.start + last.duration + 0.2 : 0;
      timerRef.current = window.setTimeout(stop, seconds * 1000);
    },
    [stop],
  );

  // Der Regler wirkt sofort, auch mitten in der Melodie.
  useEffect(() => {
    const onVolume = (event: Event) => {
      const volume = (event as CustomEvent<number>).detail;
      if (outputRef.current && contextRef.current) {
        outputRef.current.gain.setTargetAtTime(
          OUTPUT_GAIN * gainForVolume(volume),
          contextRef.current.currentTime,
          0.02,
        );
      }
    };
    window.addEventListener(VOLUME_CHANGED_EVENT, onVolume);
    return () => window.removeEventListener(VOLUME_CHANGED_EVENT, onVolume);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      cancelAnimationFrame(frameRef.current);
      void contextRef.current?.close();
      contextRef.current = null;
    },
    [],
  );

  return { playing, activeNote, play, stop, unlock };
}
