import {useCallback,useEffect,useRef,useState} from 'react';
import {isValidFuturesSymbol,parseCompletedCandles} from './research-engine.js';
import {RefreshCw,ExternalLink,Activity,AlertTriangle} from 'lucide-react';
import TradingViewMarketPanel from './TradingViewMarketPanel';
const api='https://fapi.binance.com/fapi/v1';
const stable=new Set(['USDC','USDT','BUSD','FDUSD','TUSD','DAI','USDE','USTC','USDS','EUR','EURI']);
type Bar={time:number;closeTime:number;open:number;high:number;low:number;close:number;volume:number};
type Coin={symbol:string;base:string;price:number;change:number;volume:number;signal:string;score:number;rsi:number;ema20:number;ema50:number;funding:number;rsi4h:number;atr:number;stop:number;target:number;trend4h:string;trend1h:string;relativeVolume:number;latest4hCloseTime:number;bars:Bar[]};
type AuditReport={id:string;title:string;date:string;summary:string;url:string};
const fmt=(n:number)=>n>=1000?n.toLocaleString('en-US',{maximumFractionDigits:2}):n>=1?n.toFixed(3):n.toFixed(6);
const cash=(n:number)=>n>=1e9?'USD '+(n/1e9).toFixed(2)+'B':'USD '+(n/1e6).toFixed(1)+'M';
const REQUEST_TIMEOUT_MS=15000;
async function fetchJson(url:string,timeoutMs=REQUEST_TIMEOUT_MS){
 const controller=new AbortController();
 const timer=window.setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetch(url,{signal:controller.signal});
  let data:any=null;
  try{data=await response.json()}catch{}
  return {response,data};
 }catch(error){
  if(error instanceof Error&&error.name==='AbortError')throw new Error('Market-data request timed out after '+Math.round(timeoutMs/1000)+' seconds. Check your network and retry.');
  throw error;
 }finally{window.clearTimeout(timer);}
}
function providerFailure(responses:Response[]){
 const restricted=responses.find(r=>r.status===451||r.status===403);
 if(restricted)return 'Binance Futures market data is restricted from this network or region (HTTP '+restricted.status+').';
 const limited=responses.find(r=>r.status===429);
 if(limited){const wait=limited.headers.get('Retry-After');return 'Binance Futures rate limit reached.'+(wait?' Retry after '+wait+' seconds.':' Respect provider backoff before retrying.');}
 const failed=responses.find(r=>!r.ok);
 if(failed)return 'Binance USDⓈ-M Futures API returned HTTP '+failed.status+'. Retry later; no new signal is calculated from this failed refresh.';
 return '';
}
function ema(a:number[],p:number){let v=a.slice(0,p).reduce((x,y)=>x+y,0)/Math.min(p,a.length),k=2/(p+1);for(let i=p;i<a.length;i++)v=a[i]*k+v*(1-k);return v}
function calcRsi(a:number[]){let g=0,l=0;for(let i=a.length-14;i<a.length;i++){const d=a[i]-a[i-1];if(d>0)g+=d;else l-=d}return l===0?100:100-100/(1+g/l)}
function calcAtr(b:Bar[]){let sum=0;for(let i=b.length-14;i<b.length;i++){const p=b[i-1].close;sum+=Math.max(b[i].high-b[i].low,Math.abs(b[i].high-p),Math.abs(b[i].low-p))}return sum/14}
function buildCoin(t:any,raw:any[],funding:any,raw4:any[],serverTime:number):Coin|null{
 const bars:Bar[]=parseCompletedCandles(raw,serverTime);
 const bars4:Bar[]=parseCompletedCandles(raw4,serverTime);
 if(bars.length<50||bars4.length<50)return null;
 const cl=bars.map(x=>x.close),cl4=bars4.map(x=>x.close);
 const e20=ema(cl,20),e50=ema(cl,50),e204=ema(cl4,20),e504=ema(cl4,50);
 const rsi=calcRsi(cl),rsi4h=calcRsi(cl4),atr=calcAtr(bars);
 const latest1h=bars.at(-1)!,latest4h=bars4.at(-1)!;
 const avg=bars.slice(-20,-1).reduce((x,y)=>x+y.volume,0)/19;
 const ratio=latest1h.volume/(avg||1);
 const trend4h=latest4h.close>e204&&e204>e504?'BULLISH':latest4h.close<e204&&e204<e504?'BEARISH':'MIXED';
 const trend1h=latest1h.close>e20&&e20>e50?'BULLISH':latest1h.close<e20&&e20<e50?'BEARISH':'MIXED';
 const up=latest1h.close>e20&&e20>e50&&trend4h==='BULLISH'&&rsi>=50&&rsi<=70&&rsi4h>50&&ratio>=1;
 const down=latest1h.close<e20&&e20<e50&&trend4h==='BEARISH'&&rsi<=50&&rsi>=30&&rsi4h<50&&ratio>=1;
 const signal=up?'BUY':down?'SELL':'HOLD',price=Number(t.lastPrice),change=Number(t.priceChangePercent),volume=Number(t.quoteVolume),fundingRate=Number(funding?.lastFundingRate);
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(change)||!Number.isFinite(volume)||volume<=0||!Number.isFinite(fundingRate))return null;
 const score=Math.round(Math.min(99,Math.max(1,signal==='HOLD'?35+Math.abs(rsi-50)*.3:65+Math.abs(rsi-50)*.8+Math.min(15,ratio*5))));
 const stop=signal==='BUY'?price-1.5*atr:signal==='SELL'?price+1.5*atr:0;
 const target=signal==='BUY'?price+3*atr:signal==='SELL'?price-3*atr:0;
 return {symbol:t.symbol,base:t.symbol.replace('USDT',''),price,change,volume,signal,score,rsi,ema20:e20,ema50:e50,funding:fundingRate,rsi4h,atr,stop,target,trend4h,trend1h,relativeVolume:ratio,latest4hCloseTime:latest4h.closeTime,bars};
}
export default function App(){const [coins,setCoins]=useState<Coin[]>([]),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[updated,setUpdated]=useState(0),[lastSuccess,setLastSuccess]=useState(0),[tab,setTab]=useState('Overview');
const detail=window.location.hash.startsWith('#/coin/'),symbol=(window.location.hash.split('/').pop()||'').toUpperCase();
const [detailCoin,setDetailCoin]=useState<Coin|null>(null),[detailError,setDetailError]=useState(''),[detailBusy,setDetailBusy]=useState(false),[detailReload,setDetailReload]=useState(0);
const refreshInFlight=useRef(false);
const refresh=useCallback(async()=>{if(refreshInFlight.current)return;refreshInFlight.current=true;setBusy(true);setErr('');try{const [exr,tr,pr,trm]=await Promise.all([fetchJson(api+'/exchangeInfo'),fetchJson(api+'/ticker/24hr'),fetchJson(api+'/premiumIndex'),fetchJson(api+'/time')]);const initialResponses=[exr.response,tr.response,pr.response,trm.response];const failure=providerFailure(initialResponses);if(failure)throw Error(failure);const ex=exr.data,tickers=tr.data,premiums=pr.data,clock=trm.data,serverTime=Number(clock?.serverTime);if(!Number.isFinite(serverTime))throw Error('Binance server time unavailable; completed candles cannot be verified.');const allowed=new Set(ex.symbols.filter((s:any)=>s.status==='TRADING'&&s.contractType==='PERPETUAL'&&s.quoteAsset==='USDT'&&!stable.has(s.baseAsset)).map((s:any)=>s.symbol));const premiumMap=new Map(premiums.map((p:any)=>[p.symbol,p]));const ranked=tickers.filter((t:any)=>allowed.has(t.symbol)&&Number(t.quoteVolume)>0).sort((a:any,b:any)=>Number(b.quoteVolume)-Number(a.quoteVolume)).slice(0,10);const rows=await Promise.all(ranked.map(async(t:any)=>{const [k,k4]=await Promise.all([fetchJson(api+'/klines?symbol='+t.symbol+'&interval=1h&limit=100'),fetchJson(api+'/klines?symbol='+t.symbol+'&interval=4h&limit=100')]);if(!k.response.ok||!k4.response.ok)return null;return buildCoin(t,k.data,premiumMap.get(t.symbol),k4.data,serverTime)}));const valid=rows.filter((x):x is Coin=>!!x);if(!valid.length)throw Error('No eligible USDT perpetual Futures markets returned valid hourly candles.');setCoins(valid);setLastSuccess(Date.now());if(valid.length<10)setErr('Partial snapshot: some Futures candle requests failed; only markets with valid 1h and 4h candles are displayed.')}catch(e){setErr(e instanceof Error?e.message:'Unable to load Futures data. The last successful snapshot, if any, is retained.')}finally{setUpdated(Date.now());setBusy(false);refreshInFlight.current=false}},[]);
useEffect(()=>{if(detail)return;refresh();const id=window.setInterval(refresh,60000);return()=>window.clearInterval(id)},[refresh,detail]);
useEffect(()=>{
 if(!detail){setDetailCoin(null);setDetailError('');setDetailBusy(false);return;}
 if(!isValidFuturesSymbol(symbol)){setDetailCoin(null);setDetailError('Invalid Futures contract symbol.');setDetailBusy(false);return;}
 let active=true;
 setDetailCoin(null);setDetailError('');setDetailBusy(true);
 const load=async()=>{
  try{
   const q=encodeURIComponent(symbol);
   const urls=[api+'/time',api+'/ticker/24hr?symbol='+q,api+'/premiumIndex?symbol='+q,api+'/klines?symbol='+q+'&interval=1h&limit=100',api+'/klines?symbol='+q+'&interval=4h&limit=100'];
   const results=await Promise.all(urls.map(url=>fetchJson(url)));
   const failure=providerFailure(results.map(result=>result.response));
   if(failure)throw new Error(failure);
   const [clock,ticker,premium,raw,raw4]=results.map(result=>result.data);
   const serverTime=Number(clock.serverTime);
   if(!Number.isFinite(serverTime))throw new Error('Binance server time unavailable; completed candles cannot be verified.');
   const result=buildCoin(ticker,raw,premium,raw4,serverTime);
   if(!result)throw new Error('Insufficient valid completed 1h/4h candle history for '+symbol+'.');
   if(active)setDetailCoin(result);
  }catch(error){if(active)setDetailError(error instanceof Error?error.message:'Unable to load this Futures profile.');}
  finally{if(active)setDetailBusy(false);}
 };
 load();
 return()=>{active=false};
},[detail,symbol,detailReload]);
const coin=coins.find(x=>x.symbol===symbol)||detailCoin;
const btc=coins.find(x=>x.base==='BTC'),eth=coins.find(x=>x.base==='ETH');
const topGainer=[...coins].sort((a,b)=>b.change-a.change)[0],topLoser=[...coins].sort((a,b)=>a.change-b.change)[0];
return <div className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Activity/></div><div><b>new research</b><span>FUTURES INTELLIGENCE</span></div></div><div className="workspace-switch">USDⓈ-M PERPETUALS</div>{['Overview','Research insights','Data sources','Audit reports'].map(x=><button className={'nav-item '+(tab===x?'active':'')} onClick={()=>setTab(x)}>{x}</button>)}</aside><main className="main"><header className="topbar"><div className="crumb">Workspace / <b>{detail?symbol:tab}</b></div><button className="outline" onClick={detail?()=>setDetailReload(value=>value+1):refresh} disabled={detail?detailBusy:busy}><RefreshCw size={14}/> Refresh</button></header><div className={'content '+(!detail&&tab==='Overview'?'market-home':'')}>
{detail?<><div className="welcome-row"><div><div className="eyebrow">LIVE FUTURES RESEARCH PROFILE</div><h1>{symbol.replace('USDT','')} / USDT</h1><p className="subhead">Binance USDⓈ-M perpetual Futures · 1-hour indicators</p></div><button className="outline" onClick={()=>location.href='/'}>Back to dashboard</button></div>{coin?<><div className="stat-grid"><Stat label="Last price" value={'USD '+fmt(coin.price)}/><Stat label="24h change" value={coin.change.toFixed(2)+'%'}/><Stat label="24h Futures volume" value={cash(coin.volume)}/><Stat label="Funding rate" value={(coin.funding*100).toFixed(4)+'%'}/></div><div className="signal-banner"><span className={'signal-pill '+coin.signal.toLowerCase()}>{coin.signal}</span><b>Research score: {coin.score}/100</b><span>Not an order instruction</span></div><section className="panel"><h2>Hourly Futures candlestick chart</h2><div className="candle-chart"><svg viewBox="0 0 900 300" preserveAspectRatio="none">{coin.bars.slice(-70).map((c,i)=>{const a=coin.bars.slice(-70),lo=Math.min(...a.map(x=>x.low)),hi=Math.max(...a.map(x=>x.high)),y=(v:number)=>275-(v-lo)/(hi-lo||1)*245,x=12+i*12.5,up=c.close>=c.open;return <g key={c.time} stroke={up?'#35c99a':'#ef7183'}><line x1={x+4} x2={x+4} y1={y(c.high)} y2={y(c.low)} strokeWidth="1.3"/><rect x={x} y={Math.min(y(c.open),y(c.close))} width="8" height={Math.max(2,Math.abs(y(c.open)-y(c.close)))} fill={up?'#35c99a':'#ef7183'} stroke="none"/></g>})}</svg></div><p className="fine-print">Signals use completed 1h and 4h candles only. Last completed 1h candle close: {new Date(coin.bars.at(-1)!.closeTime).toLocaleString()} · last completed 4h candle close: {new Date(coin.latest4hCloseTime).toLocaleString()}.</p><p className="fine-print">1h trend: {coin.trend1h} · 4h trend: {coin.trend4h} · 1h RSI(14): {coin.rsi.toFixed(1)} · 4h RSI(14): {coin.rsi4h.toFixed(1)} · relative volume: {coin.relativeVolume.toFixed(2)}× · EMA20: {fmt(coin.ema20)} · EMA50: {fmt(coin.ema50)} · ATR14: {fmt(coin.atr)} · ATR/price: {(coin.atr/coin.price*100).toFixed(2)}%</p></section><section className="panel"><h2>Illustrative risk levels</h2><p className="fine-print">Stop reference: {coin.stop?fmt(coin.stop):'Not set (HOLD)'} · Target reference: {coin.target?fmt(coin.target):'Not set (HOLD)'} · Based on 1.5× / 3× hourly ATR, not account-specific sizing.</p></section><section className="panel"><h2>Signal methodology</h2><p className="fine-print">BUY: 1h close above EMA20 above EMA50, 4h trend bullish, 1h RSI 50–70, 4h RSI above 50, and latest 1h volume at least 1.0× the preceding 19-candle average. SELL uses inverse EMA trends, 1h RSI 30–50, 4h RSI below 50, and the same volume check. Otherwise HOLD. Funding is context, not a signal input. Stop and target are illustrative 1.5× and 3× hourly ATR levels; the score is heuristic, not a probability.</p></section></>:<p>{detailBusy?'Loading Futures research profile…':detailError||'Unable to load this Futures profile.'}</p>}</>:<><div className="welcome-row"><div><div className="eyebrow"><i className="live-dot"/> LIVE USDⓈ-M FUTURES MARKET</div><h1>Crypto market overview</h1><p className="subhead">Track leading perpetual markets, price momentum and research signals — with transparent source and freshness labels.</p></div><button className="outline" onClick={refresh} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>{err&&<div className="warning-banner"><AlertTriangle size={15}/>{err}</div>}{tab==='Overview'&&<section className="market-hero-grid" aria-label="Bitcoin and Ethereum live market snapshots">
{[btc,eth].map((item,index)=><article className="market-hero-card" key={index}><div className="market-hero-card-top"><span className="market-coin-icon">{index===0?'₿':'◆'}</span><div><b>{index===0?'Bitcoin':'Ethereum'}</b><small>{index===0?'BTC / USDT':'ETH / USDT'} · Binance Futures</small></div><span className="market-live-label">● LIVE</span></div>
<strong>{item?' value={String(coins.length)} detail="USDT perpetual contracts"/><Stat label="BUY signals" value={String(coins.filter(x=>x.signal==='BUY').length)} detail="Hourly rule match"/><Stat label="SELL signals" value={String(coins.filter(x=>x.signal==='SELL').length)} detail="Hourly rule match"/><Stat label="Last successful data" value={lastSuccess?new Date(lastSuccess).toLocaleTimeString():updated?'No data yet':'Loading'} detail="Snapshot receipt time"/></div>{tab==='Overview'?<><TradingViewMarketPanel/>
<section className="market-movers-grid" aria-label="Top movers within the current top ten Futures snapshot">
{topGainer&&<article className="market-mover-card"><span>TOP GAINER · TOP 10</span><b>{topGainer.base}</b><strong className={topGainer.change>=0?'positive':'negative'}>+{topGainer.change.toFixed(2)}%</strong><small>24h change · Binance USDⓈ-M</small></article>}
{topLoser&&<article className="market-mover-card"><span>TOP DECLINER · TOP 10</span><b>{topLoser.base}</b><strong className={topLoser.change>=0?'positive':'negative'}>{topLoser.change.toFixed(2)}%</strong><small>24h change · Binance USDⓈ-M</small></article>}
</section>
<section className="panel"><div className="panel-head"><div><h2>Top 10 Futures research coins</h2><p>All eligible USDT perpetuals · sorted by 24-hour quote volume.</p></div><span className="tag">LIVE FUTURES</span></div><div className="coin-table-wrap"><table className="coin-table"><thead><tr><th># / CONTRACT</th><th>MARKET PRICE</th><th>24H CHANGE</th><th>24H TRADED</th><th>FUNDING</th><th>SIGNAL</th><th>SCORE</th></tr></thead><tbody>{coins.map((c,i)=><tr key={c.symbol} onClick={()=>window.open('/#/coin/'+c.symbol,'_blank','noopener,noreferrer')}><td>{i+1}. <b>{c.base}</b></td><td>{fmt(c.price)}</td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td>{cash(c.volume)}</td><td>{(c.funding*100).toFixed(4)}%</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td><td>{c.score}/100</td></tr>)}</tbody></table>{busy&&!coins.length&&<p>Loading Binance Futures market data…</p>}</div><p className="fine-print">Select a contract to open its research profile in a new tab. Signals refresh every 60 seconds using live 1-hour Futures candles. This is market research only; no exchange orders are placed. Funding rate is context, not a trade recommendation.</p></section></>:tab==='Research insights'?<ResearchInsights coins={coins} lastSuccess={lastSuccess} error={err}/>:tab==='Data sources'?<ResearchSources coins={coins} lastSuccess={lastSuccess} error={err} busy={busy}/>:<AuditReports/>}</>}
<footer>NEW RESEARCH · BINANCE USDⓈ-M FUTURES DATA · CC BY-NC-SA 4.0</footer></div></main>{!detail&&<nav className="mobile-market-nav" aria-label="Primary navigation">
{[['⌂','Overview'],['▥','Research insights'],['◷','Data sources'],['▤','Audit reports']].map(([icon,label])=><button key={label} className={tab===label?'active':''} onClick={()=>setTab(label)}><span>{icon}</span><small>{label==='Research insights'?'Research':label==='Data sources'?'Sources':label==='Audit reports'?'Audits':'Home'}</small></button>)}
</nav>}</div>}
function Stat({label,value,detail}:{label:string;value:string;detail?:string}){return <div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>}


function ResearchInsights({coins,lastSuccess,error}:{coins:Coin[];lastSuccess:number;error:string}){
 if(!coins.length)return <section className="panel research-empty"><h2>Research insights are waiting for market data</h2><p>{error||'The dashboard has not received a successful market snapshot yet.'}</p><p className="fine-print">No synthetic or cached sample values are displayed. Use Refresh to retry the public market-data request.</p></section>;
 const bullish=coins.filter(c=>c.trend4h==='BULLISH').length;
 const bearish=coins.filter(c=>c.trend4h==='BEARISH').length;
 const volumeConfirmed=coins.filter(c=>c.relativeVolume>=1).length;
 const buys=coins.filter(c=>c.signal==='BUY').length;
 const sells=coins.filter(c=>c.signal==='SELL').length;
 const topMover=[...coins].sort((a,b)=>b.change-a.change)[0];
 const weakest=[...coins].sort((a,b)=>a.change-b.change)[0];
 const highestFunding=[...coins].sort((a,b)=>b.funding-a.funding)[0];
 const lowestFunding=[...coins].sort((a,b)=>a.funding-b.funding)[0];
 const highRsi=coins.filter(c=>c.rsi>=70).length;
 const lowRsi=coins.filter(c=>c.rsi<=30).length;
 return <div className="research-page">
  <section className="panel research-intro"><div><h2>Live Futures research insights</h2><p>Computed from the current top-volume USDT perpetual market snapshot. These are descriptive observations, not predictions or trade instructions.</p></div><div className="research-snapshot"><span>Last successful snapshot received</span><b>{lastSuccess?new Date(lastSuccess).toLocaleString():'Timestamp unavailable'}</b></div></section>
  {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error} The last successful market snapshot is retained where available.</div>}
  <div className="research-stat-grid">
   <Stat label="Markets analyzed" value={String(coins.length)} detail="Valid 1h and 4h candle sets"/>
   <Stat label="Bullish 4h trend" value={bullish+' / '+coins.length} detail="Close above EMA20 above EMA50"/>
   <Stat label="Volume confirmed" value={volumeConfirmed+' / '+coins.length} detail="Latest 1h volume ≥ prior 19-bar average"/>
   <Stat label="Directional rule matches" value={buys+' BUY · '+sells+' SELL'} detail="Remaining markets classify as HOLD"/>
  </div>
  <section className="panel"><div className="panel-head"><div><h2>Market research matrix</h2><p>Indicators are calculated from completed 1h and 4h candles for each returned contract.</p></div><span className="tag">SOURCE-DERIVED</span></div>
   <div className="research-table-wrap"><table className="research-table"><thead><tr><th>CONTRACT</th><th>24H CHANGE</th><th>1H TREND</th><th>4H TREND</th><th>RSI 1H</th><th>RSI 4H</th><th>REL. VOLUME</th><th>ATR / PRICE</th><th>FUNDING</th><th>RULE</th></tr></thead><tbody>
    {coins.map(c=><tr key={c.symbol}><td><b>{c.base}/USDT</b><small>{cash(c.volume)} traded</small></td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td><span className={'trend-tag '+c.trend1h.toLowerCase()}>{c.trend1h}</span></td><td><span className={'trend-tag '+c.trend4h.toLowerCase()}>{c.trend4h}</span></td><td>{c.rsi.toFixed(1)}</td><td>{c.rsi4h.toFixed(1)}</td><td>{c.relativeVolume.toFixed(2)}×</td><td>{(c.atr/c.price*100).toFixed(2)}%</td><td>{(c.funding*100).toFixed(4)}%</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td></tr>)}
   </tbody></table></div>
   <p className="fine-print">Relative volume compares the latest hourly candle with the preceding 19 hourly candles. ATR/price is a normalized historical range measure. Funding is the current rate returned by the premium-index endpoint; it is not annualized.</p>
  </section>
  <section className="panel"><div className="panel-head"><div><h2>Automatically generated market observations</h2><p>Rule-based summaries of the retrieved snapshot; no AI-generated claims or hidden model scores.</p></div></div>
   <div className="research-observations">
    <article><span>4H MARKET BREADTH</span><b>{bullish} bullish · {bearish} bearish</b><small>{coins.length-bullish-bearish} mixed trend classifications.</small></article>
    <article><span>24H LEADER</span><b>{topMover.base} {topMover.change>=0?'+':''}{topMover.change.toFixed(2)}%</b><small>Largest 24h percentage move among the loaded top-volume contracts.</small></article>
    <article><span>24H LAGGARD</span><b>{weakest.base} {weakest.change.toFixed(2)}%</b><small>Smallest 24h percentage move among the loaded contracts.</small></article>
    <article><span>HIGHEST FUNDING</span><b>{highestFunding.base} {(highestFunding.funding*100).toFixed(4)}%</b><small>Highest current funding rate in this snapshot.</small></article>
    <article><span>LOWEST FUNDING</span><b>{lowestFunding.base} {(lowestFunding.funding*100).toFixed(4)}%</b><small>Lowest current funding rate in this snapshot.</small></article>
    <article><span>RSI EXTREMES</span><b>{highRsi} high · {lowRsi} low</b><small>1h RSI at or above 70, or at or below 30.</small></article>
   </div>
  </section>
  <p className="fine-print">Coverage is limited to the ten highest 24h quote-volume eligible USDT perpetual contracts returned by Binance Futures and to markets with valid 1h and 4h candles. A HOLD classification is not a neutral price forecast. The research score is a heuristic strength label, not a probability.</p>
 </div>;
}

function ResearchSources({coins,lastSuccess,error,busy}:{coins:Coin[];lastSuccess:number;error:string;busy:boolean}){
 const status=coins.length?(error?'PARTIAL DATA':'DATA RECEIVED'):busy?'CHECKING':error?'UNAVAILABLE':'WAITING';
 return <div className="research-page">
  <section className="panel research-intro"><div><h2>Research data sources</h2><p>Provider identity, endpoint coverage and the actual browser receipt time for the current market snapshot.</p></div><div className="research-snapshot"><span>Current source state</span><b>{status}</b></div></section>
  {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>}
  <section className="panel"><div className="source-row"><div><b>Binance USDⓈ-M Futures public REST API</b><small>Primary and currently only active source for this dashboard.</small></div><span className={'source-state '+(coins.length?(error?'partial':'available'):busy?'pending':'unavailable')}>{status}</span></div>
   <div className="source-endpoints"><div><b>GET /fapi/v1/time</b><span>Binance server clock used to exclude still-forming candles.</span></div><div><b>GET /fapi/v1/exchangeInfo</b><span>Eligible trading perpetual contracts and quote/base asset metadata.</span></div><div><b>GET /fapi/v1/ticker/24hr</b><span>Last price, 24-hour percentage change and quote-volume ranking.</span></div><div><b>GET /fapi/v1/premiumIndex</b><span>Current mark/index context and funding rate.</span></div><div><b>GET /fapi/v1/klines · 1h and 4h</b><span>OHLCV history used for RSI, EMA, ATR, trend and relative-volume calculations.</span></div></div>
   <div className="source-meta"><div><span>Successful markets</span><b>{coins.length} / 10 target</b></div><div><span>Last successful browser receipt</span><b>{lastSuccess?new Date(lastSuccess).toLocaleString():'No successful snapshot yet'}</b></div><div><span>Refresh target</span><b>60 seconds while page is open</b></div><div><span>Authentication</span><b>Not required for these public endpoints</b></div></div>
  </section>
  <section className="panel"><h2>Data quality and limitations</h2><ul className="source-limitations"><li>The timestamp above is when this browser received the successful response; it is not a provider event timestamp.</li><li>Only completed 1h and 4h candles are used for indicators; still-forming candles are excluded using Binance server time.</li><li>24-hour ticker and premium-index responses are snapshots. Candle timestamps describe OHLCV intervals and do not prove latest-trade freshness.</li><li>Only contracts with valid 1h and 4h candle responses enter the research matrix. Failed markets are omitted rather than filled with invented values.</li><li>Binance API access can vary by network, region, browser policy and provider availability. This dashboard currently has no alternate-source failover.</li><li>No private account endpoints, API credentials, order placement or automated trading are used.</li></ul></section>
  <section className="panel"><h2>Data license and attribution</h2><p className="fine-print">This dashboard uses public Binance USDⓈ-M Futures market data and derives research indicators from it. Binance’s API Market Data Terms state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use; redistributed derivative research must credit Binance and retain the same license. Commercial use requires a separate written Binance data license. If this project is monetized or used commercially, this data source must be disabled until the required written license is obtained. This website is not affiliated with or endorsed by Binance. <a href="https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf" target="_blank" rel="noopener noreferrer">Read Binance API Market Data Terms</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0 license</a>.</p><p className="fine-print">Attribution: Binance USDⓈ-M Futures public market data. Research calculations, rankings and indicators are derived by New Research; Binance does not endorse these outputs. The data license applies to the market data and derivative research, not automatically to this website’s source code.</p></section>
  <section className="panel"><h2>Additional research providers — not connected yet</h2><p className="fine-print">CoinGecko (aggregated asset market data), DefiLlama (DeFi protocol and TVL data), Coin Metrics (network fundamentals), and Glassnode/CryptoQuant (on-chain analytics) are not active sources in this website yet. No values from those providers are shown or implied. Any future integration must first pass licensing, free-tier, attribution, timestamp and availability checks.</p></section>
 </div>;
}


function AuditReports(){
 const [reports,setReports]=useState<AuditReport[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  fetch('/reports/index.json',{cache:'no-store'})
   .then(async response=>{
    if(!response.ok)throw new Error('Published report index is unavailable (HTTP '+response.status+').');
    const payload=await response.json();
    if(!Array.isArray(payload.reports))throw new Error('Published report index is invalid.');
    const valid=payload.reports.filter((item:any)=>item&&typeof item.id==='string'&&typeof item.title==='string'&&typeof item.date==='string'&&typeof item.summary==='string'&&typeof item.url==='string'&&/^https:\/\/github\.com\/subediujwal\/New-research\/blob\/website\/docs\/audits\/[A-Za-z0-9._-]+\.md$/.test(item.url));
    if(active)setReports(valid);
   })
   .catch(error=>{if(active)setError(error instanceof Error?error.message:'Unable to load published reports.');})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false};
 },[]);
 return <div className="research-page"><section className="panel audit-reports-panel">
  <h2>Published audit reports</h2>
  <p className="audit-reports-intro">Versioned repository audits with dated evidence and implementation follow-ups. These are software and data-quality audits, not trading signals.</p>
  {loading?<p className="fine-print">Loading published reports…</p>:error?<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>:reports.length?<div className="audit-report-list">{reports.map(report=><article className="audit-report-card" key={report.id}><div className="audit-report-meta">{report.date} · RESEARCH AUDIT</div><h3>{report.title}</h3><p>{report.summary}</p><a href={report.url} target="_blank" rel="noopener noreferrer">Read full audit on GitHub <ExternalLink size={12}/></a></article>)}</div>:<p className="fine-print">No audit reports have been published yet.</p>}
 </section></div>;
}
+fmt(item.price):'Waiting for data'}</strong><div className={item?(item.change>=0?'positive':'negative'):'market-muted'}>{item?(item.change>=0?'+':'')+item.change.toFixed(2)+'%':'No verified snapshot yet'} <small>24h change</small></div>
<p>Public Futures ticker · received {lastSuccess?new Date(lastSuccess).toLocaleTimeString():'not yet received'} · refreshes every 60s</p></article>)}
</section>}
<div className="stat-grid"><Stat label="Markets ranked" value={String(coins.length)} detail="USDT perpetual contracts"/><Stat label="BUY signals" value={String(coins.filter(x=>x.signal==='BUY').length)} detail="Hourly rule match"/><Stat label="SELL signals" value={String(coins.filter(x=>x.signal==='SELL').length)} detail="Hourly rule match"/><Stat label="Last successful data" value={lastSuccess?new Date(lastSuccess).toLocaleTimeString():updated?'No data yet':'Loading'} detail="Snapshot receipt time"/></div>{tab==='Overview'?<><TradingViewMarketPanel/><section className="panel"><div className="panel-head"><div><h2>Top 10 Futures research coins</h2><p>All eligible USDT perpetuals · sorted by 24-hour quote volume.</p></div><span className="tag">LIVE FUTURES</span></div><div className="coin-table-wrap"><table className="coin-table"><thead><tr><th># / CONTRACT</th><th>MARKET PRICE</th><th>24H CHANGE</th><th>24H TRADED</th><th>FUNDING</th><th>SIGNAL</th><th>SCORE</th></tr></thead><tbody>{coins.map((c,i)=><tr key={c.symbol} onClick={()=>window.open('/#/coin/'+c.symbol,'_blank','noopener,noreferrer')}><td>{i+1}. <b>{c.base}</b></td><td>{fmt(c.price)}</td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td>{cash(c.volume)}</td><td>{(c.funding*100).toFixed(4)}%</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td><td>{c.score}/100</td></tr>)}</tbody></table>{busy&&!coins.length&&<p>Loading Binance Futures market data…</p>}</div><p className="fine-print">Select a contract to open its research profile in a new tab. Signals refresh every 60 seconds using live 1-hour Futures candles. This is market research only; no exchange orders are placed. Funding rate is context, not a trade recommendation.</p></section></>:tab==='Research insights'?<ResearchInsights coins={coins} lastSuccess={lastSuccess} error={err}/>:tab==='Data sources'?<ResearchSources coins={coins} lastSuccess={lastSuccess} error={err} busy={busy}/>:<AuditReports/>}</>}
<footer>NEW RESEARCH · BINANCE USDⓈ-M FUTURES DATA · CC BY-NC-SA 4.0</footer></div></main></div>}
function Stat({label,value,detail}:{label:string;value:string;detail?:string}){return <div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>}


function ResearchInsights({coins,lastSuccess,error}:{coins:Coin[];lastSuccess:number;error:string}){
 if(!coins.length)return <section className="panel research-empty"><h2>Research insights are waiting for market data</h2><p>{error||'The dashboard has not received a successful market snapshot yet.'}</p><p className="fine-print">No synthetic or cached sample values are displayed. Use Refresh to retry the public market-data request.</p></section>;
 const bullish=coins.filter(c=>c.trend4h==='BULLISH').length;
 const bearish=coins.filter(c=>c.trend4h==='BEARISH').length;
 const volumeConfirmed=coins.filter(c=>c.relativeVolume>=1).length;
 const buys=coins.filter(c=>c.signal==='BUY').length;
 const sells=coins.filter(c=>c.signal==='SELL').length;
 const topMover=[...coins].sort((a,b)=>b.change-a.change)[0];
 const weakest=[...coins].sort((a,b)=>a.change-b.change)[0];
 const highestFunding=[...coins].sort((a,b)=>b.funding-a.funding)[0];
 const lowestFunding=[...coins].sort((a,b)=>a.funding-b.funding)[0];
 const highRsi=coins.filter(c=>c.rsi>=70).length;
 const lowRsi=coins.filter(c=>c.rsi<=30).length;
 return <div className="research-page">
  <section className="panel research-intro"><div><h2>Live Futures research insights</h2><p>Computed from the current top-volume USDT perpetual market snapshot. These are descriptive observations, not predictions or trade instructions.</p></div><div className="research-snapshot"><span>Last successful snapshot received</span><b>{lastSuccess?new Date(lastSuccess).toLocaleString():'Timestamp unavailable'}</b></div></section>
  {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error} The last successful market snapshot is retained where available.</div>}
  <div className="research-stat-grid">
   <Stat label="Markets analyzed" value={String(coins.length)} detail="Valid 1h and 4h candle sets"/>
   <Stat label="Bullish 4h trend" value={bullish+' / '+coins.length} detail="Close above EMA20 above EMA50"/>
   <Stat label="Volume confirmed" value={volumeConfirmed+' / '+coins.length} detail="Latest 1h volume ≥ prior 19-bar average"/>
   <Stat label="Directional rule matches" value={buys+' BUY · '+sells+' SELL'} detail="Remaining markets classify as HOLD"/>
  </div>
  <section className="panel"><div className="panel-head"><div><h2>Market research matrix</h2><p>Indicators are calculated from completed 1h and 4h candles for each returned contract.</p></div><span className="tag">SOURCE-DERIVED</span></div>
   <div className="research-table-wrap"><table className="research-table"><thead><tr><th>CONTRACT</th><th>24H CHANGE</th><th>1H TREND</th><th>4H TREND</th><th>RSI 1H</th><th>RSI 4H</th><th>REL. VOLUME</th><th>ATR / PRICE</th><th>FUNDING</th><th>RULE</th></tr></thead><tbody>
    {coins.map(c=><tr key={c.symbol}><td><b>{c.base}/USDT</b><small>{cash(c.volume)} traded</small></td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td><span className={'trend-tag '+c.trend1h.toLowerCase()}>{c.trend1h}</span></td><td><span className={'trend-tag '+c.trend4h.toLowerCase()}>{c.trend4h}</span></td><td>{c.rsi.toFixed(1)}</td><td>{c.rsi4h.toFixed(1)}</td><td>{c.relativeVolume.toFixed(2)}×</td><td>{(c.atr/c.price*100).toFixed(2)}%</td><td>{(c.funding*100).toFixed(4)}%</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td></tr>)}
   </tbody></table></div>
   <p className="fine-print">Relative volume compares the latest hourly candle with the preceding 19 hourly candles. ATR/price is a normalized historical range measure. Funding is the current rate returned by the premium-index endpoint; it is not annualized.</p>
  </section>
  <section className="panel"><div className="panel-head"><div><h2>Automatically generated market observations</h2><p>Rule-based summaries of the retrieved snapshot; no AI-generated claims or hidden model scores.</p></div></div>
   <div className="research-observations">
    <article><span>4H MARKET BREADTH</span><b>{bullish} bullish · {bearish} bearish</b><small>{coins.length-bullish-bearish} mixed trend classifications.</small></article>
    <article><span>24H LEADER</span><b>{topMover.base} {topMover.change>=0?'+':''}{topMover.change.toFixed(2)}%</b><small>Largest 24h percentage move among the loaded top-volume contracts.</small></article>
    <article><span>24H LAGGARD</span><b>{weakest.base} {weakest.change.toFixed(2)}%</b><small>Smallest 24h percentage move among the loaded contracts.</small></article>
    <article><span>HIGHEST FUNDING</span><b>{highestFunding.base} {(highestFunding.funding*100).toFixed(4)}%</b><small>Highest current funding rate in this snapshot.</small></article>
    <article><span>LOWEST FUNDING</span><b>{lowestFunding.base} {(lowestFunding.funding*100).toFixed(4)}%</b><small>Lowest current funding rate in this snapshot.</small></article>
    <article><span>RSI EXTREMES</span><b>{highRsi} high · {lowRsi} low</b><small>1h RSI at or above 70, or at or below 30.</small></article>
   </div>
  </section>
  <p className="fine-print">Coverage is limited to the ten highest 24h quote-volume eligible USDT perpetual contracts returned by Binance Futures and to markets with valid 1h and 4h candles. A HOLD classification is not a neutral price forecast. The research score is a heuristic strength label, not a probability.</p>
 </div>;
}

function ResearchSources({coins,lastSuccess,error,busy}:{coins:Coin[];lastSuccess:number;error:string;busy:boolean}){
 const status=coins.length?(error?'PARTIAL DATA':'DATA RECEIVED'):busy?'CHECKING':error?'UNAVAILABLE':'WAITING';
 return <div className="research-page">
  <section className="panel research-intro"><div><h2>Research data sources</h2><p>Provider identity, endpoint coverage and the actual browser receipt time for the current market snapshot.</p></div><div className="research-snapshot"><span>Current source state</span><b>{status}</b></div></section>
  {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>}
  <section className="panel"><div className="source-row"><div><b>Binance USDⓈ-M Futures public REST API</b><small>Primary and currently only active source for this dashboard.</small></div><span className={'source-state '+(coins.length?(error?'partial':'available'):busy?'pending':'unavailable')}>{status}</span></div>
   <div className="source-endpoints"><div><b>GET /fapi/v1/time</b><span>Binance server clock used to exclude still-forming candles.</span></div><div><b>GET /fapi/v1/exchangeInfo</b><span>Eligible trading perpetual contracts and quote/base asset metadata.</span></div><div><b>GET /fapi/v1/ticker/24hr</b><span>Last price, 24-hour percentage change and quote-volume ranking.</span></div><div><b>GET /fapi/v1/premiumIndex</b><span>Current mark/index context and funding rate.</span></div><div><b>GET /fapi/v1/klines · 1h and 4h</b><span>OHLCV history used for RSI, EMA, ATR, trend and relative-volume calculations.</span></div></div>
   <div className="source-meta"><div><span>Successful markets</span><b>{coins.length} / 10 target</b></div><div><span>Last successful browser receipt</span><b>{lastSuccess?new Date(lastSuccess).toLocaleString():'No successful snapshot yet'}</b></div><div><span>Refresh target</span><b>60 seconds while page is open</b></div><div><span>Authentication</span><b>Not required for these public endpoints</b></div></div>
  </section>
  <section className="panel"><h2>Data quality and limitations</h2><ul className="source-limitations"><li>The timestamp above is when this browser received the successful response; it is not a provider event timestamp.</li><li>Only completed 1h and 4h candles are used for indicators; still-forming candles are excluded using Binance server time.</li><li>24-hour ticker and premium-index responses are snapshots. Candle timestamps describe OHLCV intervals and do not prove latest-trade freshness.</li><li>Only contracts with valid 1h and 4h candle responses enter the research matrix. Failed markets are omitted rather than filled with invented values.</li><li>Binance API access can vary by network, region, browser policy and provider availability. This dashboard currently has no alternate-source failover.</li><li>No private account endpoints, API credentials, order placement or automated trading are used.</li></ul></section>
  <section className="panel"><h2>Data license and attribution</h2><p className="fine-print">This dashboard uses public Binance USDⓈ-M Futures market data and derives research indicators from it. Binance’s API Market Data Terms state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use; redistributed derivative research must credit Binance and retain the same license. Commercial use requires a separate written Binance data license. If this project is monetized or used commercially, this data source must be disabled until the required written license is obtained. This website is not affiliated with or endorsed by Binance. <a href="https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf" target="_blank" rel="noopener noreferrer">Read Binance API Market Data Terms</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0 license</a>.</p><p className="fine-print">Attribution: Binance USDⓈ-M Futures public market data. Research calculations, rankings and indicators are derived by New Research; Binance does not endorse these outputs. The data license applies to the market data and derivative research, not automatically to this website’s source code.</p></section>
  <section className="panel"><h2>Additional research providers — not connected yet</h2><p className="fine-print">CoinGecko (aggregated asset market data), DefiLlama (DeFi protocol and TVL data), Coin Metrics (network fundamentals), and Glassnode/CryptoQuant (on-chain analytics) are not active sources in this website yet. No values from those providers are shown or implied. Any future integration must first pass licensing, free-tier, attribution, timestamp and availability checks.</p></section>
 </div>;
}


function AuditReports(){
 const [reports,setReports]=useState<AuditReport[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  fetch('/reports/index.json',{cache:'no-store'})
   .then(async response=>{
    if(!response.ok)throw new Error('Published report index is unavailable (HTTP '+response.status+').');
    const payload=await response.json();
    if(!Array.isArray(payload.reports))throw new Error('Published report index is invalid.');
    const valid=payload.reports.filter((item:any)=>item&&typeof item.id==='string'&&typeof item.title==='string'&&typeof item.date==='string'&&typeof item.summary==='string'&&typeof item.url==='string'&&/^https:\/\/github\.com\/subediujwal\/New-research\/blob\/website\/docs\/audits\/[A-Za-z0-9._-]+\.md$/.test(item.url));
    if(active)setReports(valid);
   })
   .catch(error=>{if(active)setError(error instanceof Error?error.message:'Unable to load published reports.');})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false};
 },[]);
 return <div className="research-page"><section className="panel audit-reports-panel">
  <h2>Published audit reports</h2>
  <p className="audit-reports-intro">Versioned repository audits with dated evidence and implementation follow-ups. These are software and data-quality audits, not trading signals.</p>
  {loading?<p className="fine-print">Loading published reports…</p>:error?<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>:reports.length?<div className="audit-report-list">{reports.map(report=><article className="audit-report-card" key={report.id}><div className="audit-report-meta">{report.date} · RESEARCH AUDIT</div><h3>{report.title}</h3><p>{report.summary}</p><a href={report.url} target="_blank" rel="noopener noreferrer">Read full audit on GitHub <ExternalLink size={12}/></a></article>)}</div>:<p className="fine-print">No audit reports have been published yet.</p>}
 </section></div>;
}
