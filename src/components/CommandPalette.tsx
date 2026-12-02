import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

export interface NavItemDef {
  id: string;
  labelVi: string;
  labelEn: string;
  groupVi: string;
  groupEn: string;
}

interface Props {
  open: boolean;
  items: NavItemDef[];
  isVi: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function CommandPalette({ open, items, isVi, onSelect, onClose }: Props) {
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  if (!open) return null;

  const filtered = items.filter((it) => {
    const label = isVi ? it.labelVi : it.labelEn;
    return label.toLowerCase().includes(q.toLowerCase()) || it.id.toLowerCase().includes(q.toLowerCase());
  });

  return (
    <div
      className="df-modal-backdrop fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-24 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="df-modal-enter w-full max-w-lg rounded-xl border border-[#222226] bg-[#111114] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[#222226] px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isVi ? "Tìm kiếm tính năng DeskFlow..." : "Search DeskFlow features..."}
            className="flex-1 bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
          />
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              {isVi ? "Không tìm thấy kết quả" : "No results found"}
            </div>
          ) : (
            filtered.map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  onSelect(it.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-300 transition hover:bg-[#1A1A1F] hover:text-white"
              >
                <span>{isVi ? it.labelVi : it.labelEn}</span>
                <span className="text-xs text-zinc-500">{isVi ? it.groupVi : it.groupEn}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
