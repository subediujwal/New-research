import {useEffect,useRef} from 'react';
import {isValidFuturesSymbol} from './research-engine.js';

/**
 * Official TradingView Advanced Chart used only as a visual fallback.
 * The application does not read widget data or use it in its signal engine.
 */
export default function TradingViewFallbackChart({symbol}:{symbol:string}){
 const mountRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const mount=mountRef.current;
  if(!mount||!isValidFuturesSymbol(symbol))return;
  const chart=document.createElement('tv-advanced-chart');
  chart.setAttribute('symbol','BINANCE:'+symbol+'.P');
  chart.setAttribute('interval','60');
  chart.setAttribute('theme','dark');
  chart.setAttribute('locale','en');
  chart.setAttribute('autosize','true');
  chart.setAttribute('allow-symbol-change','true');
  const fallback=document.createElement('div');
  fallback.className='tv-advanced-chart-fallback';
  fallback.textContent='Loading the display-only TradingView perpetual-futures chart…';
  chart.appendChild(fallback);
  mount.replaceChildren(chart);
  let script=document.querySelector<HTMLScriptElement>('script[data-tradingview-advanced-chart]');
  if(!script){
   script=document.createElement('script');
   script.type='module';
   script.src='https://widgets.tradingview-widget.com/w/en/tv-advanced-chart.js';
   script.async=true;
   script.dataset.tradingviewAdvancedChart='true';
   script.onerror=()=>{
    fallback.textContent='TradingView could not load this chart in the current browser or network. Open the chart directly on TradingView instead.';
   };
   document.head.appendChild(script);
  }
  return ()=>{chart.remove();};
 },[symbol]);
 if(!isValidFuturesSymbol(symbol))return null;
 return <section className="panel tv-advanced-chart-panel">
  <div className="panel-head"><div><h2>Perpetual-futures chart</h2><p>TradingView-hosted visual fallback · not used for New Research signal calculations.</p></div><span className="tag">DISPLAY ONLY</span></div>
  <div className="tv-advanced-chart-host" ref={mountRef}/>
  <p className="fine-print">Chart feed, availability and quote timing are controlled by TradingView and the underlying exchange. This chart does not verify the separate Binance API connection and does not supply candles to the dashboard's research engine. <a href={'https://www.tradingview.com/symbols/'+symbol+'.P/markets/'} target="_blank" rel="noopener noreferrer">Open this perpetual contract on TradingView</a>.</p>
  <p className="fine-print">Chart provided by <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">TradingView</a>.</p>
 </section>;
}
