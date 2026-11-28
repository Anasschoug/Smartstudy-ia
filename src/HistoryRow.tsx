import { FileText } from "lucide-react";
import type { StudyItem } from "./firebase";
import { TOOLS } from "./tools";

const isLocal = (s: string) => s === "on_device";

export default function HistoryRow({
  item,
  onOpen,
}: {
  item: StudyItem;
  onOpen: (i: StudyItem) => void;
}) {
  const t = TOOLS.find((x) => x.key === item.type);
  const Icon = t?.icon ?? FileText;
  const local = isLocal(item.source);

  return (
    <div className="history-row" style={{ cursor: "pointer" }} onClick={() => onOpen(item)}>
      <div className="history-icon">
        <Icon size={15} />
      </div>
      <div className="history-main">
        <strong>{t?.title ?? item.type}</strong>
        <span>{item.output.slice(0, 80).replace(/\n/g, " ")}…</span>
      </div>
      <span className={"mini-source " + (local ? "local" : "cloud")}>
        {local ? "Local" : "Cloud"}
      </span>
    </div>
  );
}