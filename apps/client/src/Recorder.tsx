import { useEffect, useRef, useState } from "react";
import { transcribe } from "./api";

export const canRecord = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Start on tap, show level and time, then Stop (turn into text) or Discard. Recording never sends an answer. */
export function Recorder({ onText, onError }: { onText: (t: string) => void; onError: (m: string) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const keep = useRef(false);
  const stopMeter = useRef<() => void>(() => {});

  // Leaving the screen discards the recording and releases the microphone.
  useEffect(() => () => { keep.current = false; if (rec.current?.state === "recording") rec.current.stop(); }, []);

  function meter(stream: MediaStream) {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    let frame = 0;
    let audio: AudioContext | undefined;
    if (typeof AudioContext !== "undefined") {
      audio = new AudioContext();
      const analyser = audio.createAnalyser();
      audio.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        setLevel(Math.min(1, Math.max(...data.map((v) => Math.abs(v - 128))) / 64));
        frame = requestAnimationFrame(tick);
      };
      tick();
    }
    stopMeter.current = () => { clearInterval(timer); cancelAnimationFrame(frame); void audio?.close(); };
  }

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        stopMeter.current();
        if (!keep.current) return setState("idle");
        setState("working");
        try {
          const text = await transcribe(new Blob(chunks, { type: r.mimeType }));
          if (text) onText(text);
          else onError("Nothing was heard. Record again or type.");
        } catch {
          onError("That could not be turned into text. Record again or type. What you wrote is still here.");
        }
        setState("idle");
      };
      rec.current = r;
      keep.current = true;
      setSeconds(0);
      setState("recording");
      r.start();
      meter(stream);
    } catch {
      onError("The microphone is not available. You can type instead.");
    }
  }
  const stop = (use: boolean) => { keep.current = use; rec.current?.stop(); };

  if (state === "working") return <p role="status" className="muted">Turning your recording into text…</p>;
  if (state === "recording") {
    return (
      <div className="recorder row" role="group" aria-label="Recording">
        <meter aria-label="Sound level" min={0} max={1} value={level} />
        <span>{clock(seconds)}</span>
        <button className="primary" onClick={() => stop(true)}>Stop</button>
        <button onClick={() => stop(false)}>Discard</button>
      </div>
    );
  }
  return (
    <div className="recorder row">
      <button aria-label="Record an answer" onClick={start}><span aria-hidden="true">🎙</span> Record</button>
      <span className="muted">Stop turns it into text and deletes the audio. Nothing reaches Compass until you press Send.</span>
    </div>
  );
}
