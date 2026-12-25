import {useEffect,useState} from 'react';
import {AlertTriangle,ChevronLeft,ChevronRight,ExternalLink,RefreshCw,Search} from 'lucide-react';

type GlobalCoin={
 id:string;name:string;symbol:string;slug?:string|null;
 market_cap_rank:number|null;provider_rank:number|null;
 price_usd:number|null;market_cap_usd:number|null;volume_24h_usd:number|null;change_24h_pct:number|null;
 source_timestamp:string|null;received_at:string|null;data_status:string;missing_fields:string[];
};
type GlobalDirectory={
 source:string;source_url:string;catalogue_received_at:string|null;catalogue_count:number|null;
 search:string;page:number;limit:number;total:number;pages:number;search_limited:boolean;
 search_result_limit:number;live_verified:boolean;coins:GlobalCoin[];price_data_status:string;price_data_error?:string|null;attribution?:string;attribution_url?:string;limitations:string[];
};

const API_BASE=(import.meta.env.VITE_API_BASE_URL||'https://crypto-live-data-network-api.onrender.com').replace(/\/+$/,'');

function usd(value:number|null|undefined){
 if(value===null||value===undefined||!Number.isFinite(Number(value)))return '—';
 return '$'+new Intl.NumberFormat('en-US',{maximumSignificantDigits:8}).format(Number(value));
}
function compactUsd(value:number|null|undefined){
 if(value===null||value===undefined||!Number.isFinite(Number(value)))return '—';
 const n=Number(value);
 return n>=1e12?'$'+(n/1e12).toFixed(2)+'T':n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(2)+'K':usd(n);
}
function sourceTime(value:string|null|undefined){
 if(!value)return 'Provider timestamp unavailable';
 const date=new Date(value);
 return Number.isNaN(date.getTime())?'Provider timestamp unavailable':date.toLocaleString();
}

export default function GlobalCoinSearch({futuresSymbolByBase}:{futuresSymbolByBase:Record<string,string>}){
 const [term,setTerm]=useState('');
 const [submitted,setSubmitted]=useState('');
 const [page,setPage]=useState(1);
 const [result,setResult]=useState<GlobalDirectory|null>(null);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [reload,setReload]=useState(0);

 useEffect(()=>{
  const controller=new AbortController();
  let active=true;
  setLoading(true);setError('');
  const query=new URLSearchParams({search:submitted,page:String(page),limit:'50'});
  fetch(API_BASE+'/api/v1/coins?'+query.toString(),{headers:{Accept:'application/json'},signal:controller.signal})
   .then(async response=>{
    const payload=await response.json().catch(()=>({}));
    if(!response.ok){
     const detail=payload?.detail;
     const message=typeof detail==='string'?detail:detail?.error||detail?.message||'Global coin catalogue unavailable (HTTP '+response.status+').';
     const retry=response.headers.get('Retry-After')||detail?.retry_after;
     throw new Error(message+(retry?' Retry after '+retry+' seconds.':''));
    }
    if(!payload||!Array.isArray(payload.coins))throw new Error('Global coin catalogue returned an unsupported response.');
    if(active)setResult(payload as GlobalDirectory);
   })
   .catch(reason=>{
    if(active&&reason?.name!=='AbortError')setError(reason instanceof Error?reason.message:'Unable to load the global coin catalogue.');
   })
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;controller.abort();};
 },[submitted,page,reload]);

 const runSearch=()=>{
  const next=term.trim();
  setPage(1);
  if(next===submitted)setReload(value=>value+1);
  else setSubmitted(next);
 };
 const clearSearch=()=>{
  setTerm('');setPage(1);
  if(!submitted)setReload(value=>value+1);
  else setSubmitted('');
 };

 return <div className="research-page global-search-page">
  <section className="panel research-intro">
   <div><h2>Global Coin Search</h2><p>Search the CoinGecko global asset catalogue by name, ticker or CoinGecko ID. Open any result in a separate tab for its full research profile and daily candlestick chart. If the asset has an exact eligible USDT perpetual contract, a second link opens its Futures research.</p></div>
   <div className="research-snapshot"><span>Catalogue coverage</span><b>{result?.catalogue_count?result.catalogue_count.toLocaleString()+' assets':'Provider catalogue'}</b></div>
  </section>
  <section className="panel global-search-panel">
   <form className="global-search-form" onSubmit={event=>{event.preventDefault();runSearch();}}>
    <label htmlFor="global-coin-query">Search any listed asset</label>
    <div className="global-search-controls">
     <input id="global-coin-query" value={term} maxLength={100} placeholder="Bitcoin, BTC, Ethereum, SOL…" onChange={event=>setTerm(event.target.value)}/>
     <button className="primary" type="submit" disabled={loading||!term.trim()}><Search size={15}/> Search</button>
     <button className="outline" type="button" onClick={clearSearch} disabled={loading&&!result}>Clear</button>
    </div>
    <p className="fine-print">Search is submitted only when you press Enter or Search, to respect provider request limits. Search matches are limited to 20 per query; browse mode is paginated.</p>
   </form>
   {error&&<div className="warning-banner"><AlertTriangle size={15}/>{error}</div>}
   {(result?.price_data_status==='unavailable'||result?.price_data_error)&&<div className="warning-banner"><AlertTriangle size={15}/> Aggregated price data is unavailable. {result.price_data_error||result.limitations?.join(' ')||'Coin names and tickers may still be searchable.'}</div>}
   <div className="global-search-meta">
    <span>{loading?'Loading provider catalogue…':result?result.search?('Search results for “'+result.search+'” · '+result.total+' matches'):(result.total.toLocaleString()+' catalogue assets'):'Waiting for catalogue'}</span>
    <button className="outline" type="button" onClick={()=>setReload(value=>value+1)} disabled={loading}><RefreshCw size={13}/> Refresh results</button>
   </div>
   {loading&&!result?<div className="global-search-empty">Connecting to the research API. A free service may take a moment to wake up.</div>:
    result?.coins.length?<div className="global-coin-table-wrap"><table className="global-coin-table">
     <thead><tr><th>ASSET</th><th>MARKET CAP RANK</th><th>PRICE · USD</th><th>24H CHANGE</th><th>24H VOLUME</th><th>MARKET CAP</th><th>RESEARCH</th></tr></thead>
     <tbody>{result.coins.map(coin=><tr key={coin.id}>
      <td><b>{coin.name}</b><small>{coin.symbol} · CoinGecko ID {coin.id}</small></td>
      <td>{coin.provider_rank?'#'+coin.provider_rank:'Not ranked'}</td>
      <td>{usd(coin.price_usd)}</td>
      <td className={coin.change_24h_pct===null?'':coin.change_24h_pct>=0?'positive':'negative'}>{coin.change_24h_pct===null?'—':(coin.change_24h_pct>0?'+':'')+coin.change_24h_pct.toFixed(2)+'%'}</td>
      <td>{compactUsd(coin.volume_24h_usd)}</td>
      <td>{compactUsd(coin.market_cap_usd)}</td>
      <td><a className="global-coin-open" href={API_BASE+'/asset/'+encodeURIComponent(coin.id)} target="_blank" rel="noopener noreferrer">Open full profile <ExternalLink size={12}/></a>{futuresSymbolByBase[coin.symbol.toUpperCase()]&&<a className="global-coin-open" href={window.location.origin+'/#/coin/'+futuresSymbolByBase[coin.symbol.toUpperCase()]} target="_blank" rel="noopener noreferrer">Open Futures research <ExternalLink size={12}/></a>}<small>{coin.data_status.replaceAll('_',' ')} · source {sourceTime(coin.source_timestamp)}</small><small>Received {sourceTime(coin.received_at)}</small></td>
     </tr>)}</tbody>
    </table></div>:<div className="global-search-empty">{loading?'Loading…':error?'Catalogue unavailable. Retry after the provider/API recovers.':'No matching assets were returned by the provider.'}</div>}
   {result&&<div className="global-search-pagination">
    <span>Page {result.page} of {Math.max(1,result.pages)} · {result.coins.length} shown of {result.total.toLocaleString()}</span>
    <div>
     <button className="outline" type="button" onClick={()=>setPage(value=>Math.max(1,value-1))} disabled={loading||result.search_limited||page<=1}><ChevronLeft size={14}/> Previous</button>
     <button className="outline" type="button" onClick={()=>setPage(value=>Math.min(result.pages,value+1))} disabled={loading||result.search_limited||page>=result.pages}>Next <ChevronRight size={14}/></button>
    </div>
   </div>}
  </section>
  <section className="panel">
   <h2>Source and data quality</h2>
   <div className="source-row"><div><b>CoinGecko API · global catalogue</b><small>Aggregated provider market data; not an exchange-specific latest trade.</small></div><span className="source-state pending">ATTRIBUTION DISPLAYED · RIGHTS REVIEW PENDING</span></div>
   <div className="source-meta">
    <div><span>Catalogue received</span><b>{sourceTime(result?.catalogue_received_at)}</b></div>
    <div><span>Search result limit</span><b>{result?.search_limited?'Up to 20 matches':'50 assets per browse page'}</b></div>
    <div><span>Price verification</span><b>Aggregated · not live-verified</b></div>
    <div><span>Data source</span><b><a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer">Data provided by CoinGecko</a></b></div>
   </div>
   <ul className="source-limitations">
    <li>CoinGecko catalogue coverage is provider-defined; an asset listing does not prove an active tradable market.</li>
     <li>Standard CoinGecko API terms do not grant redistribution or syndication of API access; third-party AI feed access requires separate written rights. This project has not cleared that use.</li>
    <li>Prices, market caps and volume are aggregated observations, not Binance or other exchange latest trades.</li>
    <li>Missing provider timestamps or quote fields remain unavailable and are never filled with zero or the current time.</li>
    <li>Open a profile to view the CoinGecko project profile, aggregated quote, daily OHLC and provider links. Community, developer, liquidity and exchange-ticker sections are not requested by this adapter.</li>
   </ul>
   <p className="fine-print">API documentation: <a href="https://docs.coingecko.com/reference/introduction" target="_blank" rel="noopener noreferrer">CoinGecko API documentation</a> · <a href="https://www.coingecko.com/en/api_terms" target="_blank" rel="noopener noreferrer">CoinGecko API Terms</a>. Prominent attribution is required for public display. Standard API terms do not grant redistribution or syndication of API access; a public machine-readable feed for third-party AI retrieval requires separate written rights. Catalogue and market values are aggregated observations, not exchange-specific trades; free public API rate limits apply. Futures signals remain a separate Binance USDⓈ-M research process.</p>
  </section>
 </div>;
}
