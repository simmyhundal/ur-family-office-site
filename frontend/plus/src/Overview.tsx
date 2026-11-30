import {useMemo} from 'react';
import {deriveView} from './model';
import type {DashboardData} from './types';
import {Card,CardStack,PageHeader,Disclosure,SelectField,tupleOptions,PeriodSelector,StatusMessage,Takeaway,SourceLine,compareWords} from './ui/components';
import {RoiExhibit} from './ui/roi';
import {money,formatDate,periodWords} from './ui/format';
type Props={data:DashboardData;benchmark:string;period:string;onBenchmark(symbol:string):void;onPeriod(key:string):void;onNavigate(tab:string):void};
export function Overview({data,benchmark,period,onBenchmark,onPeriod}:Props){
 const view=useMemo(()=>deriveView(data,benchmark,period),[data,benchmark,period]);const o=data.overview;
 if(!o||view.empty)return <CardStack className="overview"><PageHeader title="Overview"/><Card><StatusMessage kind="info">No accounts yet. In the UFO app, choose “Add accounts”, then refresh.</StatusMessage></Card></CardStack>;
 const span=periodWords(period);
 const lede=compareWords('Your investments are',view.comparison&&view.irr!=null&&view.comparison.irr!=null?view.irr-view.comparison.irr:null,benchmark,view.annualized&&period!=='1y'?`a year ${span}`:span);
 return <CardStack className="overview">
 <PageHeader title="Overview"/>
 <Card className="overview-hero" data-label={`Your portfolio vs. ${benchmark}`}>{lede.tone!=='neutral'||view.comparison?.irr!=null&&view.irr!=null?<Takeaway tone={lede.tone}>{lede.text}</Takeaway>:null}<div className="ui-headline-controls"><h2>{o.accounts} {o.accounts===1?'account':'accounts'}</h2><SelectField label="Benchmark" tone="benchmark" hideLabel value={benchmark} options={tupleOptions(data.benchmarks)} onChange={onBenchmark}/></div>
 <RoiExhibit layout="value" benchmark={benchmark} own={{value:view.value,irr:view.irr,basis:view.annualized?'/year':undefined}} bench={{value:view.comparison?.value,irr:view.comparison?.irr}}
  between={<PeriodSelector value={period} onChange={onPeriod}/>}
  chart={{label:'Portfolio and benchmark value over the selected period',resetKey:period+'/'+benchmark,dates:view.months,zeroBaseline:period==='inception'||period==='all',
   ownKey:view.series[0]?.key,ownLabel:'Your portfolio',own:view.series[0]?.values??[],estimated:view.estimated,
   benchKey:view.series[1]?.key,benchLabel:`${view.series[1]?.key} · same payments`,bench:view.series[1]?.values}}/>
 <SourceLine>your account histories and statements; {benchmark} month-end prices with dividends reinvested. IRR {view.annualized?'a year':'for the period'}, same deposits and withdrawals for both.</SourceLine>
 </Card>
 {view.sources&&<Card className="overview-sources" aria-labelledby="overview-sources-heading"><h2 id="overview-sources-heading">Where your money came from</h2><p className="ui-caption">Your accounts only, {span}.</p>{(()=>{
 const s=view.sources!,rows:[string,number,string][]=[['Starting balance',s.opening,'var(--k5)'],['Deposits',s.deposits,'var(--accent)'],['Withdrawals',-s.withdrawals,'var(--k3)'],[s.gain>=0?'Investment gain':'Investment loss',s.gain,s.gain>=0?'var(--up)':'var(--down)']],max=Math.max(...rows.map(([,v])=>Math.abs(v)),1);
 return <>{rows.map(([label,value,color])=><div className="ui-source-row" key={label}><span>{label}</span><strong className="own-value">{money(value)}</strong><span className="ui-source-track"><i style={{width:`${Math.abs(value)/max*100}%`,background:color}}/></span></div>)}<div className="ui-source-total"><span>Current value</span><span className="own-value">{money(s.value)}</span></div></>;
 })()}</Card>}
 <Disclosure variant="card" title="Fine print"><p>Periods under a year are cumulative; longer ones are annualized. The benchmark gets the same opening balance and payments. Dashed purple: reconstructed history.</p>{o.missing.length>0&&<StatusMessage kind="estimated">Missing history: {o.missing.join(', ')}</StatusMessage>}{!!data.pendingAccounts?.length&&<StatusMessage kind="missing">Waiting for a balance: {data.pendingAccounts.join(', ')}. Not in totals yet.</StatusMessage>}<ul>{o.statements.map(s=><li key={s.label+s.as_of}>{s.label} · {formatDate(s.as_of,'day')}</li>)}</ul>{view.comparison?.note&&<StatusMessage>{view.comparison.note}</StatusMessage>}</Disclosure>
 </CardStack>;
}
export default Overview;
