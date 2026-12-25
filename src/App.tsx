import {useCallback,useEffect,useRef,useState} from 'react';
import {isValidFuturesSymbol,buildFuturesResearch,rankMarketMovers} from './research-engine.js';
import {RefreshCw,ExternalLink,Activity,AlertTriangle,Menu,X} from 'lucide-react';
import GlobalCoinSearch from './GlobalCoinSearch';
const api='https://fapi.binance.com/fapi/v1';
const researchApiBase=(import.meta.env.VITE_API_BASE_URL||'https://crypto-live-data-network-api.onrender.com').replace(/\/+$/,'');
const stable=new Set(['USDC','USDT','BUSD','FDUSD','TUSD','DAI','USDE','USTC','USDS','EUR','EURI']);
type Bar={time:number;closeTime:number;open:number;high:number;low:number;close:number;volume:number};
type Coin={symbol:string;base:string;price:number;change:number;volume:number;signal:string;score:number;rsi:number;rsi4h:number;rsi1d:number|null;ema20:number;ema50:number;funding:number;atr:number;stop:number;target:number;trend4h:string;trend1h:string;trend1d:string;relativeVolume:number;latest4hCloseTime:number;latest1dCloseTime:number|null;bars:Bar[];bars4h:Bar[];bars1d:Bar[];tradeVerified:boolean;tradePriceAligned:boolean;tradeAgeMs:number|null;tradeTime:number|null;tradeReceivedAt:number|null;tradeError:string|null;bidPrice:number|null;askPrice:number|null;bidQty:number|null;askQty:number|null;spreadBps:number|null;bidNotionalUsd:number|null;askNotionalUsd:number|null;bookTime:number|null;bookReceivedAt:number|null;bookAgeMs:number|null;bookFresh:boolean;bookError:string|null;signalReasons:string[]};
type AuditReport={id:string;title:string;date:string;summary:string;url:string};
type Mover={symbol:string;base:string;price:number;change:number;quoteVolume:number};
const fmt=(n:number)=>n>=1000?n.toLocaleString('en-US',{maximumFractionDigits:2}):n>=1?n.toFixed(3):n.toFixed(6);
const cash=(n:number)=>n>=1e9?'USD '+(n/1e9).toFixed(2)+'B':n>=1e6?'USD '+(n/1e6).toFixed(1)+'M':n>=1e3?'USD '+(n/1e3).toFixed(1)+'K':'USD '+n.toFixed(2);
async function fetchJsonResult(url:string,timeoutMs=12_000):Promise<{response:Response|null;data:any;error:string}>{
 const controller=new AbortController();
 const timeout=window.setTimeout(()=>controller.abort(),timeoutMs);
 try{const response=await fetch(url,{signal:controller.signal});const data=response.ok?await response.json():null;return {response,data,error:''};}
 catch(error){return {response:null,data:null,error:error instanceof Error?(error.name==='AbortError'?'Request timed out after 12 seconds.':error.message):'Network request failed'};}
 finally{window.clearTimeout(timeout);}
}
function responseMessage(label:string,result:{response:Response|null;error:string}){
 if(!result.response)return label+' request failed: '+(result.error||'network error');
 const status=result.response.status;
 if(status===451||status===403)return label+' restricted from this network or region (HTTP '+status+').';
 if(status===429){const wait=result.response.headers.get('Retry-After');return label+' rate limit reached (HTTP 429).'+(wait?' Retry after '+wait+' seconds.':'');}
 return label+' unavailable (HTTP '+status+').';
}
export default function App(){const [mobileNavOpen,setMobileNavOpen]=useState(false),menuButtonRef=useRef<HTMLButtonElement>(null);const [coins,setCoins]=useState<Coin[]>([]),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[updated,setUpdated]=useState(0),[lastSuccess,setLastSuccess]=useState(0),[tab,setTab]=useState('Research insights'),[futuresSymbolByBase,setFuturesSymbolByBase]=useState<Record<string,string>>({}),[marketMovers,setMarketMovers]=useState<{gainers:Mover[];losers:Mover[]}>({gainers:[],losers:[]});
const detail=window.location.hash.startsWith('#/coin/'),symbol=(window.location.hash.split('/').pop()||'').toUpperCase();
const [detailCoin,setDetailCoin]=useState<Coin|null>(null),[detailError,setDetailError]=useState(''),[detailBusy,setDetailBusy]=useState(false),[detailReload,setDetailReload]=useState(0);
const refreshInFlight=useRef(false);
useEffect(()=>{
 if(!mobileNavOpen)return;
 const handleKeyDown=(event:KeyboardEvent)=>{
  if(event.key==='Escape'){
   setMobileNavOpen(false);
   menuButtonRef.current?.focus();
  }
 };
 window.addEventListener('keydown',handleKeyDown);
 return()=>window.removeEventListener('keydown',handleKeyDown);
},[mobileNavOpen]);
const refresh=useCallback(async()=>{
 if(refreshInFlight.current)return;
 refreshInFlight.current=true;setBusy(true);setErr('');
 try{
  const [exr,tr,pr,trm,bookr]=await Promise.all([
   fetchJsonResult(api+'/exchangeInfo'),fetchJsonResult(api+'/ticker/24hr'),
   fetchJsonResult(api+'/premiumIndex'),fetchJsonResult(api+'/time'),
   fetchJsonResult(api+'/ticker/bookTicker')
  ]);
  const failed=[exr,tr,pr,trm].find(result=>!result.response?.ok);
  if(failed)throw new Error(responseMessage('Binance Futures snapshot',failed));
  const ex=exr.data,tickers=tr.data,premiums=pr.data,clock=trm.data;
  const candleServerTime=Number(clock.serverTime);
  if(!Number.isFinite(candleServerTime))throw Error('Binance server time unavailable; completed candles cannot be verified.');
  const bookRows=bookr.response?.ok&&Array.isArray(bookr.data)?bookr.data:[];
  const bookMap=new Map(bookRows.filter((b:any)=>b&&typeof b.symbol==='string').map((b:any)=>[b.symbol,b]));
  const bookReceivedAt=Date.now();
  const bookError=bookr.response?.ok?'':responseMessage('Binance Futures best bid/ask',bookr);
  const eligible=ex.symbols.filter((s:any)=>s.status==='TRADING'&&s.contractType==='PERPETUAL'&&s.quoteAsset==='USDT'&&!stable.has(s.baseAsset));
  const allowed=new Set<string>(eligible.map((s:any)=>String(s.symbol)));
  const baseMap:Record<string,string>={};
  eligible.forEach((s:any)=>{baseMap[String(s.baseAsset).toUpperCase()]=s.symbol;});
  setFuturesSymbolByBase(baseMap);
  const premiumMap=new Map(premiums.map((p:any)=>[p.symbol,p]));
  const ranked=tickers.filter((t:any)=>allowed.has(t.symbol)&&Number(t.quoteVolume)>0).sort((a:any,b:any)=>Number(b.quoteVolume)-Number(a.quoteVolume)).slice(0,10);
  const rows=await Promise.all(ranked.map(async(t:any)=>{
   const [k,k4,k1d,tradeResult]=await Promise.all([
    fetchJsonResult(api+'/klines?symbol='+t.symbol+'&interval=1h&limit=100'),
    fetchJsonResult(api+'/klines?symbol='+t.symbol+'&interval=4h&limit=100'),
    fetchJsonResult(api+'/klines?symbol='+t.symbol+'&interval=1d&limit=100'),
    fetchJsonResult(api+'/trades?symbol='+t.symbol+'&limit=1')
   ]);
   if(!k.response?.ok||!k4.response?.ok)return null;
   return {
    ticker:t,raw1h:k.data,raw4h:k4.data,raw1d:k1d.response?.ok?k1d.data:[],
    funding:premiumMap.get(t.symbol),trades:tradeResult.response?.ok?tradeResult.data:[],
    tradeSymbol:t.symbol,tradeReceivedAt:Date.now(),
    bookTicker:bookMap.get(t.symbol)||null,bookError,
    tradeError:tradeResult.response?.ok?'':responseMessage('Latest Futures trade',tradeResult),
    dailyError:k1d.response?.ok?'':responseMessage('1d Futures candles',k1d)
   };
  }));
  const tradeClock=await fetchJsonResult(api+'/time');
  const tradeServerTime=tradeClock.response?.ok?Number(tradeClock.data?.serverTime):NaN;
  const tradeClockError=Number.isFinite(tradeServerTime)?'':(tradeClock.response?.ok?'Binance server time response was invalid for latest-trade freshness.':responseMessage('Binance server time for trade freshness',tradeClock));
  const moverRanking=rankMarketMovers(tickers,allowed,10);
  const valid=rows.filter(Boolean).map((row:any)=>buildFuturesResearch({
   ...row,candleServerTime,tradeServerTime,
   bookServerTime:tradeServerTime,bookReceivedAt,
   tradeError:row.tradeError||tradeClockError
  })).filter((x):x is Coin=>!!x);
  if(!valid.length)throw Error('No eligible USDT perpetual Futures markets returned valid completed 1h/4h candles.');
  setCoins(valid);setMarketMovers(moverRanking);setLastSuccess(Date.now());
  const unverified=valid.filter(c=>!c.tradeVerified||!c.tradePriceAligned).length;
  if(valid.length<10)setErr('Partial snapshot: some 1h/4h candle requests failed; only contracts with valid completed 1h/4h candles are displayed.');
  else if(unverified)setErr(unverified+' of '+valid.length+' markets have missing/stale trade evidence or a material trade-to-candle price gap. Their directional scenario is forced to HOLD.');
 }catch(e){setErr(e instanceof Error?e.message:'Unable to load Futures data. The last successful snapshot, if any, is retained.');}
 finally{setUpdated(Date.now());setBusy(false);refreshInFlight.current=false;}
},[]);
useEffect(()=>{if(detail)return;refresh();const id=window.setInterval(refresh,60000);return()=>window.clearInterval(id)},[refresh,detail]);
useEffect(()=>{
 if(!detail){setDetailCoin(null);setDetailError('');setDetailBusy(false);return;}
 if(!isValidFuturesSymbol(symbol)){setDetailCoin(null);setDetailError('Invalid Futures contract symbol.');setDetailBusy(false);return;}
 let active=true;
 setDetailCoin(null);setDetailError('');setDetailBusy(true);
 const load=async()=>{
  try{
   const q=encodeURIComponent(symbol);
   const urls=[
    api+'/time',
    api+'/ticker/24hr?symbol='+q,
    api+'/premiumIndex?symbol='+q,
    api+'/klines?symbol='+q+'&interval=1h&limit=100',
    api+'/klines?symbol='+q+'&interval=4h&limit=100',
    api+'/klines?symbol='+q+'&interval=1d&limit=100',
    api+'/trades?symbol='+q+'&limit=1'
   ];
   const [clock,ticker,premium,raw1h,raw4h,raw1d,trades]=await Promise.all(urls.map(fetchJsonResult));
   const mandatory=[clock,ticker,premium,raw1h,raw4h];
   const failed=mandatory.find(result=>!result.response?.ok);
   if(failed)throw new Error(responseMessage('Binance Futures profile data',failed));
   const candleServerTime=Number(clock.data?.serverTime);
   if(!Number.isFinite(candleServerTime))throw new Error('Binance server time unavailable; completed candles cannot be verified.');
   const tradeClock=await fetchJsonResult(api+'/time');
   const tradeServerTime=tradeClock.response?.ok?Number(tradeClock.data?.serverTime):NaN;
   const tradeClockError=Number.isFinite(tradeServerTime)?'':(tradeClock.response?.ok?'Binance server time response was invalid for latest-trade freshness.':responseMessage('Binance server time for trade freshness',tradeClock));
   const result=buildFuturesResearch({
    ticker:ticker.data,raw1h:raw1h.data,raw4h:raw4h.data,
    raw1d:raw1d.response?.ok?raw1d.data:[],
    funding:premium.data,
    trades:trades.response?.ok?trades.data:[],
    tradeSymbol:symbol,candleServerTime,tradeServerTime,tradeReceivedAt:Date.now(),
    tradeError:trades.response?.ok?tradeClockError:responseMessage('Latest Futures trade',trades),
    dailyError:raw1d.response?.ok?'':responseMessage('1d Futures candles',raw1d)
   });
   if(!result)throw new Error('Insufficient valid completed 1h/4h candle history for '+symbol+'.');
   if(active)setDetailCoin(result);
  }catch(error){if(active)setDetailError(error instanceof Error?error.message:'Unable to load this Futures profile.');}
  finally{if(active)setDetailBusy(false);}
 };
 load();
 return()=>{active=false};
},[detail,symbol,detailReload]);
const coin=coins.find(x=>x.symbol===symbol)||detailCoin;
const bidNotionalUsd=coin?.bidNotionalUsd??null;
const askNotionalUsd=coin?.askNotionalUsd??null;
const moverUpdatedAt=lastSuccess;
const gainers=marketMovers.gainers;
const losers=marketMovers.losers;
return <div className="shell"><aside className={'sidebar'+(mobileNavOpen?' open':'')} id="primary-navigation" aria-label="Primary navigation"><div className="brand"><div className="brand-mark"><Activity/></div><div><b>new research</b><span>FUTURES INTELLIGENCE</span></div><button type="button" className="close-nav" aria-label="Close navigation" onClick={()=>{setMobileNavOpen(false);menuButtonRef.current?.focus();}}><X size={17}/></button></div><div className="workspace-switch">USDⓈ-M PERPETUALS</div>{[{value:'Research insights',label:'Home'},{value:'Market',label:'Global Market Coin'},{value:'Hourly Analysis',label:'Hourly Analysis'},{value:'Data sources',label:'Data sources'},{value:'Audit reports',label:'Audit reports'}].map(({value,label})=><button type="button" key={value} aria-current={tab===value?'page':undefined} className={'nav-item '+(tab===value?'active':'')} onClick={()=>{setTab(value);setMobileNavOpen(false);menuButtonRef.current?.focus();}}>{label}</button>)}</aside>{mobileNavOpen&&<button type="button" className="nav-backdrop" aria-label="Close navigation" onClick={()=>{setMobileNavOpen(false);menuButtonRef.current?.focus();}}/>}<main className="main"><header className="topbar"><button type="button" ref={menuButtonRef} className="menu-btn" aria-label="Open navigation" aria-controls="primary-navigation" aria-expanded={mobileNavOpen} onClick={()=>setMobileNavOpen(true)}><Menu size={18}/></button><div className="crumb">Workspace / <b>{detail?symbol:tab==='Research insights'?'Home':tab==='Market'?'Global Market Coin':tab}</b></div>{tab!=='Hourly Analysis'&&(<button className="outline" onClick={detail?()=>setDetailReload(value=>value+1):refresh} disabled={detail?detailBusy:busy}><RefreshCw size={14}/> Refresh</button>)}</header><div className="content">
{detail?<><div className="welcome-row"><div><div className="eyebrow">LIVE FUTURES RESEARCH PROFILE</div><h1>{symbol.replace('USDT','')} / USDT</h1><p className="subhead">Binance USDⓈ-M perpetual Futures · completed 1h/4h/1d evidence and latest trade verification</p></div><button className="outline" onClick={()=>location.href='/'}>Back to dashboard</button></div>{coin?<><div className="stat-grid"><Stat label="Last price" value={'USD '+fmt(coin.price)}/><Stat label="24h change" value={coin.change.toFixed(2)+'%'}/><Stat label="24h Futures volume" value={cash(coin.volume)}/><Stat label="Funding rate" value={(coin.funding*100).toFixed(4)+'%'}/><Stat label="Bid/ask spread" value={coin.spreadBps===null?'Unavailable':coin.spreadBps.toFixed(2)+' bps'} detail={coin.bookFresh?'Fresh top-of-book snapshot':coin.bookError||'Stale/unverified'}/></div><div className="signal-banner"><span className={'signal-pill '+coin.signal.toLowerCase()}>{coin.signal}</span><b>{coin.signal==='HOLD'?'No eligible directional scenario':'Evidence score: '+coin.score+'/100'}</b><span>{coin.tradeVerified?(coin.tradePriceAligned?'Latest trade verified · price aligned':'Latest trade verified · price gap'):'Latest trade not verified'} · Not an order instruction</span></div><section className="panel"><h2>Hourly Futures candlestick chart</h2><div className="candle-chart"><svg viewBox="0 0 900 300" preserveAspectRatio="none">{coin.bars.slice(-70).map((c,i)=>{const a=coin.bars.slice(-70),lo=Math.min(...a.map(x=>x.low)),hi=Math.max(...a.map(x=>x.high)),y=(v:number)=>275-(v-lo)/(hi-lo||1)*245,x=12+i*12.5,up=c.close>=c.open;return <g key={c.time} stroke={up?'#35c99a':'#ef7183'}><line x1={x+4} x2={x+4} y1={y(c.high)} y2={y(c.low)} strokeWidth="1.3"/><rect x={x} y={Math.min(y(c.open),y(c.close))} width="8" height={Math.max(2,Math.abs(y(c.open)-y(c.close)))} fill={up?'#35c99a':'#ef7183'} stroke="none"/></g>})}</svg></div><p className="fine-print">Directional scenarios require completed 1h, 4h and 1d candles plus a fresh latest Futures trade. Last 1h close: {new Date(coin.bars.at(-1)!.closeTime).toLocaleString()} · 4h close: {new Date(coin.latest4hCloseTime).toLocaleString()} · 1d close: {coin.latest1dCloseTime?new Date(coin.latest1dCloseTime).toLocaleString():'Unavailable'}.</p><p className="fine-print">Latest Futures trade event: {coin.tradeTime?new Date(coin.tradeTime).toLocaleString():'Unavailable'} · exchange-clock age: {coin.tradeAgeMs===null?'Unavailable':Math.round(coin.tradeAgeMs/1000)+'s'} · browser receipt: {coin.tradeReceivedAt?new Date(coin.tradeReceivedAt).toLocaleString():'Unavailable'} · status: {coin.tradeVerified?(coin.tradePriceAligned?'verified and price-aligned':'verified but price gap'):'not verified'}.</p><p className="fine-print">1h trend: {coin.trend1h} · 4h trend: {coin.trend4h} · 1d trend: {coin.trend1d} · RSI 1h/4h/1d: {coin.rsi.toFixed(1)} / {coin.rsi4h.toFixed(1)} / {coin.rsi1d===null?'—':coin.rsi1d.toFixed(1)} · relative 1h volume: {coin.relativeVolume.toFixed(2)}× · 4h ATR(14): {fmt(coin.atr)} · ATR/price: {(coin.atr/coin.price*100).toFixed(2)}%</p><p className="fine-print">Best bid/ask: {coin.bidPrice===null||coin.askPrice===null?'Unavailable':fmt(coin.bidPrice)+' / '+fmt(coin.askPrice)} · spread: {coin.spreadBps===null?'Unavailable':coin.spreadBps.toFixed(2)+' bps'} · top-of-book bid/ask notional: {bidNotionalUsd===null||askNotionalUsd===null?'Unavailable':cash(bidNotionalUsd)+' / '+cash(askNotionalUsd)} · book event: {coin.bookTime?new Date(coin.bookTime).toLocaleString():'Unavailable'} · browser receipt: {coin.bookReceivedAt?new Date(coin.bookReceivedAt).toLocaleString():'Unavailable'} · exchange-clock age: {coin.bookAgeMs===null?'Unavailable':Math.round(coin.bookAgeMs/1000)+'s'} · status: {coin.bookFresh?'fresh':coin.bookError||'stale/unverified'}. Spread is context only; no unvalidated spread threshold is used to create a BUY/SELL signal.</p></section><section className="panel"><h2>Illustrative risk levels</h2><p className="fine-print">Stop reference: {coin.stop?fmt(coin.stop):'Not set (HOLD)'} · Target reference: {coin.target?fmt(coin.target):'Not set (HOLD)'} · Based on 1.5× / 3× 4h ATR, not account-specific sizing.</p></section><section className="panel"><h2>Signal methodology</h2>{coin.signal==='HOLD'&&<div className="warning-banner"><AlertTriangle size={15}/><span>{coin.signalReasons.join(' ')}</span></div>}<p className="fine-print">BUY requires bullish completed 1h/4h/1d trends, 1h RSI 50–70, 4h and 1d RSI above 50, relative 1h volume ≥1.0×, and a same-symbol latest Futures trade no older than 30 seconds by Binance server time. SELL requires the inverse bearish conditions and 1h RSI 30–50. Missing/stale/future-dated trade, missing 1d history, conflicting trends, low volume or invalid risk levels force HOLD. Stop/target are illustrative 1.5×/3× 4h ATR; evidence score is a heuristic, not a probability or win rate. No orders are placed.</p></section></>:<p>{detailBusy?'Loading Futures research profile…':detailError||'Unable to load this Futures profile.'}</p>}</>:<>{tab==='Market'&&<><div className="welcome-row"><div><div className="eyebrow">LIVE USDⓈ-M FUTURES RESEARCH</div><h1>Global Market Coin.</h1><p className="subhead">Global coin discovery, 24-hour Futures movers and the highest-volume perpetual contracts in one market workspace.</p></div><button className="outline" onClick={refresh} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>{err&&<div className="warning-banner"><AlertTriangle size={15}/>{err}</div>}<div className="stat-grid"><Stat label="Markets ranked" value={String(coins.length)} detail="USDT perpetual contracts"/><Stat label="BUY signals" value={String(coins.filter(x=>x.signal==='BUY').length)} detail="Hourly rule match"/><Stat label="SELL signals" value={String(coins.filter(x=>x.signal==='SELL').length)} detail="Hourly rule match"/><Stat label="Last successful data" value={lastSuccess?new Date(lastSuccess).toLocaleTimeString():updated?'No data yet':'Loading'} detail="Snapshot receipt time"/></div></>}{tab==='Hourly Analysis'?<HourlyAnalysis/>:tab==='Market'?<><GlobalCoinSearch futuresSymbolByBase={futuresSymbolByBase}/><div className="section-grid market-movers-grid"><MarketMoverList title="Top 10 Gainers" subtitle="Largest positive 24-hour change · eligible USDT perpetuals" items={gainers} updatedAt={moverUpdatedAt} stale={Boolean(err)} direction="up"/><MarketMoverList title="Top 10 Losers" subtitle="Largest negative 24-hour change · eligible USDT perpetuals" items={losers} updatedAt={moverUpdatedAt} stale={Boolean(err)} direction="down"/></div><section className="panel"><div className="panel-head"><div><h2>Top 10 Futures research coins</h2><p>All eligible USDT perpetuals · sorted by 24-hour quote volume.</p></div><span className="tag">LIVE FUTURES</span></div><div className="coin-table-wrap"><table className="coin-table"><thead><tr><th># / CONTRACT</th><th>MARKET PRICE</th><th>24H CHANGE</th><th>24H TRADED</th><th>SPREAD</th><th>FUNDING</th><th>TRADE CHECK</th><th>SIGNAL</th><th>SCORE</th></tr></thead><tbody>{coins.map((c,i)=><tr key={c.symbol} role="link" tabIndex={0} aria-label={'Open '+c.base+' Futures research profile in a new tab'} onClick={()=>window.open('/#/coin/'+c.symbol,'_blank','noopener,noreferrer')} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();window.open('/#/coin/'+c.symbol,'_blank','noopener,noreferrer');}}}><td>{i+1}. <b>{c.base}</b></td><td>{fmt(c.price)}</td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td>{cash(c.volume)}</td><td>{c.spreadBps===null?'Unavailable':c.spreadBps.toFixed(2)+' bps'} · {c.bookFresh?'Fresh · '+Math.round((c.bookAgeMs||0)/1000)+'s':'Unverified'}</td><td>{(c.funding*100).toFixed(4)}%</td><td>{c.tradeVerified?(c.tradePriceAligned?'Verified · '+Math.round((c.tradeAgeMs||0)/1000)+'s':'Price gap'):'Unverified'}</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td><td>{c.signal==='HOLD'?'—':c.score+'/100'}</td></tr>)}</tbody></table>{busy&&!coins.length&&<p>Loading Binance Futures market data…</p>}</div><p className="fine-print">Select a contract to open its research profile in a new tab. Signals refresh every 60 seconds using completed 1h/4h/1d Futures candles and a fresh latest-trade event verified against Binance server time. This is market research only; no exchange orders are placed. Funding rate is context, not a trade recommendation.</p></section></>:tab==='Research insights'?<ResearchInsights coins={coins} lastSuccess={lastSuccess} error={err}/>:tab==='Data sources'?<ResearchSources coins={coins} lastSuccess={lastSuccess} error={err} busy={busy}/>:<AuditReports/>}</>}
<footer>NEW RESEARCH · BINANCE USDⓈ-M FUTURES DATA · CC BY-NC-SA 4.0</footer></div></main></div>}


const HOURLY_ARCHIVE_BASE='https://raw.githubusercontent.com/subediujwal/New-research/main/docs/research/hourly/';
function archiveTime(value:any){
 const date=new Date(value);
 return value&&Number.isFinite(date.getTime())?date.toLocaleString():'Unavailable';
}
function archiveNumber(value:any,digits=2){
 const number=Number(value);
 return value!==null&&value!==undefined&&Number.isFinite(number)?number.toFixed(digits):'—';
}
function HourlyAnalysis(){
 const [report,setReport]=useState<any|null>(null);
 const [reportSource,setReportSource]=useState<'archive'|'on-demand'>('archive');
 const [history,setHistory]=useState<any[]>([]);
 const [status,setStatus]=useState<any|null>(null);
 const [loading,setLoading]=useState(true);
 const [liveLoading,setLiveLoading]=useState(false);
 const [error,setError]=useState('');
 const [liveError,setLiveError]=useState('');
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  let active=true;
  setLoading(true);setError('');
  const stamp=Date.now();
  Promise.all([
   fetchJsonResult(HOURLY_ARCHIVE_BASE+'latest.json?t='+stamp),
   fetchJsonResult(HOURLY_ARCHIVE_BASE+'history.json?t='+stamp),
   fetchJsonResult(HOURLY_ARCHIVE_BASE+'status.json?t='+stamp),
  ]).then(([latest,historyResult,statusResult])=>{
   if(!active)return;
   const validLatest=latest.response?.ok&&latest.data?.report_type==='hourly_market_research';
   if(validLatest){setReport(latest.data);setReportSource('archive');}
   setHistory(historyResult.response?.ok&&Array.isArray(historyResult.data?.reports)?historyResult.data.reports:[]);
   setStatus(statusResult.response?.ok?statusResult.data:null);
   if(!validLatest&&latest.response&&latest.response.status!==404)setError('The hourly archive could not be loaded (HTTP '+latest.response.status+').');
   else if(!validLatest&&latest.error)setError(latest.error);
  }).catch((reason)=>{
   if(active)setError(reason instanceof Error?reason.message:'Unable to load the hourly archive.');
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[reload]);
 const loadOnDemandReport=async()=>{
  if(liveLoading)return;
  setLiveLoading(true);setLiveError('');
  try{
   const result=await fetchJsonResult(researchApiBase+'/api/v1/research/hourly/latest',90_000);
   if(!result.response)setLiveError(responseMessage('On-demand hourly research',result));
   else if(!result.response.ok)setLiveError(responseMessage('On-demand hourly research',result));
   else if(!result.data||result.data.report_type!=='hourly_market_research')setLiveError('Live hourly research returned an unsupported report.');
   else{setReport(result.data);setReportSource('on-demand');setLiveError('');setError('');}
  }finally{setLiveLoading(false);}
 };
 const generatedMs=report?.generated_at?Date.parse(report.generated_at):NaN;
 const ageMs=Number.isFinite(generatedMs)?Math.max(0,Date.now()-generatedMs):null;
 const ttlSeconds=Number(report?.cache_ttl_seconds)>0?Number(report.cache_ttl_seconds):3600;
 const stale=ageMs===null||ageMs>ttlSeconds*1000;
 const rows=Array.isArray(report?.reports)?report.reports:[];
 const lastAttemptFailed=reportSource==='archive'&&status?.status==='unavailable';
 return <section className="hourly-archive">
  <div className="panel hourly-archive-head">
   <div><div className="eyebrow">HOURLY RESEARCH · ARCHIVE + ON-DEMAND</div><h2>Hourly market analysis</h2><p className="fine-print">One-hour Spot candle research · actual venue disclosed per market · cached on-demand report and durable archive · not a trade instruction.</p><p className="fine-print">The API returns its current cached snapshot (up to one hour); this action does not force an upstream refresh.</p></div>
   <div className="hourly-actions"><button className="outline" onClick={()=>setReload(value=>value+1)} disabled={loading}><RefreshCw size={13}/> {loading?'Loading…':'Reload archive'}</button><button className="outline" onClick={loadOnDemandReport} disabled={liveLoading}>{liveLoading?'Loading API report…':'Fetch on-demand report'}</button></div>
  </div>
  {lastAttemptFailed&&<div className="warning-banner"><AlertTriangle size={15}/><span>Latest archive attempt failed: {status.last_error||'No eligible Binance Spot report was available.'} {status.last_success_generated_at?'The previous successful report is retained.':''}</span></div>}
  {error&&<div className="warning-banner"><AlertTriangle size={15}/><span>{error}</span></div>}
  {liveError&&<div className="warning-banner"><AlertTriangle size={15}/><span>{liveError} The last available archive/report is retained.</span></div>}
  {reportSource==='on-demand'&&Array.isArray(report?.errors)&&report.errors.length>0&&<div className="warning-banner"><AlertTriangle size={15}/><span>Some markets are unavailable in this on-demand snapshot: {report.errors.map((item:any)=>item.symbol+': '+item.error).join(' · ')}</span></div>}
  {report&&<><div className="stat-grid hourly-archive-stats">
   <Stat label="Snapshot status" value={String(report.status||'unknown').toUpperCase()} detail={stale?'Snapshot is older than its cache lifetime':'Within configured cache lifetime'}/>
   <Stat label="Generated at" value={archiveTime(report.generated_at)} detail="Source report timestamp"/>
   <Stat label={reportSource==='archive'?'Archive published':'Source mode'} value={reportSource==='archive'?archiveTime(report.archive?.published_at):'On-demand API'} detail={reportSource==='archive'?'GitHub archive commit time':'Cached API snapshot'}/>
   <Stat label="Market coverage" value={rows.length+'/'+(Array.isArray(report.coverage)?report.coverage.length:rows.length)} detail={reportSource==='archive'?'Binance Spot rows only':'On-demand · actual venue per market'}/>
  </div>
  <section className="panel"><div className="panel-head"><div><h3>Latest completed 1h research</h3><p>{report.source||'Binance Spot public market data'}</p></div><span className="tag">{stale?'STALE SNAPSHOT':reportSource==='archive'?'LATEST ARCHIVE':'ON-DEMAND API'}</span></div>
   {rows.length?<div className="hourly-market-grid">{rows.map((item:any)=>{
    const symbol=item?.request?.symbol||item?.candle_window?.symbol||'Unknown';
    const tech=item?.technical_analysis||{};
    const candle=item?.candle_window||{};
    const quality=item?.data_quality||{};
    return <article className="hourly-market-card" key={symbol}>
     <div className="hourly-market-card-head"><b>{symbol}</b><span className={'signal-pill '+String(tech.trend||'hold').toLowerCase()}>{String(tech.trend||'Unavailable').toUpperCase()}</span></div>
     <div className="hourly-metrics"><span>RSI (14)<b>{archiveNumber(tech.rsi_14,1)}</b></span><span>EMA 20<b>{archiveNumber(tech.ema_20,6)}</b></span><span>ATR (14)<b>{archiveNumber(tech.atr_14,6)}</b></span></div>
     <p className="fine-print">Venue: {candle.exchange||item?.request?.exchange||'Unknown'} · Source: {candle.source||'Unavailable'}</p>
     <p className="fine-print">Last completed candle close: {archiveTime(candle.last_completed_candle_close_time)} · {candle.completed_candle_count??'—'} candles</p>
     <p className="fine-print">Latest trade check: {quality.recent_trade_live_verified===true?'verified':'not verified'} · Historical OHLCV is not live-trade verification.</p>
    </article>;
   })}</div>:<p className="market-mover-empty">No eligible markets are included in this {reportSource==='archive'?'Binance Spot archive':'on-demand snapshot'}.</p>}
   <p className="fine-print">Attribution: {reportSource==='archive'?(report.archive?.attribution||'Binance Spot public market data'):'The actual provider is shown separately for each market above'}. {reportSource==='archive'?'Non-Binance fallback rows are excluded from this public archive.':'The on-demand response preserves the actual candle venue per market; venues are not blended.'} Report generated {ageMs===null?'at an unknown time':Math.floor(ageMs/60000)+' minutes ago'}.</p>
  </section></>}
  {!report&&!loading&&<section className="panel"><h3>No hourly archive yet</h3><p className="fine-print">The archive schedule is paused until the API supplies exchange-server-time-verified completed candles. The archive is currently manual-only until that verification gate passes. A failed API request does not replace the last-good report.</p></section>}
  <section className="panel"><div className="panel-head"><div><h3>Recent archived history</h3><p>Last 24 distinct archived snapshots · durable Git history</p></div><span className="tag">{history.length} RECORDS</span></div>
   {history.length?<div className="hourly-history-list">{history.slice(-8).reverse().map((entry:any,index:number)=><div className="hourly-history-row" key={String(entry.generated_at||index)}><span>{archiveTime(entry.generated_at)}</span><b>{String(entry.status||'unknown').toUpperCase()}</b><span>{entry.symbols_completed??0} markets · {entry.symbols_failed??0} unavailable/excluded</span></div>)}</div>:<p className="market-mover-empty">No archived history records yet.</p>}
  </section>
  <p className="fine-print">The archive is currently manual-only while API server-time and completed-candle validation is being verified. Hourly scheduling will be enabled after that release gate passes. Freshness is calculated from the report's generated timestamp. The archive uses the existing Free Render API and public GitHub Actions; it does not place orders or run automated trading.</p>
 </section>;
}

function MarketMoverList({title,subtitle,items,updatedAt,stale,direction}:{title:string;subtitle:string;items:Mover[];updatedAt:number;stale:boolean;direction:'up'|'down'}){
 return <section className="panel market-mover-panel">
  <div className="panel-head"><div><h2>{title}</h2><p>{subtitle}</p></div><span className="tag">24H CHANGE</span></div>
  {items.length?<div className="market-mover-list">{items.map((item,index)=><div className="market-mover-row" key={item.symbol}>
   <span className="market-mover-rank">{index+1}</span>
   <div className="market-mover-asset"><b>{item.base}</b><small>{item.symbol}</small></div>
   <div className="market-mover-price"><b>{fmt(item.price)}</b><small>{cash(item.quoteVolume)} volume</small></div>
   <strong className={direction==='up'?'positive':'negative'}>{item.change>0?'+':''}{item.change.toFixed(2)}%</strong>
  </div>)}</div>:<p className="market-mover-empty">No valid {direction==='up'?'positive':'negative'} 24-hour movers in the latest successful snapshot.</p>}
  <p className="fine-print">Source: Binance USDⓈ-M Futures 24h ticker · {stale?'Last successful snapshot retained after a refresh warning':'Latest successful snapshot'} · browser receipt: {updatedAt?new Date(updatedAt).toLocaleString():'not yet received'}. Binance Futures ticker supplies base symbols, not canonical project/coin names; no names are guessed. Values are 24-hour percentage changes, not spot-market rankings.</p>
 </section>;
}

function Stat({label,value,detail}:{label:string;value:string;detail?:string}){return <div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>}


function ResearchInsights({coins,lastSuccess,error}:{coins:Coin[];lastSuccess:number;error:string}){
 if(!coins.length)return <section className="panel research-empty"><h2>Research insights are waiting for market data</h2><p>{error||'The dashboard has not received a successful market snapshot yet.'}</p><p className="fine-print">No synthetic or cached sample values are displayed. Use Refresh to retry the public market-data request.</p></section>;
 const bullish=coins.filter(c=>c.trend4h==='BULLISH').length;
 const bearish=coins.filter(c=>c.trend4h==='BEARISH').length;
 const bullishDaily=coins.filter(c=>c.trend1d==='BULLISH').length;
 const bearishDaily=coins.filter(c=>c.trend1d==='BEARISH').length;
 const verifiedTrades=coins.filter(c=>c.tradeVerified&&c.tradePriceAligned).length;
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
   <Stat label="Markets analyzed" value={String(coins.length)} detail="Valid 1h/4h; daily confirmation required for signals"/>
   <Stat label="Bullish 4h / 1d" value={bullish+' / '+bullishDaily} detail="Trend alignment by completed candles"/>
   <Stat label="Fresh trades verified" value={verifiedTrades+' / '+coins.length} detail="Same-symbol event ≤30s and price-aligned to the last completed 1h close"/>
   <Stat label="Directional rule matches" value={buys+' BUY · '+sells+' SELL'} detail="Remaining markets classify as HOLD"/>
  </div>
  <section className="panel signal-feed-panel"><div className="panel-head"><div><h2>Live research signal feed</h2><p>Top-volume USDT perpetuals, ranked by market activity. Select a contract from Global Market Coin for its full chart and research profile.</p></div><span className="tag">BUY · SELL · HOLD</span></div><div className="signal-feed-grid">{coins.map(c=><article className="signal-feed-card" key={c.symbol} role="link" tabIndex={0} aria-label={"Open "+c.base+" Futures research profile in a new tab"} onClick={()=>window.open("/#/coin/"+c.symbol,"_blank","noopener,noreferrer")} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();window.open("/#/coin/"+c.symbol,"_blank","noopener,noreferrer");}}}><div className="signal-feed-card-head"><div><b>{c.base}/USDT</b><small>{cash(c.volume)} 24h volume</small></div><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></div><div className="signal-feed-price"><strong>{fmt(c.price)}</strong><span className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</span></div><div className="signal-feed-meta"><span>1h {c.trend1h}</span><span>4h {c.trend4h}</span><span>1d {c.trend1d}</span></div><div className="signal-feed-meta"><span>Trade {c.tradeVerified?(c.tradePriceAligned?'Verified':'Price gap'):'Unverified'}</span><span>Rel. vol {c.relativeVolume.toFixed(2)}×</span>{c.signal!=='HOLD'&&<span>Evidence {c.score}/100</span>}</div>{c.signal==='HOLD'&&c.signalReasons.length>0&&<p className="signal-feed-reason">{c.signalReasons[0]}</p>}</article>)}</div><p className="fine-print">BUY/SELL are conditional research classifications, not instructions to place orders. Any stale, missing or conflicting evidence forces HOLD. No exchange orders are placed.</p></section>
  <section className="panel"><div className="panel-head"><div><h2>Market research matrix</h2><p>Indicators are calculated from completed 1h, 4h and 1d candles for each returned contract.</p></div><span className="tag">SOURCE-DERIVED</span></div>
   <div className="research-table-wrap"><table className="research-table"><thead><tr><th>CONTRACT</th><th>24H CHANGE</th><th>1H TREND</th><th>4H TREND</th><th>1D TREND</th><th>RSI 1H</th><th>RSI 4H</th><th>RSI 1D</th><th>TRADE</th><th>REL. VOLUME</th><th>ATR / PRICE</th><th>FUNDING</th><th>RULE</th></tr></thead><tbody>
    {coins.map(c=><tr key={c.symbol}><td><b>{c.base}/USDT</b><small>{cash(c.volume)} traded</small></td><td className={c.change>=0?'positive':'negative'}>{c.change>=0?'+':''}{c.change.toFixed(2)}%</td><td><span className={'trend-tag '+c.trend1h.toLowerCase()}>{c.trend1h}</span></td><td><span className={'trend-tag '+c.trend4h.toLowerCase()}>{c.trend4h}</span></td><td><span className={'trend-tag '+c.trend1d.toLowerCase()}>{c.trend1d}</span></td><td>{c.rsi.toFixed(1)}</td><td>{c.rsi4h.toFixed(1)}</td><td>{c.rsi1d===null?'—':c.rsi1d.toFixed(1)}</td><td>{c.tradeVerified?(c.tradePriceAligned?'Verified':'Price gap'):'Unverified'}</td><td>{c.relativeVolume.toFixed(2)}×</td><td>{(c.atr/c.price*100).toFixed(2)}%</td><td>{(c.funding*100).toFixed(4)}%</td><td><span className={'signal-pill '+c.signal.toLowerCase()}>{c.signal}</span></td></tr>)}
   </tbody></table></div>
   <p className="fine-print">Relative volume compares the latest hourly candle with the preceding 19 hourly candles. ATR/price is a normalized historical range measure. Funding is the current rate returned by the premium-index endpoint; it is not annualized.</p>
  </section>
  <section className="panel"><div className="panel-head"><div><h2>Automatically generated market observations</h2><p>Rule-based summaries of the retrieved snapshot; no AI-generated claims or hidden model scores.</p></div></div>
   <div className="research-observations">
    <article><span>3-TIMEFRAME MARKET BREADTH</span><b>{bullish} bullish 4h · {bullishDaily} bullish 1d</b><small>{bearish} bearish 4h · {bearishDaily} bearish 1d; remaining classifications are mixed or unavailable.</small></article>
    <article><span>24H LEADER</span><b>{topMover.base} {topMover.change>=0?'+':''}{topMover.change.toFixed(2)}%</b><small>Largest 24h percentage move among the loaded top-volume contracts.</small></article>
    <article><span>24H LAGGARD</span><b>{weakest.base} {weakest.change.toFixed(2)}%</b><small>Smallest 24h percentage move among the loaded contracts.</small></article>
    <article><span>HIGHEST FUNDING</span><b>{highestFunding.base} {(highestFunding.funding*100).toFixed(4)}%</b><small>Highest current funding rate in this snapshot.</small></article>
    <article><span>LOWEST FUNDING</span><b>{lowestFunding.base} {(lowestFunding.funding*100).toFixed(4)}%</b><small>Lowest current funding rate in this snapshot.</small></article>
    <article><span>RSI EXTREMES</span><b>{highRsi} high · {lowRsi} low</b><small>1h RSI at or above 70, or at or below 30.</small></article>
   </div>
  </section>
  <p className="fine-print">Coverage is limited to the ten highest 24h quote-volume eligible USDT perpetual contracts returned by Binance Futures. BUY/SELL requires valid completed 1h/4h/1d candles, fresh same-symbol trade verification and aligned indicators. A HOLD classification is not a neutral price forecast. The evidence score is a heuristic, not a probability or win rate.</p>
 </div>;
}

function ResearchSources({coins,lastSuccess,error,busy}:{coins:Coin[];lastSuccess:number;error:string;busy:boolean}){
 const status=coins.length?(error?'PARTIAL DATA':'DATA RECEIVED'):busy?'CHECKING':error?'UNAVAILABLE':'WAITING';
 return <div className="research-page">
  <section className="panel research-intro"><div><h2>Research data sources</h2><p>Provider identity, endpoint coverage and the actual browser receipt time for the current market snapshot.</p></div><div className="research-snapshot"><span>Current source state</span><b>{status}</b></div></section>
  {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>}
  <section className="panel"><div className="source-row"><div><b>Binance USDⓈ-M Futures public REST API</b><small>Primary and currently only active source for this dashboard.</small></div><span className={'source-state '+(coins.length?(error?'partial':'available'):busy?'pending':'unavailable')}>{status}</span></div>
   <div className="source-endpoints"><div><b>GET /fapi/v1/time</b><span>Binance server clock used to exclude still-forming candles.</span></div><div><b>GET /fapi/v1/exchangeInfo</b><span>Eligible trading perpetual contracts and quote/base asset metadata.</span></div><div><b>GET /fapi/v1/ticker/24hr</b><span>Last price, 24-hour percentage change and quote-volume ranking.</span></div><div><b>GET /fapi/v1/premiumIndex</b><span>Current mark/index context and funding rate.</span></div><div><b>GET /fapi/v1/ticker/bookTicker</b><span>One all-symbol best-bid/ask snapshot per refresh; spread in basis points and top-of-book bid/ask notional are displayed with Binance server-time freshness. Not full depth; RPI orders are excluded.</span></div><div><b>GET /fapi/v1/klines · 1h, 4h and 1d</b><span>OHLCV history used for multi-timeframe RSI, EMA, ATR, trend and relative-volume calculations.</span></div><div><b>GET /fapi/v1/trades · limit=1</b><span>Latest venue-native Futures trade event; checked against a fresh Binance server-time response before any directional scenario.</span></div></div>
   <div className="source-meta"><div><span>Valid 1h/4h snapshot markets</span><b>{coins.length} / 10 target</b></div><div><span>Last successful browser receipt</span><b>{lastSuccess?new Date(lastSuccess).toLocaleString():'No successful snapshot yet'}</b></div><div><span>Refresh target</span><b>60 seconds while page is open</b></div><div><span>Fresh book snapshots</span><b>{coins.filter(c=>c.bookFresh).length} / {coins.length} displayed</b></div><div><span>Spread methodology</span><b>Context only · no unvalidated signal threshold</b></div><div><span>Authentication</span><b>Not required for these public endpoints</b></div></div>
  </section>
  <section className="panel"><div className="source-row"><div><b>CoinGecko API · global asset catalogue</b><small>Separate attributed source for Global Coin Search and individual asset profiles; not used to calculate Futures BUY/SELL scenarios.</small></div><span className="source-state pending">ATTRIBUTION DISPLAYED · RIGHTS REVIEW PENDING</span></div><div className="source-meta"><div><span>Search endpoint</span><b>GET /api/v1/coins</b></div><div><span>Full profile</span><b>GET /asset/{'{'}coin_id{'}'}</b></div><div><span>API service</span><b>crypto-live-data-network-api.onrender.com</b></div><div><span>Data type</span><b>Aggregated · not exchange-live</b></div></div><p className="fine-print">Data provided by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer">Data provided by CoinGecko</a>. API documentation: <a href="https://docs.coingecko.com/reference/introduction" target="_blank" rel="noopener noreferrer">CoinGecko API documentation</a> · <a href="https://www.coingecko.com/en/api_terms" target="_blank" rel="noopener noreferrer">CoinGecko API Terms</a>.</p></section>
  <section className="panel"><h2>Data quality and limitations</h2><ul className="source-limitations"><li>The timestamp above is when this browser received the successful response; it is not a provider event timestamp.</li><li>Only completed 1h, 4h and 1d candles are used for directional confirmation; still-forming candles are excluded using Binance server time.</li><li>24-hour ticker and premium-index responses are context snapshots. BUY/SELL requires a same-symbol latest Futures trade event no older than 30 seconds by Binance server time; the browser receipt time is recorded separately.</li><li>Best bid/ask spread and top-of-book notional come from the bookTicker snapshot; Binance excludes RPI orders and this is not full order-book depth. Book event age must be 0–60 seconds by Binance server time. Spread is shown as context only and does not currently gate signals.</li><li>Only contracts with valid completed 1h and 4h candle responses enter the research matrix. Missing 1d history or stale/missing trade events force HOLD rather than a directional scenario.</li><li>Binance API access can vary by network, region, browser policy and provider availability. This dashboard currently has no alternate-source failover.</li><li>No private account endpoints, API credentials, order placement or automated trading are used.</li></ul></section>
  <section className="panel"><h2>Data license and attribution</h2><p className="fine-print">This dashboard uses public Binance USDⓈ-M Futures market data and derives research indicators from it. Binance’s API Market Data Terms state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use; redistributed derivative research must credit Binance and retain the same license. Commercial use requires a separate written Binance data license. The same Terms also restrict hosting datasets or derivative real-time/historical data feeds. Because this website is publicly accessible and serves live market observations and derived research, permission for this exact USDⓈ-M Futures feed and public hosting has not been confirmed. Non-commercial status and attribution alone do not establish permission; written clarification from Binance is required before public release. This website is not affiliated with or endorsed by Binance. <a href="https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf" target="_blank" rel="noopener noreferrer">Read Binance API Market Data Terms</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0 license</a>.</p><p className="fine-print">Attribution: Binance USDⓈ-M Futures public market data. Research calculations, rankings and indicators are derived by New Research; Binance does not endorse these outputs. The data license applies to the market data and derivative research, not automatically to this website’s source code.</p></section>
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
