import { ArchiveStatement } from "@/components/archive-state";

export default function StockNotFound() {
  return <ArchiveStatement role="status" area="Stock analysis / Not tracked" title="Stock not found."><p>This stock is not currently tracked by QuantSignal. Try another ticker or company using stock search.</p></ArchiveStatement>;
}
