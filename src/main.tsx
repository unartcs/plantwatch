import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Factory, TriangleAlert } from "lucide-react";
import "@fontsource/ibm-plex-mono/400.css";
import "./style.css";
import { machines, sample } from "../model";
import { useWorkspace } from "./api";

type Frame = { time: number; values: number[][] };
const metrics = ["Temperature", "Vibration", "Pressure"],
  units = ["°C", "mm/s", "bar"];
function useStream(enabled: boolean) {
  const [frames, set] = useState<Frame[]>([]);
  const [live, status] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let ws: WebSocket,
      retry: number,
      timer: number,
      stop = false;
    function connect() {
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/api/live",
      );
      ws.onopen = () => {
        ws.send("tick");
        timer = window.setInterval(() => {
          if (!document.hidden && ws.readyState === 1) ws.send("tick");
        }, 2000);
      };
      ws.onmessage = (e) => {
        const frame: Frame = JSON.parse(e.data);
        status(true);
        set((prev) => [
          ...(prev.length
            ? prev.filter((f) => frame.time - f.time < 120000)
            : Array.from({ length: 60 }, (_, j) => {
                const time = frame.time - (60 - j) * 2000;
                return {
                  time,
                  values: machines.map((_, i) =>
                    sample(i, time, frame.values[i][1] > 5 && j >= 42),
                  ),
                };
              })),
          frame,
        ]);
      };
      ws.onclose = () => {
        clearInterval(timer);
        status(false);
        if (!stop) retry = window.setTimeout(connect, 3000);
      };
    }
    connect();
    return () => {
      stop = true;
      clearTimeout(retry);
      clearInterval(timer);
      ws.close();
    };
  }, [enabled]);
  return { frames, live };
}
function App() {
  const { data, send, busy, error } = useWorkspace();
  const { frames, live } = useStream(!!data);
  const [id, choose] = useState(2),
    [metric, view] = useState(0),
    [filter, limit] = useState(false);
  const [note, write] = useState("");
  const frame = frames.at(-1);
  if (!data)
    return (
      <main>
        {error ? (
          <button onClick={() => send()}>Retry</button>
        ) : (
          "Opening line…"
        )}
      </main>
    );
  const alarm = data.faults.includes(id);
  const readings = frame?.values[id] ?? sample(id, Date.now(), alarm);
  const range = [110, 9, 10][metric];
  const points = frames
    .map((f) =>
      [
        600 - (frame!.time - f.time) / 200,
        180 - (f.values[id][metric] * 180) / range,
      ].join(","),
    )
    .join(" ");
  const notes = data.notes.filter((n) => n.machine === id);
  return (
    <>
      <header>
        <b>
          <Factory /> PlantWatch
        </b>
        <span>Odense / Line 04</span>
        <small>{live ? "● Online" : "Connecting…"} · Simulator</small>
      </header>
      <main>
        <aside>
          <section>
            <h2>Equipment</h2>
            <button aria-pressed={filter} onClick={() => limit(!filter)}>
              {filter
                ? "Show all"
                : data.faults.length +
                  (data.faults.length === 1 ? " alert" : " alerts")}
            </button>
          </section>
          {machines.map((m, i) =>
            filter && !data.faults.includes(i) ? null : (
              <button
                key={m}
                aria-pressed={id === i}
                onClick={() => {
                  choose(i);
                  write("");
                }}
              >
                <small>M0{i + 1}</small>
                {m}
                {data.faults.includes(i) ? (
                  <TriangleAlert color="#ffac59" size={17} />
                ) : (
                  <i />
                )}
              </button>
            ),
          )}
          {filter && !data.faults.length && <p>No open alerts</p>}
        </aside>
        <article>
          <section>
            <div>
              <small>Machine 0{id + 1}</small>
              <h1>{machines[id]}</h1>
            </div>
            <button
              disabled={busy}
              onClick={() => send({ type: "fault", machine: id })}
            >
              {alarm ? "Clear fault" : "Simulate fault"}
            </button>
          </section>
          {error && <p role="alert">Update failed. Try again.</p>}
          {alarm && (
            <p role="alert">High vibration · Inspect bearing alignment</p>
          )}
          <div className="metrics">
            {metrics.map((m, i) => (
              <button
                key={m}
                aria-pressed={i === metric}
                onClick={() => view(i)}
              >
                {m}
                <strong>
                  {readings[i].toFixed(1)} <small>{units[i]}</small>
                </strong>
              </button>
            ))}
          </div>
          <figure>
            <section>
              {metrics[metric]} · {units[metric]}
              <small>2 min · simulated</small>
            </section>
            <svg
              viewBox="0 0 640 205"
              width="100%"
              aria-label={metrics[metric] + " trend"}
              role="img"
            >
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={i}>
                  <line
                    x1="35"
                    y1={10 + i * 45}
                    x2="635"
                    y2={10 + i * 45}
                    stroke="#354242"
                  />
                  <text y={15 + i * 45} fill="#91aba7" fontSize="11">
                    {((range * (4 - i)) / 4).toFixed(1)}
                  </text>
                </g>
              ))}
              <polyline
                transform="translate(35 10)"
                points={points}
                fill="none"
                stroke={alarm ? "#ffb763" : "#66edcb"}
                strokeWidth="2.5"
              />
            </svg>
            <section>
              <small>−120s</small>
              <small>−60s</small>
              <small>
                {frame
                  ? new Date(frame.time).toLocaleTimeString()
                  : "Waiting for stream"}
              </small>
            </section>
          </figure>
          <h2>Maintenance log</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await send({ machine: id, type: "note", note })) write("");
            }}
          >
            <input
              aria-label="Maintenance note"
              maxLength={180}
              placeholder="Record inspection or repair"
              value={note}
              onChange={(e) => write(e.target.value)}
            />
            <button disabled={!note.trim() || busy}>Add note</button>
          </form>
          {!notes.length && <p>No work recorded for this machine.</p>}
          {notes.map((n) => (
            <section key={n.time}>
              <p>{n.note}</p>
              <small>{new Date(n.time).toLocaleString()}</small>
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
