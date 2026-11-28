import { ArchiveLoading } from "@/components/archive-state";
export function WorkspaceLoading({ title, message, area = "QuantSignal / Workspace" }: { title: string; message: string; area?: string }) {
 return <ArchiveLoading area={area} title={title} message={message} />;
}
