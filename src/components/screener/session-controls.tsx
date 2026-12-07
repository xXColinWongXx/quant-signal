"use client";
import Link from "next/link";
import { sessionLabel } from "@/lib/session-label";
import { screenerUrl, type ScreenerState } from "@/lib/screener/filters";
export function ScreenerSessionControls({sessions,date,state}:{sessions:string[];date:string|null;state:ScreenerState}) {
 const params=new URLSearchParams(screenerUrl(state).split("?")[1]);params.delete("date");
 const index=date?sessions.indexOf(date):-1;
 return <div className="screener-sessions"><p><strong>{state.date?"Selected stored session":"Latest available stored observations"}</strong>{date&&<> · {sessionLabel(date)}</>}</p><form action="/screener" method="get">{[...params].map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}<label>Analysis session <select name="date" defaultValue={state.date??""}><option value="">Latest</option>{[...sessions].reverse().map(value=><option key={value} value={value}>{sessionLabel(value)}</option>)}</select></label><button>View session</button></form><nav aria-label="Screener sessions">{index>0&&<Link prefetch={false} href={screenerUrl({...state,date:sessions[index-1]})}>← Previous session</Link>}{index>=0&&index<sessions.length-1&&<Link prefetch={false} href={screenerUrl({...state,date:sessions[index+1]})}>Next session →</Link>}{state.date&&<Link prefetch={false} href={screenerUrl({...state,date:undefined})}>Return to latest</Link>}</nav></div>;
}
