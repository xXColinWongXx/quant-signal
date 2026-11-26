import Link from "next/link";
import { BaselineLab } from "@/components/education/baseline-lab";
export function SignalLanding() {
 return <div className="product-introduction">
  <div className="introduction-main"><header className="introduction-copy"><p>Quantitative market activity monitor</p><h1>Put the market’s moves <br/>in historical context</h1><p className="introduction-description">A big move is only the beginning. Compare price and trading activity with each stock’s own history, then investigate the evidence.</p><Link className="primary-action" href="/market">Open Market →</Link><p className="introduction-scope">50 tracked US stocks · completed daily sessions</p></header><BaselineLab compact/></div>
  <section className="product-path" aria-label="Your research workflow"><h2>From a market move to a reason to investigate</h2><div>
   <Link href="/market"><h3>Discover what changed</h3><p>Compare the session’s outliers and see the rules behind each flag.</p><span>Market & daily brief →</span></Link>
   <Link href="/screener"><h3>Ask a precise question</h3><p>Find stocks that meet your return, volume and trend conditions.</p><span>Quantitative screener →</span></Link>
   <Link href="/watchlist"><h3>Keep the evidence in view</h3><p>Return to the securities you follow and inspect their latest activity.</p><span>Your watchlists →</span></Link>
  </div></section>
  <p className="introduction-limit">Flags describe historical unusualness. They cannot explain trader intent or predict the next move. <Link href="/learn#limits">Explore the limits</Link></p>
 </div>;
}
