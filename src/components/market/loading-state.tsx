export function WorkspaceLoading({ title, message }: { title: string; message: string }) {
 return <section role="status" aria-busy="true" className="workspace-loading"><h1>{title}</h1><p>{message}</p><div className="loading-instrument" aria-hidden="true"><div className="loading-summary"/><div className="loading-plot"/><div className="loading-rows">{[0,1,2,3].map(i=><div key={i}/>)}</div></div></section>;
}
