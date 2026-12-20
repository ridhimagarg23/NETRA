
import React, { useEffect, useState } from "react";
import netraLogo from "./assets/netra-logo.png";
import { NavLink, Routes, Route, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Folder,
  Video,
  ScanSearch,
  Route as RouteIcon,
  Archive,
  Settings,
  Camera,
  Bell,
  Search,
  Plus,
  ArrowDownToLine,
  Upload,
  ShieldCheck,
  Clock3,
  FileText,
  MoreHorizontal,
  Menu,
  X,
} from "lucide-react";
const API = "http://localhost:8000";
async function get(path) {
  let r = await fetch(API + path);
  if (!r.ok) throw Error("API request failed");
  return r.json();
}
function Badge({ children, tone = "" }) {
  return <span className={"badge " + tone}>{children}</span>;
}
function Title({ eyebrow, title, desc, action }) {
  return (
    <div className="title">
      <div>
        <small>{eyebrow}</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}
function Panel({ title, children, extra }) {
  return (
    <section className="panel">
      <header>
        <b>{title}</b>
        {extra}
      </header>
      {children}
    </section>
  );
}
function Table({ heads, rows }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function App() {
  const [online, setOnline] = useState(false),
    [menu, setMenu] = useState(false);
  useEffect(() => {
    get("/api/health")
      .then(() => setOnline(true))
      .catch(() => setOnline(false));
    let t = setInterval(
      () =>
        get("/api/health")
          .then(() => setOnline(true))
          .catch(() => setOnline(false)),
      30000,
    );
    return () => clearInterval(t);
  }, []);
  const loc = useLocation(),
    names = {
      "/": "Overview",
      "/cases": "Case management",
      "/video": "Video analysis",
      "/candidates": "Candidate review",
      "/timeline": "Movement timeline",
      "/evidence": "Evidence register",
      "/settings": "Settings",
    };
  const links = [
    ["/", "Overview", LayoutDashboard],
    ["/cases", "Case management", Folder],
    ["/video", "Video analysis", Video],
    ["/candidates", "Candidate review", ScanSearch],
    ["/timeline", "Movement timeline", RouteIcon],
    ["/evidence", "Evidence register", Archive],
    ["/settings", "Settings", Settings],
  ];
  return (
    <div className="shell">
      <aside className={menu ? "side open" : "side"}>
        
<div className="brand">
  <img src={netraLogo} alt="NETRA" className="brand-logo" />
  <button className="close" onClick={() => setMenu(false)}>
    <X />
  </button>
</div>

        <div className="workspace">
          <ShieldCheck size={17} />
          <div>
            <b>Investigation unit</b>
            <small>DEMO WORKSPACE</small>
          </div>
        </div>
        <nav>
          {links.map(([to, label, Icon]) => (
            <NavLink
              end={to === "/"}
              to={to}
              key={to}
              onClick={() => setMenu(false)}
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidefoot">
          <div className="storage">
            LOCAL WORKSPACE
            <div>
              <i />
            </div>
            <small>Demonstration environment</small>
          </div>
          <b>DI　Demo Investigator</b>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <main>
        <div className="top">
          <button className="hamb" onClick={() => setMenu(true)}>
            <Menu />
          </button>
          <span>NETRA　/　{names[loc.pathname] || "Overview"}</span>
          <div className="topright">
            <div className="search">
              <Search size={14} />
              <input placeholder="Search records..." />
            </div>
            <span className="status">
              <i className={online ? "on" : ""} />
              {online ? "API connected" : "API offline"}
            </span>
            <Bell size={17} />
            <b className="avatar">DI</b>
          </div>
        </div>
        <div className="content">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/cases" element={<Cases />} />
            <Route path="/video" element={<VideoPage />} />
            <Route path="/candidates" element={<Candidates />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/evidence" element={<Evidence />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
          <footer>
            NETRA · Investigation workstation{" "}
            <span>
              Demonstration environment ·{" "}
              {new Date().toLocaleDateString("en-IN")}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
function Notice({ title, children }) {
  return (
    <div className="notice">
      <ShieldCheck size={18} />
      <div>
        <b>{title}</b>
        <span>{children}</span>
      </div>
      <Badge>DEMO</Badge>
    </div>
  );
}
  
const sampleFrames = [
  {
    id: "FR-182",
    time: "09:14:02",
    camera: "CAM-01",
    location: "North entrance",
    quality: "Good",
    image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=900&q=85"
  },
  {
    id: "FR-403",
    time: "09:16:41",
    camera: "CAM-03",
    location: "Pedestrian crossing",
    quality: "Moderate",
    image: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=900&q=85"
  },
  {
    id: "FR-915",
    time: "09:22:10",
    camera: "CAM-02",
    location: "Parking area",
    quality: "Low",
    image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=900&q=85"
  }
];

function Overview() {
  const [o, setO] = useState({});
  const [cases, setCases] = useState([]);
  const [cams, setCams] = useState([]);
  const [selectedFrame, setSelectedFrame] = useState(0);
  const [view, setView] = useState("frames");

  useEffect(() => {
    get("/api/overview").then(setO).catch((e) => console.error("NETRA API error:", e));
    get("/api/cases").then(setCases).catch((e) => console.error("NETRA API error:", e));
    get("/api/cameras").then(setCams).catch((e) => console.error("NETRA API error:", e));
  }, []);

  const frame = sampleFrames[selectedFrame];

  return (
    <>
      <Title
        eyebrow="INVESTIGATION WORKSPACE"
        title="Overview"
        desc="Review investigation activity, video sources and available evidence."
        action={
          <NavLink className="button" to="/cases">
            <Plus size={15} /> Create investigation
          </NavLink>
        }
      />

      <div className="overview-banner">
        <div>
          <span className="eyebrow">CURRENT WORKSPACE</span>
          <h2>Investigation desk</h2>
          <p>Case records, source footage and evidence requiring investigator review.</p>
        </div>
        <div className="banner-status">
          <span className="status-dot" />
          LOCAL WORKSPACE
        </div>
      </div>

      <div className="stats">
        {[
          ["Active investigations", o.active_cases, "Open case records", Folder],
          ["Total case records", o.total_cases, "Registered investigations", FileText],
          ["Available sources", o.available_cameras, "Configured cameras", Camera],
          ["Pending reviews", o.pending_reviews, "Items awaiting review", Clock3]
        ].map(([label, value, detail, Icon]) => (
          <div className="panel stat" key={label}>
            <span>{label}<Icon size={17} /></span>
            <strong>{value ?? "—"}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </div>

      <div className="evidence-layout">
        <section className="panel evidence-workspace">
          <header>
            <div>
              <b>Evidence workspace</b>
              <small>Illustrative sample imagery · Not extracted from CCTV</small>
            </div>
            <div className="view-switch">
              <button
                className={view === "frames" ? "selected" : ""}
                onClick={() => setView("frames")}
              >
                Frames
              </button>
              <button
                className={view === "timeline" ? "selected" : ""}
                onClick={() => setView("timeline")}
              >
                Timeline
              </button>
            </div>
          </header>

          {view === "frames" ? (
            <>
              <div className="frame-gallery">
                {sampleFrames.map((item, index) => (
                  <button
                    className={`frame-card ${selectedFrame === index ? "active" : ""}`}
                    key={item.id}
                    onClick={() => setSelectedFrame(index)}
                  >
                    <div className="frame-photo">
                      <img src={item.image} alt="Illustrative urban scene" />
                      <span className="frame-time">{item.time}</span>
                    </div>
                    <div className="frame-info">
                      <b>{item.id}</b>
                      <small>{item.camera} · {item.location}</small>
                      <Badge tone={item.quality === "Good" ? "green" : item.quality === "Low" ? "red" : "amber"}>
                        {item.quality} quality
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>

              <div className="selected-evidence">
                <div className="selected-image">
                  <img src={frame.image} alt="Selected illustrative evidence preview" />
                  <span className="frame-time">{frame.time}</span>
                  <span className="image-label">ILLUSTRATIVE PREVIEW</span>
                </div>
                <div className="selected-details">
                  <span className="eyebrow">SELECTED FRAME</span>
                  <h3>{frame.id}</h3>
                  <dl>
                    <div><dt>Timestamp</dt><dd>{frame.time}</dd></div>
                    <div><dt>Camera</dt><dd>{frame.camera}</dd></div>
                    <div><dt>Location</dt><dd>{frame.location}</dd></div>
                    <div><dt>Image quality</dt><dd>{frame.quality}</dd></div>
                    <div><dt>Source</dt><dd>Sample imagery</dd></div>
                  </dl>
                  <NavLink className="text-link" to="/video">
                    Open video analysis →
                  </NavLink>
                </div>
              </div>
            </>
          ) : (
            <div className="event-list">
              {sampleFrames.map((item, index) => (
                <button
                  className="event-row"
                  key={item.id}
                  onClick={() => {
                    setSelectedFrame(index);
                    setView("frames");
                  }}
                >
                  <span className="event-time">{item.time}</span>
                  <span className="event-marker" />
                  <span className="event-copy">
                    <b>{item.camera} · {item.location}</b>
                    <small>{item.id} · Illustrative observation</small>
                  </span>
                  <span className="event-arrow">›</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="panel case-side-panel">
          <header>
            <b>Investigation records</b>
            <NavLink to="/cases">View all →</NavLink>
          </header>
          <div className="case-list">
            {cases.length ? cases.slice(0, 5).map((item) => (
              <div className="case-row" key={item.id}>
                <div className="case-symbol"><Folder size={16} /></div>
                <div className="case-copy">
                  <b>{item.title}</b>
                  <small>{item.id} · {item.updated || "No activity date"}</small>
                </div>
                <Badge tone={item.status === "Completed" ? "green" : "teal"}>
                  {item.status}
                </Badge>
              </div>
            )) : (
              <p className="empty-state">No case records available from the API.</p>
            )}
          </div>

          <header><b>Configured video sources</b></header>
          <div className="source-list">
            {cams.slice(0, 5).map((camera) => (
              <div className="source-row" key={camera.id}>
                <Camera size={16} />
                <div>
                  <b>{camera.name}</b>
                  <small>{camera.id} · {camera.location}</small>
                </div>
                <Badge tone={camera.status === "Available" ? "green" : "red"}>
                  {camera.status}
                </Badge>
              </div>
            ))}
            {!cams.length && <p className="empty-state">No configured sources returned.</p>}
          </div>
        </section>
      </div>

      <div className="bottom-note">
        <ShieldCheck size={17} />
        <span>
          <b>Investigator review required</b>
          <small>Sample imagery and workspace records are for demonstration. No identity decision is made here.</small>
        </span>
      </div>
    </>
  );
}
function Cases() {
  const [rows, setRows] = useState([]),
    [show, setShow] = useState(false),
    [form, setForm] = useState({
      title: "",
      description: "",
      owner: "Demo Investigator",
      reference: "",
    }),
    [err, setErr] = useState("");
  const load = () =>
    get("/api/cases")
      .then(setRows)
      .catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, []);
  async function submit(e) {
    e.preventDefault();
    try {
      let r = await fetch(API + "/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!r.ok) throw Error((await r.json()).detail);
      setShow(false);
      setForm({ ...form, title: "", description: "", reference: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }
  return (
    <>
      <Title
        eyebrow="WORKSPACE / RECORDS"
        title="Case management"
        desc="Create and maintain investigation records and reference-profile links."
        action={
          <button className="button" onClick={() => setShow(true)}>
            <Plus size={15} /> Create case
          </button>
        }
      />
      <Panel title="Investigation records">
        <Table
          heads={["CASE ID", "CASE TITLE", "LAST ACTIVITY", "STATUS", "OWNER"]}
          rows={rows.map((c) => [
            <code>{c.id}</code>,
            c.title,
            c.updated,
            <Badge tone={c.status === "Completed" ? "green" : "teal"}>
              {c.status}
            </Badge>,
            c.owner,
          ])}
        />
      </Panel>
      {show && (
        <div className="modalback">
          <form className="modal" onSubmit={submit}>
            <h3>Create investigation case</h3>
            <label>
              Case title
              <input
                required
                minLength="3"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label>
              Assigned investigator
              <input
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
              />
            </label>
            <label>
              Reference profile ID
              <input
                value={form.reference}
                onChange={(e) =>
                  setForm({ ...form, reference: e.target.value })
                }
              />
            </label>
            {err && <p className="error">{err}</p>}
            <div className="actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>
              <button className="button">Create case</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}



function VideoPage() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [cases, setCases] = useState([]);
  const [cams, setCams] = useState([]);
  const [cid, setCid] = useState("NET-024");
  const [cam, setCam] = useState("CAM-01");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [evidenceFrames, setEvidenceFrames] = useState([]);
  const [framesLoading, setFramesLoading] = useState(false);
  const [framesError, setFramesError] = useState("");
  const [selectedTrackId, setSelectedTrackId] = useState("all");

  useEffect(() => {
    get("/api/cases").then(setCases).catch(console.error);
    get("/api/cameras").then(setCams).catch(console.error);
  }, []);

  useEffect(() => {
    if (file) {
      let u = URL.createObjectURL(file);
      setUrl(u);
      return () => URL.revokeObjectURL(u);
    }
  }, [file]);

  useEffect(() => {
    if (!analysis?.evidence_id) return;

    let cancelled = false;

    async function loadFrames() {
      setFramesLoading(true);
      setFramesError("");
      setEvidenceFrames([]);

      try {
        const response = await fetch(
          `${API}/api/evidence/frames?video=${encodeURIComponent(analysis.evidence_id)}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Could not load evidence frames.");
        }

        if (!cancelled) {
          setEvidenceFrames(data.frames || []);
        }
      } catch (error) {
        if (!cancelled) {
          setFramesError(error.message);
        }
      } finally {
        if (!cancelled) {
          setFramesLoading(false);
        }
      }
    }

    loadFrames();

    return () => {
      cancelled = true;
    };
  }, [analysis?.evidence_id]);

  async function upload() {
    if (!file) return;

    setBusy(true);
    setErr("");
    setMsg("");
    setAnalysis(null);
    setEvidenceFrames([]);
    setFramesError("");

    let f = new FormData();
    f.append("video", file);
    f.append("case_id", cid);
    f.append("camera_id", cam);

    try {
      let r = await fetch(API + "/api/analyze", {
        method: "POST",
        body: f
      });

      let d = await r.json();

      if (!r.ok) throw Error(d.detail || "Video analysis failed.");

      setAnalysis(d);
      setMsg(d.message);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const detections = analysis?.detections || [];

  const trackingSummary = analysis?.tracking_summary || (() => {
    const counts = {};

    detections.forEach((d) => {
      if (d.track_id != null) {
        counts[d.track_id] = (counts[d.track_id] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([id, count]) => ({
        track_id: Number(id),
        observations: count
      }))
      .sort((a, b) => a.track_id - b.track_id);
  })();

  const trackIds = trackingSummary.map((item) => item.track_id);
  const filteredDetections =
  selectedTrackId === "all"
    ? detections
    : detections.filter(
        (d) => String(d.track_id) === selectedTrackId
      );

const filteredEvidenceFrames =
  selectedTrackId === "all"
    ? evidenceFrames
    : evidenceFrames.filter((frame) =>
        detections.some(
          (d) =>
            d.frame_number === frame.frame_number &&
            String(d.track_id) === selectedTrackId
        )
      );
      const selectedTrackDetections = filteredDetections;

const selectedTrackDetails = {
  total: selectedTrackDetections.length,
  firstSeen: selectedTrackDetections[0]?.timestamp || "—",
  lastSeen:
    selectedTrackDetections[selectedTrackDetections.length - 1]?.timestamp || "—",
  averageConfidence: selectedTrackDetections.length
    ? (
        selectedTrackDetections.reduce(
          (sum, d) => sum + Number(d.confidence || 0),
          0
        ) / selectedTrackDetections.length
      ).toFixed(2)
    : "—",
};

  return (
    <>
      <Title
        eyebrow="WORKSPACE / VIDEO"
        title="Video analysis"
        desc="Process recorded footage, detect people and review tracking observations."
      />

      <Notice title="Person detection and tracking enabled">
        YOLO11s performs person detection and ByteTrack assigns temporary
        tracking IDs. All observations require investigator review.
      </Notice>

      <div className="videogrid">
        <Panel title="Footage viewer">
          <div className="player">
            {url ? (
              <video src={url} controls />
            ) : (
              <div>
                <Video size={36} />
                <b>No footage selected</b>
                <small>Select a local video file to preview it here.</small>
              </div>
            )}
          </div>

          <div className="uploadbox">
            <Upload />
            <b>Choose recorded footage</b>
            <small>MP4, MOV, AVI, MKV or WebM · max 500 MB</small>

            <label className="button secondary">
              Browse files
              <input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  setFile(e.target.files[0] || null);
                  setAnalysis(null);
                  setEvidenceFrames([]);
                  setMsg("");
                  setErr("");
                  setFramesError("");
                }}
              />
            </label>

            {file && (
              <small>
                {file.name} · {(file.size / 1048576).toFixed(1)} MB
              </small>
            )}
          </div>
        </Panel>

        <Panel title="Source details">
          <div className="form">
            <label>
              Investigation case
              <select value={cid} onChange={(e) => setCid(e.target.value)}>
                {cases.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.id} — {c.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Camera source
              <select value={cam} onChange={(e) => setCam(e.target.value)}>
                {cams.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </label>

            <p className="hint">
              Confirm source metadata before processing the selected footage.
            </p>

            <button
              className="button full"
              disabled={!file || busy}
              onClick={upload}
            >
              {busy ? "Processing video..." : "Run detection and tracking"}
            </button>

            {msg && <p className="success">{msg}</p>}
            {err && <p className="error">{err}</p>}
          </div>
        </Panel>
      </div>

      <Panel title="Analysis workflow">
        <div className="steps">
          {[
            "01  Upload source",
            "02  Person detection · YOLO11s",
            "03  Track association · ByteTrack",
            "04  Evidence review"
          ].map((x) => (
            <b key={x}>{x}</b>
          ))}
        </div>
      </Panel>

      {analysis && (
        <>
          <Title
  eyebrow="PROCESSING RESULTS"
  title="Detection summary"
  desc={`Analysis results for ${analysis.stored_as} · ${analysis.case_id} · ${analysis.camera_id}`}
  action={
  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
    <a
      className="button secondary"
      href={`${API}/api/evidence/detections/export?video=${encodeURIComponent(analysis.evidence_id)}&track_id=${encodeURIComponent(selectedTrackId)}`}
    >
      <ArrowDownToLine size={15} />
      Export Detection CSV
    </a>

    <a
      className="button secondary"
      href={`${API}/api/evidence/report/pdf?video=${encodeURIComponent(analysis.evidence_id)}&track_id=${encodeURIComponent(selectedTrackId)}`}
    >
      <ArrowDownToLine size={15} />
      Export PDF Report
    </a>
  </div>
}
/>

<Panel
  title={
    selectedTrackId === "all"
      ? "Overall Investigation Details"
      : `Person ID ${selectedTrackId} · Investigation Details`
  }
>
    <div className="stats">
      <div className="panel stat">
        <span>Total observations</span>
        <strong>{selectedTrackDetails.total}</strong>
      </div>

      <div className="panel stat">
        <span>First detected</span>
        <strong>{selectedTrackDetails.firstSeen}</strong>
      </div>

      <div className="panel stat">
        <span>Last detected</span>
        <strong>{selectedTrackDetails.lastSeen}</strong>
      </div>

      <div className="panel stat">
        <span>Average confidence</span>
        <strong>
          {selectedTrackDetails.averageConfidence === "—"
            ? "—"
            : `${Math.round(Number(selectedTrackDetails.averageConfidence) * 100)}%`}
        </strong>
      </div>
    </div>
  </Panel>

          <div className="stats">
            <div className="panel stat">
              <span>Detection observations <ScanSearch size={17} /></span>
              <strong>{analysis.person_detections}</strong>
              <small>Total person detections across sampled frames</small>
            </div>

            <div className="panel stat">
              <span>Unique tracked subjects <RouteIcon size={17} /></span>
              <strong>{trackIds.length}</strong>
              <small>Temporary tracking identifiers</small>
            </div>

            <div className="panel stat">
              <span>Frames processed <Video size={17} /></span>
              <strong>{analysis.processed_frames}</strong>
              <small>Frames read from video</small>
            </div>

            <div className="panel stat">
              <span>Analysis model <ShieldCheck size={17} /></span>
              <strong style={{ fontSize: "19px" }}>YOLO11s</strong>
              <small>CPU · ByteTrack</small>
            </div>
          </div>

          <Panel
            title="Tracking observation breakdown"
            extra={<Badge tone="teal">{trackIds.length} IDs found</Badge>}
          >
            {trackingSummary.length ? (
              <Table
                heads={[
                  "TRACKING ID",
                  "OBSERVATIONS",
                  "SHARE OF DETECTIONS"
                ]}
                rows={trackingSummary.map((item) => [
                  <Badge tone="teal">Person ID {item.track_id}</Badge>,
                  <b>{item.observations}</b>,
                  `${detections.length
                    ? ((item.observations / detections.length) * 100).toFixed(1)
                    : "0.0"}%`
                ])}
              />
            ) : (
              <p className="empty-state">
                No tracking IDs were returned.
              </p>
            )}

            <p className="hint" style={{ padding: "12px 16px" }}>
              Each observation represents a person detection in a sampled
              frame. A tracking ID is a temporary video tracker label,
              not a verified identity.
            </p>
          </Panel>

          <Panel
            title="Detection records"
            extra={<Badge>{filteredDetections.length} observations</Badge>}
          >
            {filteredDetections.length ? (
              <Table
                heads={[
                  "TIMESTAMP",
                  "FRAME",
                  "TRACK ID",
                  "CLASS",
                  "CONFIDENCE",
                  "BOUNDING BOX"
                ]}
                rows={filteredDetections.map((d, index) => [
                  <code key={index}>{d.timestamp}</code>,
                  d.frame_number,
                  <Badge tone="teal">
                    {d.track_id != null ? `ID ${d.track_id}` : "Unassigned"}
                  </Badge>,
                  d.class,
                  `${(d.confidence * 100).toFixed(1)}%`,
                  <code>
                    {d.bbox.map((n) => Number(n).toFixed(0)).join(", ")}
                  </code>
                ])}
              />
            ) : (
              <p className="empty-state">
                No person detections were returned.
              </p>
            )}
          </Panel>
                      <Panel
            title="Investigation timeline"
            extra={
              <Badge tone="teal">
                {filteredDetections.length} events
              </Badge>
            }
          >
            <p className="hint" style={{ padding: "12px 16px" }}>
              Chronological record of person detection events in the
              selected footage.
            </p>

            {filteredDetections.length > 0 ? (
              <Table
                heads={[
                  "TIMESTAMP",
                  "FRAME",
                  "TRACKING ID",
                  "DETECTION CONFIDENCE"
                ]}
                rows={[...filteredDetections]
                  .sort((a, b) => a.frame_number - b.frame_number)
                  .map((d, index) => [
                    <code key={`time-${index}`}>{d.timestamp}</code>,
                    d.frame_number,
                    <Badge key={`id-${index}`} tone="teal">
                      {d.track_id != null
                        ? `Person ID ${d.track_id}`
                        : "Unassigned"}
                    </Badge>,
                    `${(d.confidence * 100).toFixed(1)}%`
                  ])}
              />
            ) : (
              <p className="empty-state">
                No timeline events available for this selection.
              </p>
            )}
          </Panel>
          <Panel
            title="Evidence frames"
            extra={<Badge tone="teal">{filteredEvidenceFrames.length} images</Badge>}
          >
            <div className="form" style={{ padding: "16px" }}>
  <label>
    Filter by tracking ID
    <select
      value={selectedTrackId}
      onChange={(e) => setSelectedTrackId(e.target.value)}
    >
      <option value="all">All tracking IDs</option>
      {trackIds.map((id) => (
        <option key={id} value={String(id)}>
          Person ID {id}
        </option>
      ))}
    </select>
  </label>
</div>
            <p className="hint" style={{ padding: "12px 16px" }}>
              Annotated frames saved from this video analysis.
              Each image is linked to its original frame number and detection records.
            </p>

            {framesLoading && (
              <p className="empty-state">Loading evidence frames...</p>
            )}

            {framesError && (
              <p className="error">{framesError}</p>
            )}

            {!framesLoading && !framesError && evidenceFrames.length === 0 && (
              <p className="empty-state">
                No annotated evidence images were saved for this video.
              </p>
            )}

            {filteredEvidenceFrames.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: "16px",
                  padding: "16px"
                }}
              >
                {filteredEvidenceFrames.map((frame) => {
                  const frameDetections = detections.filter(
                    (d) =>
                        d.frame_number === frame.frame_number &&
                        (
                        selectedTrackId === "all" ||
                        String(d.track_id) === selectedTrackId
                        )
                    );

                  const frameTimestamp =
                    frameDetections[0]?.timestamp || "Timestamp unavailable";

                  const frameTrackIds = [
                    ...new Set(
                      frameDetections
                        .map((d) => d.track_id)
                        .filter((id) => id != null)
                    )
                  ];

                  return (
                    <div
                      key={frame.filename}
                      style={{
                        border: "1px solid var(--border)",
                        borderRadius: "10px",
                        overflow: "hidden",
                        background: "var(--surface)"
                      }}
                    >
                      <a
                        href={`${API}${frame.image_url}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Open full evidence image"
                      >
                        <img
                          src={`${API}${frame.image_url}`}
                          alt={`Annotated evidence frame ${frame.frame_number}`}
                          loading="lazy"
                          style={{
                            display: "block",
                            width: "100%",
                            aspectRatio: "16 / 9",
                            objectFit: "contain",
                            background: "#111"
                          }}
                        />
                      </a>

                      <div style={{ padding: "12px" }}>
                        <b>Frame {frame.frame_number}</b>
                        <p className="hint" style={{ margin: "6px 0" }}>
                          {frameTimestamp}
                        </p>
                        <small>
                          {frameDetections.length} detection observations
                        </small>

                        <div style={{ marginTop: "8px" }}>
                          {frameTrackIds.length
                            ? frameTrackIds.map((id) => (
                                <Badge key={id} tone="teal">
                                  ID {id}
                                </Badge>
                              ))
                            : <Badge>No tracked IDs</Badge>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <div className="bottom-note">
            <ShieldCheck size={17} />
            <span>
              <b>Evidence review required</b>
              <small>
                Detection confidence is not identity confidence.
                Tracking IDs may change when tracking is interrupted.
                Evidence images are supporting material for human review.
              </small>
            </span>
          </div>
        </>
      )}
    </>
  );
}



function Candidates() {
  const [records, setRecords] = useState([]);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    get("/api/candidates").then(setRecords).catch((e) => console.error("NETRA API error:", e));
  }, []);

  const selectedRecord = records[selected];

  return (
    <>
      <Title
        eyebrow="INVESTIGATION / VERIFICATION"
        title="Candidate review"
        desc="Inspect retrieved observations and assess the evidence available for each comparison."
      />

      <Notice title="Human verification required">
        Similarity values are illustrative retrieval scores, not identity probabilities or proof of identity.
      </Notice>

      <div className="candidate-layout">
        <section className="panel candidate-list-panel">
          <header>
            <b>Retrieved observations</b>
            <Badge>{records.length} records</Badge>
          </header>

          {records.length ? records.map((item, index) => (
            <button
              className={`candidate-row ${selected === index ? "active" : ""}`}
              key={item.id}
              onClick={() => setSelected(index)}
            >
              <div className="candidate-number">{String(index + 1).padStart(2, "0")}</div>
              <div className="candidate-copy">
                <b>{item.id}</b>
                <small>{item.case_id} · {item.camera_id}</small>
                <small>{item.timestamp}</small>
              </div>
              <div className="candidate-score">
                <b>{Math.round((item.similarity || 0) * 100)}<small>/100</small></b>
                <span>Retrieval score</span>
              </div>
              <Badge tone={item.quality === "Low" ? "red" : "amber"}>
                {item.quality || "Unrated"}
              </Badge>
            </button>
          )) : (
            <p className="empty-state">No candidate records returned by the API.</p>
          )}
        </section>

        <section className="panel candidate-detail">
          <header><b>Observation details</b><Badge>Review workspace</Badge></header>
          {selectedRecord ? (
            <div className="candidate-detail-body">
              <div className="candidate-placeholder">
                <ScanSearch size={30} />
                <b>Evidence image not available</b>
                <small>
                  The current candidate API returns metadata only. Connect stored frame images to display actual visual comparisons here.
                </small>
              </div>

              <div className="candidate-metadata">
                <span className="eyebrow">SELECTED OBSERVATION</span>
                <h3>{selectedRecord.id}</h3>
                <dl>
                  <div><dt>Case</dt><dd>{selectedRecord.case_id}</dd></div>
                  <div><dt>Camera</dt><dd>{selectedRecord.camera_id}</dd></div>
                  <div><dt>Timestamp</dt><dd>{selectedRecord.timestamp}</dd></div>
                  <div><dt>Track reference</dt><dd>{selectedRecord.track_id}</dd></div>
                  <div><dt>Image quality</dt><dd>{selectedRecord.quality}</dd></div>
                  <div><dt>Retrieval score</dt><dd>{Math.round((selectedRecord.similarity || 0) * 100)} / 100</dd></div>
                </dl>
              </div>

              <div className="feature-review">
                <h4>Available feature metadata</h4>
                <div className="feature-tags">
                  {(selectedRecord.features || []).map((feature) => (
                    <Badge tone="teal" key={feature}>{feature}</Badge>
                  ))}
                  {!(selectedRecord.features || []).length && <span className="empty-state">No feature metadata available.</span>}
                </div>
                <p>
                  Feature availability does not establish identity. Review source quality, occlusion and supporting footage before recording a decision.
                </p>
              </div>
            </div>
          ) : (
            <p className="empty-state">Select an observation to inspect its metadata.</p>
          )}
        </section>
      </div>
    </>
  );
}

function Timeline() {
  const [r, setR] = useState([]);
  useEffect(() => {
    get("/api/detections")
      .then(setR)
      .catch((e) => console.error("NETRA API error:", e));
  }, []);
  return (
    <>
      <Title
        eyebrow="INVESTIGATION / CHRONOLOGY"
        title="Movement timeline"
        desc="Review recorded observations in chronological order across configured video sources."
      />
      <Notice title="Observation chronology">
        Entries are source timestamps; they do not establish continuous movement
        between cameras.
      </Notice>
      <Panel title="Recorded observations">
        {r.map((x) => (
          <div className="timeline" key={x.id}>
            <code>{x.timestamp}</code>
            <i />
            <div>
              <b>{x.label}</b>
              <small>
                {x.case_id} · {x.camera_id} · {x.track_id}
              </small>
              <small>Review status: {x.review}</small>
            </div>
          </div>
        ))}
      </Panel>
    </>
  );
}
function Evidence() {
  const [r, setR] = useState([]);
  useEffect(() => {
    get("/api/evidence")
      .then(setR)
      .catch((e) => console.error("NETRA API error:", e));
  }, []);
  return (
    <>
      <Title
        eyebrow="INVESTIGATION / RECORDS"
        title="Evidence register"
        desc="A structured register of source footage and extracted observations."
        action={
          <a className="button secondary" href={API + "/api/evidence/export"}>
            <ArrowDownToLine size={15} /> Export CSV
          </a>
        }
      />
      <Panel title="Evidence items">
        <Table
          heads={[
            "EVIDENCE ID",
            "CASE",
            "SOURCE",
            "CAMERA",
            "TIMESTAMP",
            "TYPE",
            "REVIEW",
          ]}
          rows={r.map((x) => [
            <code>{x.id}</code>,
            x.case_id,
            x.source,
            x.camera_id,
            <code>{x.timestamp}</code>,
            x.type,
            <Badge tone={x.review === "Pending" ? "amber" : "green"}>
              {x.review}
            </Badge>,
          ])}
        />
      </Panel>
      <p className="hint">
        For real use, add file hashes, immutable audit events, access controls
        and retention policies.
      </p>
    </>
  );
}
function SettingsPage() {
  return (
    <>
      <Title
        eyebrow="SYSTEM / CONFIGURATION"
        title="Settings"
        desc="Workspace information and operational safeguards."
      />
      <div className="cols">
        <Panel title="Workspace">
          <p className="setting">
            Application <b>NETRA Investigation Workstation</b>
          </p>
          <p className="setting">
            Environment <Badge>Demonstration</Badge>
          </p>
          <p className="setting">
            Backend <b>FastAPI · localhost:8000</b>
          </p>
          <p className="setting">
            Frontend <b>React + Vite</b>
          </p>
        </Panel>
        <Panel title="Operational safeguards">
          <p className="hint">
            Before real footage is used, implement authentication, role
            permissions, secure storage, audit logging, retention limits and a
            documented legal basis. Candidate results must be reviewed by an
            authorised person.
          </p>
        </Panel>
      </div>
    </>
  );
}
export default App;
