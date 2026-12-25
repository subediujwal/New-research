import {useCallback,useEffect,useState} from 'react';

// Opt-in: set VITE_API_BASE_URL at build time. Shows the API's own verdict; its
// Binance Spot values are never mixed into the Futures signal calculations.
export default function ApiStatusPanel({base}:{base:string}){
 const [state,setState]=useState<{label:string;detail:string}>({label:'CHECKING',detail:''});
 const check=useCallback(async(signal?:AbortSignal)=>{
  try{
   const response=await fetch(base.replace(/\/+$/,'')+'/api/v1/ai/snapshot/binance/BTCUSDT?candles=2',{signal:signal??AbortSignal.timeout(90000),cache:'no-store'});
   const data:any=await response.json();
   if(typeof data?.status!=='string')throw new Error('HTTP '+response.status);
   const trade=data.last_trade;
   setState({label:data.status.toUpperCase(),detail:trade?'BTC/USDT spot trade '+trade.price+' · '+(trade.age_ms/1000).toFixed(1)+' s old when checked at '+new Date(data.generated_at).toLocaleTimeString():'No trade returned.'});
  }catch(error){
   if(signal?.aborted)return;
   setState({label:'UNREACHABLE',detail:error instanceof Error?error.message:'Request failed.'});
  }
 },[base]);
 useEffect(()=>{
  const controller=new AbortController();
  check(controller.signal);
  const id=window.setInterval(()=>check(),60000);
  return()=>{controller.abort();window.clearInterval(id)};
 },[check]);
 return <section className="panel" aria-live="polite"><div className="panel-head"><div><h2>Research API connection</h2><p>Binance Spot check from our own API. A free server may take about a minute to wake.</p></div><span className="tag">{state.label}</span></div><p className="fine-print">{state.detail}</p></section>;
}
