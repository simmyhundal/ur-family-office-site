// Website Home hero (issue 465): the Mac screen shows the Plus Details exhibit "ROI per account vs. SPY" for the asset the
// headline's rotating word names, drawn by the same shared RoiExhibit and TimeSeriesChart as the demo's Details tab.
// build.mjs writes this entry to site/js/hero-chart.mjs; site/js/home.mjs imports it and feeds it site/data/hero-assets.json.
// Accounts show Details' 1-year window (the demo opens on 1Y); family assets show their since-purchase IRR, as Details does,
// with no value chart (no monthly values). Invented household; information, not advice.
//
// The exhibit is laid out once at a fixed design size (600×375, the screen's 16:10) and then scaled to the screen with a
// CSS transform. The chart measures its own width when it mounts, so the scale is applied only after that measurement
// (two frames later), and the chart stays mounted with a fixed-size box across words, so rotating the word changes only
// the lines, numbers and labels.
import sharedStyles from './ui/styles.css';
import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {RoiExhibit,type RoiChart} from './ui/roi';

export type HeroItem={word:string;label:string;owner:string;kind:string;value:number;irr:number|null;bench_irr:number|null;excess:number|null;estimate:boolean;since:string;
 y1?:{value:number;irr:number|null;bench_irr:number|null;excess:number|null;cum?:boolean;months:string[];values:(number|null)[];bench:(number|null)[];estimated?:boolean[]}};

export const DESIGN={w:600,h:375};

/** Details' valueChart for the 1-year window. A family asset gets an empty chart: the chart stays mounted (keeping its
 * measured width) and the hero shows its own note in that place. */
export function heroChart(item:HeroItem,bench:string):RoiChart{
 const y=item.y1;
 const base={label:`${item.label} value and ${bench} comparison over time`,ownLabel:item.label,ownKey:'own',benchKey:bench,benchLabel:`${bench} · same cash flows`};
 return y?{...base,dates:y.months,own:y.values,estimated:y.estimated,quality:y.estimated?undefined:'estimated',bench:y.bench}:{...base,dates:[],own:[],bench:[]};
}

export function heroName(item:HeroItem){return item.owner&&item.owner!=='You'?`${item.label} · ${item.owner}`:item.label;}
export function heroPeriod(item:HeroItem){return item.y1?'Last 12 months':item.since?`Since ${item.since.slice(0,4)}`:'';}

function Hero({item,bench}:{item:HeroItem;bench:string}){
 const y=item.y1;
 return <div className="hxr">
  <div className="hxr-top"><span>ROI per account vs. {bench}</span><span>Invented household</span></div>
  <div className="hxr-name"><b>{heroName(item)}</b><span>{heroPeriod(item)}</span></div>
  <div className="hxr-body">
   <RoiExhibit layout="irr" benchmark={bench} own={{irr:y?y.irr:item.irr,basis:'/year'}} bench={{irr:y?y.bench_irr:item.bench_irr}} showExcess excess={y?y.excess:item.excess} chart={heroChart(item,bench)}/>
   {!y&&<p className="hxr-note">IRR since purchase, from dated money in and out{item.estimate?'; value is your estimate':''}. No monthly values, so no value chart.</p>}
  </div>
 </div>;
}

let root:Root|null=null,stage:HTMLDivElement|null=null,bench='SPY';

/** Draw the first item into `screen` and scale it to fit once the chart has measured itself. Resolves when visible. */
export function mount(screen:HTMLElement,item:HeroItem,benchmark:string):Promise<void>{
 bench=benchmark;
 if(!document.getElementById('plus-shared-ui')){const s=document.createElement('style');s.id='plus-shared-ui';s.textContent=sharedStyles;document.head.appendChild(s);}
 stage=document.createElement('div');stage.className='plus-ui hxr-stage';screen.appendChild(stage);
 root=createRoot(stage);
 flushSync(()=>root!.render(<Hero item={item} bench={bench}/>));
 const fit=()=>{const w=screen.clientWidth;if(stage&&w)stage.style.transform=`scale(${w/DESIGN.w})`;};
 return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  fit();screen.classList.add('ready');
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(fit).observe(screen);else addEventListener('resize',fit);
  ok();
 })));
}

/** Show another item: React updates only what changed (the lines, axis labels and figures). */
export function update(item:HeroItem){root?.render(<Hero item={item} bench={bench}/>);}
