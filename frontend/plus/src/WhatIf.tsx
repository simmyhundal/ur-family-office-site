// WHAT IF ANALYSIS (issue 463): pick one asset to sell and where the money goes (the page's one portfolio dropdown, plus
// residential real estate); keeping it is the baseline. "Looking ahead" runs today's figures forward 5, 10 or 15 years as
// ranges, with levers and stress tests; "Looking back" replays the same choice from 5 or 10 years ago on what actually
// happened (hindsight). Figures from whatif-model.ts, which mirrors src/ufo/whatif_forward.py. Nothing here moves money.
import {useState} from 'react';
import {Card,SelectField,SegmentedControl,NumberField,Disclosure,DataTable,StatusMessage,SourceLine,Takeaway,CheckRow,type Role,type Option as SelectOption} from './ui/components';
import {BandChart} from './ui/charts';
import {money} from './ui/format';
import {ranges,stress,proceeds,held,breakdown,REFI_TEST,type Option,type WhatIfData,type WhatIfAsset,type Range,type Tax,type Inputs} from './whatif-model';
import type {Mix} from './next-model';

export const RES='res';
type Key='keep'|'dest'|'spy';
const ROLE:Record<Key,Role>={keep:'portfolio',dest:'proposal',spy:'benchmark'};
const SPY_KEY='fixed:SPY-100';
const short=(n:number)=>{const a=Math.abs(n);return a>=1e6?'$'+(a/1e6).toFixed(2)+'M':'$'+Math.round(a/1e3)+'K';};
const pct=(r:number)=>(r*100).toFixed(1)+'%';
export const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;
/** 'the office condo', 'the studio' (never 'the the studio'). */
const theName=(name:string)=>'the '+name.toLowerCase().replace(/^the /,'');
const now=(asof:string)=>+asof.slice(0,4)+(+asof.slice(5,7)-1)/12;

/** Where the money goes, in a few words: 'residential', 'the S&P 500', 'US large cap 60/40'. */
export function destWords(dest:string,mix?:Pick<Mix,'name'|'key'>){return dest===RES?'residential':mix?.key===SPY_KEY?'the S&P 500':(mix?.name.split(' · ')[0]??'the portfolio');}
/** The destination dropdown's options: residential real estate, then the page's portfolios in their own order and groups. */
export function destOptions(mixes:Pick<Mix,'key'|'name'|'group'>[]):SelectOption[]{return [{value:RES,label:'Residential real estate',group:'Real estate'},...mixes.map(m=>({value:m.key,label:m.name,group:m.group??'Portfolios'}))];}

/** The headline (14 words at most): selling for the destination against keeping the asset, middle case, in dollars. */
export function headline(dest:string,asset:Pick<WhatIfAsset,'name'>,gap:number,when:string,mix?:Pick<Mix,'name'|'key'>){
 const say=(d:string,k:string)=>Math.abs(gap)<500?`Selling for ${d} ends level with keeping ${k} ${when}`:`Selling for ${d} ends ${short(gap)} ${gap>0?'ahead of':'behind'} keeping ${k} ${when}`;
 let text=say(destWords(dest,mix),theName(asset.name));
 if(words(text)>14)text=say(destWords(dest,mix),'it');
 if(words(text)>14)text=say('the portfolio','it');
 return text;
}
/** True when two low–high ranges overlap. */
export const overlaps=(a:{lo:number;hi:number},b:{lo:number;hi:number})=>a.lo<=b.hi&&b.lo<=a.hi;

type Props={data?:WhatIfData;mixes:Mix[];dest:string;onDest(v:string):void;mode:'back'|'ahead';onMode(v:'back'|'ahead'):void;onAsset?(a:WhatIfAsset):void};

export function WhatIf({data,mixes,dest:pick,onDest,mode,onMode,onAsset}:Props){
 const assets=data?.assets??[];
 const [id,setId]=useState(assets[0]?.id??''),[back,setBack]=useState(''),[horizon,setHorizon]=useState(10);
 const [mids,setMids]=useState<Partial<Record<Key,number>>>({});
 const [taxIn,setTax]=useState<{federal:number;niit:boolean;state:number}|null>(null);
 const [loan,setLoan]=useState<number|null>(null),[rate,setRate]=useState<number|null>(null),[term,setTerm]=useState<number|null>(null),[yld,setYld]=useState<number|null>(null),[income,setIncome]=useState<number|null>(null);
 const title=<div className="ui-card-header"><div><h2 id="whatif-title">WHAT IF ANALYSIS</h2></div></div>;
 if(!data||!assets.length)return <Card>{title}<StatusMessage kind="missing">Add a property or business to compare choices.</StatusMessage></Card>;
 const asset=assets.find(a=>a.id===id)??assets[0],d=data.defaults,dest=pick||RES,mix=mixes.find(m=>m.key===dest);
 const pasts=asset.past??[],past=mode==='back'?(pasts.find(p=>String(p.back)===back)??pasts[0]):undefined;
 const base=past?{...asset,...past}:asset,years0=past?past.year:now(data.asof);
 const tax:Tax={federal:taxIn?.federal??d.tax.federal,niit:(taxIn?.niit??true)?d.tax.niit:0,state:taxIn?.state??d.tax.state,recapture:d.tax.recapture};
 const cash=proceeds(base,tax);
 const destRange:(Range&{label?:string})|undefined=dest===RES?data.growth.home:mix?.forward;
 const option:Record<Key,Option>={keep:'keep',dest:dest===RES?'res':'market',spy:'market'};
 const keys:Key[]=dest===SPY_KEY?['keep','dest']:['keep','dest','spy'];
 const source:Record<Key,(Range&{label?:string})|undefined>={keep:data.growth[asset.growth],dest:destRange,spy:data.growth.spy};
 const label:Record<Key,string>={keep:`Keep ${theName(asset.name)}`,dest:dest===RES?'Sell, buy residential':`Sell, buy ${destWords(dest,mix)}`,spy:'Sell, buy the S&P 500'};
 const pickAsset=(v:string)=>{setId(v);setBack('');setLoan(null);setIncome(null);const a=assets.find(x=>x.id===v);if(a)onAsset?.(a);};
 const controls=<div className="ui-whatif-controls">
  <SelectField label="Asset" value={asset.id} onChange={pickAsset} options={assets.map(a=>({value:a.id,label:a.owner?`${a.name} · ${a.owner}`:a.name}))}/>
  <SelectField label="Sell it and buy" tone="proposal" value={dest} onChange={onDest} options={destOptions(mixes)}/>
  {mode==='back'?<SelectField label="Start" value={past?String(past.back):''} onChange={setBack} options={pasts.map(p=>({value:String(p.back),label:`${p.back} years ago (${Math.floor(p.year)})`}))}/>
   :<div className="ui-whatif-horizon"><span className="ui-label">Years ahead</span><SegmentedControl label="Years ahead" options={d.horizons.map(y=>[String(y),`${y} years`] as const)} value={String(horizon)} onChange={v=>setHorizon(+v)}/></div>}
 </div>;
 const toggle=<SegmentedControl label="Looking back or ahead" options={[['back','Looking back'],['ahead','Looking ahead']]} value={mode} onChange={v=>onMode(v as 'back'|'ahead')}/>;
 const missing=(msg:string)=><Card className="ui-whatif" aria-labelledby="whatif-title">{title}{toggle}{controls}<StatusMessage kind="missing">{msg}</StatusMessage></Card>;
 if(keys.some(k=>!source[k]))return missing('Growth history is unavailable for this choice.');
 const res={loan:loan??Math.max(0,Math.round(cash/10000)*10000),rate:rate??d.res.rate,term:term??d.res.term,yield:yld??d.res.yield};

 if(mode==='back'){
  if(!past)return missing(asset.kind==='account'?'Its replay is below: check the account and show results.':'No purchase history to replay for this asset.');
  const n=past.back,actual:Record<Key,number|undefined>={keep:Math.pow(asset.value/past.value,1/n)-1,dest:source.dest?.back?.[String(n)],spy:source.spy?.back?.[String(n)]};
  if(keys.some(k=>actual[k]==null||!Number.isFinite(actual[k]!)))return missing(`Not enough history to look back ${n} years for this choice.`);
  const inp:Inputs={asset:base,horizon:n,tax,res};
  const g=Object.fromEntries(keys.map(k=>[k,{lo:actual[k]!,mid:actual[k]!,hi:actual[k]!}])) as Record<Key,Range>;
  const paths=ranges(inp,g,k=>option[k as Key]),end=(k:Key)=>paths[k].mid[n];
  const years=Array.from({length:n+1},(_,i)=>years0+i);
  return <Card className="ui-whatif" aria-labelledby="whatif-title">{title}{toggle}
   <Takeaway tone={end('dest')>=end('keep')?'up':'down'}>{headline(dest,asset,end('dest')-end('keep'),'today',mix)}</Takeaway>
   <p className="ui-caption">Actual growth since {Math.floor(years0)}, smoothed, after tax. Hindsight.</p>
   {controls}
   <BandChart years={years} highlight="dest" label={`After-tax value of each choice from ${Math.floor(years0)} to today, on actual growth`} bands={keys.map(k=>({key:k,label:label[k],role:ROLE[k],...paths[k]}))}/>
   <DataTable label="After-tax value today"><thead><tr><th>Today, after tax</th><th>Value</th><th>A year</th></tr></thead>
    <tbody>{keys.map(k=><tr key={k} data-tone={ROLE[k]} aria-current={k==='dest'||undefined}><th>{label[k]}</th><td><b>{money(end(k))}</b></td><td>{pct(actual[k]!)}</td></tr>)}</tbody></DataTable>
  </Card>;
 }

 const growth=Object.fromEntries(keys.map(k=>{const s=source[k]!,m=mids[k]??s.mid,shift=m-s.mid;return [k,{lo:s.lo+shift,mid:m,hi:s.hi+shift,worst:(s.worst??s.lo)+shift,crash:s.crash}];})) as Record<Key,Range&{worst:number}>;
 const inp:Inputs={asset:{...base,income:income??base.income},horizon,tax,res};
 const paths=ranges(inp,growth,k=>option[k as Key]),tests=stress(inp,growth,k=>option[k as Key]);
 const years=Array.from({length:horizon+1},(_,i)=>years0+i),endYear=Math.floor(years0+horizon);
 const at=(k:Key)=>({lo:paths[k].lo[horizon],hi:paths[k].hi[horizon]}),gap=paths.dest.mid[horizon]-paths.keep.mid[horizon];
 const line=cash<=0?'Selling today would not cover the loan and tax.':overlaps(at('dest'),at('keep'))?'Middle case, after tax. Ranges overlap: no clear winner.':'Middle case, after tax. Ranges do not overlap.';
 // The kept asset is drawn at its value less the loan, plus rent kept, until it is sold at the end; sell choices start at the cash left today.
 const drawn={...paths,keep:{lo:held(inp,growth.keep.lo),mid:held(inp,growth.keep.mid),hi:held(inp,growth.keep.hi)}};
const why=keys.map(k=>{const b=breakdown(inp,option[k],growth[k].mid),r={start:Math.round(b.start),growth:Math.round(b.growth),rent:Math.round(b.rent),paydown:Math.round(b.paydown),end:Math.round(b.end)};
  // Tax takes the rounding, so each column adds up to the middle figure as shown.
  return {k,property:option[k]!=='market',...r,tax:r.start+r.growth+r.rent+r.paydown-r.end};});
 const WHY=[['Start today','start'],['Price growth','growth'],['Rent less loan payments','rent'],['Loan paid down','paydown'],['Tax on sale','tax']] as const;
 const short3=(k:Key)=>k==='keep'?'Keep':k==='dest'?(dest===RES?'Residential':destWords(dest,mix)):'S&P 500';
 const signed=(v:number)=>v>0?'+'+money(v):v<0?'−'+money(-v):money(0);
 const pctField=(text:string,v:number,set:(v:number)=>void,step=.1)=><NumberField label={text} value={v*100} unit="%" step={step} onChange={x=>set(x/100)}/>;
 const loans:Record<Key,boolean>={keep:asset.loan>0,dest:option.dest==='res'&&res.loan>0,spy:false};
 const cell=(k:Key,v:number|null,has=true)=>v==null||!has?<td key={k}>—</td>:<td key={k}>{money(v)}<span className="ui-caption ui-whatif-delta"> {v>=tests[k].mid?'+':'−'}{short(v-tests[k].mid)}</span></td>;
 return <Card className="ui-whatif" aria-labelledby="whatif-title">{title}{toggle}
 <Takeaway tone={gap>=0?'up':'down'}>{headline(dest,asset,gap,`by ${endYear}`,mix)}</Takeaway>
 <p className="ui-caption">{line}</p>
 {controls}
 <BandChart years={years} highlight="dest" label={`Each choice from ${Math.floor(years0)} to ${endYear}, middle line and range: kept asset net of its loan plus rent until sold, sell choices after tax`} marker={{year:years.at(-1)!,value:paths.keep.mid[horizon],label:'Keep: sold, after tax',role:ROLE.keep}} bands={keys.map(k=>({key:k,label:label[k],role:ROLE[k],...drawn[k]}))}/>
 <p className="ui-caption">All endings are cash in the bank after tax.</p>
 <DataTable label={`After-tax value in ${endYear}`}><thead><tr><th>In {endYear}, after tax</th><th>Low</th><th>Middle</th><th>High</th></tr></thead>
  <tbody>{keys.map(k=><tr key={k} data-tone={ROLE[k]} aria-current={k==='dest'||undefined}><th>{label[k]}</th><td>{money(paths[k].lo[horizon])}</td><td><b>{money(paths[k].mid[horizon])}</b></td><td>{money(paths[k].hi[horizon])}</td></tr>)}</tbody></DataTable>
 <DataTable label={`How each middle case adds up by ${endYear}`}><thead><tr><th>Middle case, {endYear}</th>{keys.map(k=><th key={k} data-tone={ROLE[k]}>{short3(k)}</th>)}</tr></thead>
  <tbody>{WHY.map(([text,f])=><tr key={f}><th>{text}</th>{why.map(w=><td key={w.k}>{!w.property&&(f==='rent'||f==='paydown')?'—':f==='start'?money(w.start):signed(f==='tax'?-w.tax:w[f])}</td>)}</tr>)}
  <tr><th>Cash after sale</th>{why.map(w=><td key={w.k}><b>{money(w.end)}</b></td>)}</tr></tbody></DataTable>
 <DataTable label={`Stress tests: after-tax value in ${endYear}`}><thead><tr><th>Stress test, {endYear}</th>{keys.map(k=><th key={k} data-tone={ROLE[k]}>{short3(k)}</th>)}</tr></thead>
  <tbody><tr><th>Middle case</th>{keys.map(k=><td key={k}><b>{money(tests[k].mid)}</b></td>)}</tr>
  <tr><th>Worst 10 years repeated</th>{keys.map(k=>cell(k,tests[k].worst))}</tr>
  <tr><th>2008-style crash in year one</th>{keys.map(k=>cell(k,tests[k].crash))}</tr>
  <tr><th>Loan rate +2 points at year {REFI_TEST.year}</th>{keys.map(k=>cell(k,tests[k].refi,loans[k]))}</tr></tbody></DataTable>
 <Disclosure title="Levers">
  <div className="ui-whatif-levers">
  <fieldset className="ui-fieldset"><legend>Growth a year, middle case</legend>
   {keys.map(k=><div key={k}>{pctField(label[k],growth[k].mid,v=>setMids({...mids,[k]:v}))}
    <SourceLine>{source[k]!.label??''}: {pct(source[k]!.lo)}–{pct(source[k]!.hi)}, 10th–90th percentile of rolling 10-year returns, {source[k]!.from?.slice(0,4)}–{source[k]!.to?.slice(0,4)}.</SourceLine></div>)}
  </fieldset>
  {option.dest==='res'&&<fieldset className="ui-fieldset"><legend>Loan on the residential purchase</legend>
   <NumberField label="Amount" prefix="$" step={10000} min={0} value={res.loan} onChange={setLoan}/>
   {pctField('Rate',res.rate,setRate,.125)}
   <NumberField label="Term" unit="years" min={1} max={40} value={res.term} onChange={setTerm}/>
   <SourceLine>Default: borrow what the sale leaves, at a typical 30-year rate.</SourceLine>
  </fieldset>}
  <fieldset className="ui-fieldset"><legend>Tax on selling</legend>
   <SelectField label="Federal long-term rate" value={String(tax.federal)} onChange={v=>setTax({federal:+v,niit:tax.niit>0,state:tax.state})} options={[{value:'0.15',label:'15%'},{value:'0.2',label:'20%'}]}/>
   <CheckRow checked={tax.niit>0} onChange={on=>setTax({federal:tax.federal,niit:on,state:tax.state})} title="Net investment income tax (3.8%)" detail="Applies above $200K income ($250K married)"/>
   {pctField('State rate',tax.state,v=>setTax({federal:tax.federal,niit:tax.niit>0,state:v}))}
   <SourceLine>{asset.exclusion?`First ${short(asset.exclusion)} of gain on a home you live in is not taxed.`:base.depreciation?`Depreciation recapture at 25% on ${money(base.depreciation)} taken: an estimate.`:'No depreciation taken.'}</SourceLine>
  </fieldset>
  <fieldset className="ui-fieldset"><legend>Net rent, before loan payments</legend>
   <NumberField label={`${asset.name}, a year`} prefix="$" step={1000} value={income??base.income} onChange={setIncome}/>
   {option.dest==='res'&&pctField('Residential, share of price a year',res.yield,setYld)}
   <SourceLine>{asset.name}: your figures.{option.dest==='res'?' Residential: a typical net yield after costs.':''}</SourceLine>
  </fieldset>
  </div>
 </Disclosure>
 </Card>;
}
/** Fine-print lines for the what-if (the page's one Fine print). */
export const WHATIF_FINE_PRINT=['WHAT IF ANALYSIS is hypothetical: past growth rates replayed forward, not a forecast.',
 'Sell choices are valued as if sold that year, after federal, investment income and state tax on the gain. Looking ahead draws the kept asset at its value less the loan, plus rent kept (after loan payments), until a sale at the end pays that tax; looking back values it after tax. Selling today repays the loan first.',
 'Net rent less loan payments (principal included) is added up without interest; a shortfall is money you add. Loan paid down adds the principal back. Start today is value less loan; after a sale, also less tax. Portfolios include dividends; property growth is price only, so rent counts once.',
 'Stress tests: each choice’s worst 10-year stretch in its history, repeated; its worst 12 months of 2008–09 as year one, then the middle case; any loan refinanced 2 points higher in year 5, paid off over the months it had left.',
 'Not modelled: selling and buying costs, income tax on rent, depreciation after today, a 1031 exchange (which can defer the tax when one investment property is swapped for another), inflation.',
 'Commercial property history starts in 2005, so its range covers about one cycle. A business uses small US companies as a stand-in; an account uses its own return with the S&P 500’s spread. Retirement accounts are left out: withdrawals are taxed as income.',
 'Looking back uses what actually happened, as one steady rate a year: hindsight. The asset’s own past value is an estimate (purchase price grown evenly to today’s).'];
