import React, { useEffect, useState } from "react";
import { DeskFlowClient } from "../lib/api";
import { generateNowPlayingCardPng } from "./V24Modals";

export function CustomFormulasAndTeachersPanel({ client }: { client: DeskFlowClient }) {
  const [customFormulas, setCustomFormulas] = useState<any[]>([]);
  const [subject, setSubject] = useState("Toán");
  const [title, setTitle] = useState("");
  const [formula, setFormula] = useState("");

  const [teachers, setTeachers] = useState<any[]>([]);
  const [tName, setTName] = useState("");
  const [tSubj, setTSubj] = useState("Toán");
  const [tPhone, setTPhone] = useState("");
  const [tZalo, setTZalo] = useState("");
  const [alarmWarn, setAlarmWarn] = useState<string>("");

  const loadAll = async () => {
    try {
      const fRes: any = await client.getFormulas();
      setCustomFormulas(fRes?.data?.custom_formulas || []);
    } catch {}
    try {
      const tRes: any = await client.getTeachers();
      setTeachers(tRes?.data?.teachers || []);
    } catch {}
    try {
      const aRes: any = await client.checkTomorrowAlarm();
      if (aRes?.data?.warn) setAlarmWarn(aRes.data.message || "Ngày mai có tiết 1 lúc 7h15 nhưng chưa bật báo thức!");
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addFormula = async () => {
    if (!title.trim() || !formula.trim()) return;
    await client.addCustomFormula({ subject, title, formula });
    setTitle("");
    setFormula("");
    loadAll();
  };

  const addTeacher = async () => {
    if (!tName.trim() || !tSubj.trim()) return;
    await client.addTeacher({ name: tName, subject: tSubj, phone: tPhone, zalo: tZalo });
    setTName("");
    setTPhone("");
    setTZalo("");
    loadAll();
  };

  return (
    <div className="space-y-4">
      {alarmWarn && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-300">
          ⏰ Cảnh báo (#207): {alarmWarn}
        </div>
      )}

      {/* Custom Formulas */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Công thức Custom của bạn</h3>
          <span className="text-[11px] text-zinc-400">Đồng bộ Web, Android & ESP32</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-4">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Môn (Toán/Lý/Hóa)"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên công thức"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
          />
          <input
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="VD: E = mc^2"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white font-mono"
          />
          <button onClick={addFormula} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950">
            + Thêm công thức
          </button>
        </div>
        {customFormulas.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {customFormulas.map((cf) => (
              <div key={cf.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                <div>
                  <div className="text-xs font-medium text-cyan-300">[{cf.subject}] {cf.title}</div>
                  <div className="font-mono text-xs text-zinc-200">{cf.formula}</div>
                </div>
                <button
                  onClick={async () => { await client.deleteCustomFormula(cf.id); loadAll(); }}
                  className="text-xs text-rose-400 hover:underline"
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* #167 Teacher Directory */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Danh bạ Giáo viên Bộ môn (#167)</h3>
        <div className="grid gap-2 sm:grid-cols-5">
          <input value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Tên giáo viên" className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white" />
          <input value={tSubj} onChange={(e) => setTSubj(e.target.value)} placeholder="Môn" className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white" />
          <input value={tPhone} onChange={(e) => setTPhone(e.target.value)} placeholder="SĐT" className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white" />
          <input value={tZalo} onChange={(e) => setTZalo(e.target.value)} placeholder="Zalo / Email" className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white" />
          <button onClick={addTeacher} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950">+ Lưu GV</button>
        </div>
        {teachers.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {teachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-white">{t.name}</span> <span className="text-cyan-400">({t.subject})</span>
                  <div className="text-zinc-400">{[t.phone, t.zalo, t.email].filter(Boolean).join(" • ")}</div>
                </div>
                <button onClick={async () => { await client.deleteTeacher(t.id); loadAll(); }} className="text-rose-400 hover:underline">Xóa</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SpotifyV24ExtrasPanel({
  client,
  track,
  artist,
  lyric,
  coverUrl,
  isPlaying,
  audioFeatures,
}: {
  client: DeskFlowClient;
  track?: string;
  artist?: string;
  lyric?: string;
  coverUrl?: string;
  isPlaying?: boolean;
  audioFeatures?: { bpm?: number; energy?: number; valence?: number };
}) {
  const [history, setHistory] = useState<any[]>([]);
  useEffect(() => {
    client.getSpotifyHistory().then((r: any) => setHistory(r?.data?.history || [])).catch(() => {});
  }, []);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {coverUrl && (
            <img
              src={coverUrl}
              alt="Vinyl (#296)"
              className={`h-14 w-14 rounded-full border-2 border-zinc-700 object-cover ${isPlaying ? "animate-vinyl" : ""}`}
            />
          )}
          <div>
            <div className="text-xs font-semibold text-cyan-400">Spotify Audio Features (#259) & Vinyl (#296)</div>
            <div className="mt-1 flex flex-wrap gap-2 font-mono text-xs text-zinc-300">
              <span>BPM: {audioFeatures?.bpm ?? "--"}</span>
              <span>• Energy: {audioFeatures?.energy ?? "--"}</span>
              <span>• Mood: {audioFeatures?.valence ?? "--"}</span>
            </div>
          </div>
        </div>
        <button
          onClick={() => generateNowPlayingCardPng(track || "", artist || "", lyric || "")}
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
        >
          Tải ảnh Now Playing Card (#265)
        </button>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold text-zinc-300">Lịch sử 20 bài vừa nghe (#264)</div>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {history.length === 0 ? (
            <div className="text-xs text-zinc-500">Chưa có dữ liệu lịch sử Spotify.</div>
          ) : (
            history.map((h, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-zinc-950 px-3 py-1.5 text-xs">
                <span className="truncate text-zinc-200">{h.name} — <span className="text-zinc-400">{h.artist}</span></span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function DragDropUploadBanner({
  client,
  onUploaded,
}: {
  client: DeskFlowClient;
  onUploaded: (msg: string) => void;
}) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
      await client.uploadTimetableExcel(file);
      onUploaded(`Đã import TKB Excel: ${file.name} (#366)`);
    } else if (file.name.endsWith(".mid") || file.name.endsWith(".midi")) {
      const buf = await file.arrayBuffer();
      await fetch(`${client.getRequestBaseUrl()}/api/app/control/melody/inspect`, {
        method: "POST",
        headers: { "X-Filename": file.name },
        body: buf,
      });
      onUploaded(`Đã nạp MIDI: ${file.name} (#366)`);
    }
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed px-4 py-3 text-center text-xs transition ${
        dragging ? "border-cyan-400 bg-cyan-500/10 text-cyan-300" : "border-zinc-800 bg-zinc-950/60 text-zinc-400"
      }`}
    >
      Kéo thả file <b>.xlsx</b> (TKB) hoặc <b>.mid</b> vào đây để nạp nhanh (#366)
    </div>
  );
}
