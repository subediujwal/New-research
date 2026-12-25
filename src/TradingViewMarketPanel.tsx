import {useEffect,useRef} from 'react';

const MARKET_OVERVIEW_SCRIPT='https://widgets.tradingview-widget.com/w/en/tv-market-overview.js';

/**
 * Official TradingView market-movers embed.
 * This is a third-party display only: its quotes are never read by our code
 * and never enter the separate Binance Futures signal calculations.
 */
export default function TradingViewMarketPanel(){
 const mountRef=useRef<HTMLDivElement>(null);

 useEffect(()=>{
  const mount=mountRef.current;
  if(!mount)return;

  const widget=document.createElement('tv-market-overview');
  widget.setAttribute('mode','market-movers');
  widget.setAttribute('asset-type','crypto');
  widget.setAttribute('theme','dark');
  widget.setAttribute('locale','en');

  const fallback=document.createElement('div');
  fallback.className='tv-market-widget-fallback';
  fallback.textContent='Loading cryptocurrency market movers from TradingView… If the market view does not appear, use the full market list link below.';
  widget.appendChild(fallback);
  mount.replaceChildren(widget);

  let script=document.querySelector<HTMLScriptElement>('script[data-tradingview-market-overview]');
  if(!script){
   script=document.createElement('script');
   script.type='module';
   script.src=MARKET_OVERVIEW_SCRIPT;
   script.async=true;
   script.dataset.tradingviewMarketOverview='true';
   script.onerror=()=>{
    fallback.textContent='TradingView market data could not be loaded in this browser or network. The full market list link remains available below.';
   };
   document.head.appendChild(script);
  }

  return ()=>{widget.remove();};
 },[]);

 return <section className="panel tv-market-widget-panel" aria-labelledby="tv-market-widget-heading">
  <div className="panel-head">
   <div><h2 id="tv-market-widget-heading">Global crypto market movers</h2><p>Provider-hosted market overview · most active assets, biggest gainers and biggest losers.</p></div>
   <span className="tag">TRADINGVIEW</span>
  </div>
  <p className="fine-print">This independent TradingView embed displays its own crypto-market feed. It is not the Binance USDⓈ-M Futures universe and is not used to calculate New Research BUY/SELL/HOLD signals. Quote timing and exchange coverage depend on the underlying market-data feed; delayed data may be shown.</p>
  <div className="tv-market-widget-host" ref={mountRef} />
  <p className="fine-print tv-market-widget-credit">Market view provided by <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">TradingView</a>. Its branding and attribution remain inside the widget. <a href="https://www.tradingview.com/markets/cryptocurrencies/prices-all/" target="_blank" rel="noopener noreferrer">Open the full cryptocurrency market list</a>.</p>
 </section>;
}
