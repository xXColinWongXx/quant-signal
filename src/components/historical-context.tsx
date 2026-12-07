import type { HistoricalReport } from "@/lib/historical-context";
import { researchData, type ResearchSelection } from "@/lib/historical-context/presentation";
import { HistoricalExplorer } from "./historical-explorer";

export function HistoricalContext({report,reports,pointInTime=false,symbol,initial,market,marketDate,screen,watch,supported}:{report:HistoricalReport;reports?:HistoricalReport[];pointInTime?:boolean;symbol?:string;initial?:ResearchSelection;market?:string;marketDate?:string|null;screen?:string;watch?:string;supported?:ReadonlySet<string>}) {
  return <HistoricalExplorer data={researchData(reports??[report],supported)} pointInTime={pointInTime} symbol={symbol} initial={initial} market={market} marketDate={marketDate} screen={screen} watch={watch}/>;
}
