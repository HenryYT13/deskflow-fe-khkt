import { useState } from "react";
import { KeyRound, X } from "lucide-react";
import { DeskFlowClient } from "../lib/api";
import { DeskFlowLogo } from "./DeskFlowLogo";

interface Props {
  open: boolean;
  client: DeskFlowClient;
  isVi: boolean;
  onClose: () => void;
  onPaired: (data: { device_token: string; device_id: string; device_name?: string; scopes?: string[] }) => void;
}

export function PairingModal({ open, client, isVi, onClose, onPaired }: Props) {
  const [code, setCode] = useState("");
  const [deviceName, setDeviceName] = useState(client.cfg.deviceName || "DeskFlow Web");
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submitCode = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setStatusMsg("");
    const res = await client.pairWithCode(code, deviceName);
    setBusy(false);
    if (res.ok && res.data?.device_token) {
      onPaired(res.data);
      onClose();
    } else {
      setStatusMsg(res.error || "Pairing failed");
    }
  };

  return (
    <div className="df-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="df-modal-enter w-full max-w-md rounded-xl border border-[#222226] bg-[#111114] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#222226] pb-4">
          <div className="flex items-center gap-3">
            <DeskFlowLogo size={32} />
            <div>
              <h2 className="text-base font-semibold text-white">
                {isVi ? "Ghép nối trình duyệt với DeskFlow KHKT" : "Pair Browser with DeskFlow KHKT"}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {isVi ? "Nhập mã một lần được tạo bởi quản trị viên" : "Enter the one-time code issued by an administrator"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              {isVi ? "Tên thiết bị hiển thị" : "Device Name"}
            </label>
            <input value={deviceName} onChange={(e) => setDeviceName(e.target.value)} className="w-full rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-sm text-white outline-none focus:border-zinc-500" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              {isVi ? "Mã ghép nối (/app pair)" : "Pairing Code (/app pair)"}
            </label>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3D4" className="w-full rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-sm tracking-widest text-white uppercase outline-none focus:border-zinc-500" />
          </div>
          <button disabled={busy || code.trim().length < 6} onClick={submitCode} className="flex w-full items-center justify-center gap-2 rounded-lg bg-white py-2 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50">
            <KeyRound className="h-4 w-4" />
            {busy ? (isVi ? "Đang xác thực..." : "Verifying...") : (isVi ? "Ghép nối ngay" : "Pair Device")}
          </button>
          {statusMsg && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">{statusMsg}</p>}
        </div>
      </div>
    </div>
  );
}
