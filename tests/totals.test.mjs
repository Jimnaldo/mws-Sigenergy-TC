import test from 'node:test';
import assert from 'node:assert/strict';
import {ENERGY_COUNTERS,totalsSelection,cloudTotalsRequest,cloudEnergyTotals,recorderTotalsRequest,recorderEnergyTotals,loadEnergyTotals} from '../custom_components/sigen_hybrid/frontend/sigen-hybrid-totals.js';
import {periodRange,shiftDate} from '../custom_components/sigen_hybrid/frontend/sigen-hybrid-charts.js';

const NOW=Date.parse('2026-12-03T12:00:00Z');
const fixture=(extra={})=>({_config:{config_entry:'plant'},_entities:{solar_lifetime:'sensor.solar_total'},_hass:{config:{time_zone:'Europe/Dublin'}},_now:()=>NOW,...extra});
const select=(period,date,card=fixture())=>totalsSelection(card,{period,date});
const time=(date,timezone='Europe/Dublin')=>periodRange({period:'day',date,timezone,now:NOW}).start;
const line=(key,dates,values,unit='kWh')=>({key,unit,points:dates.map((date,i)=>({time:time(date),value:Array.isArray(values)?values[i]:values}))});
const response=(...series)=>({series,observed_at:'2026-12-03T11:59:00Z'});
function dates(first,last,step='day'){
 const result=[];for(let date=first;date<=last;date=shiftDate(date,step,1))result.push(date);return result;
}

test('all five totals selectors produce calendar ranges, and daily energy never calls the power endpoint',()=>{
 for(const [period,date] of [['day','2026-12-02'],['week','2026-11-25'],['month','2026-11-18'],['year','2026-11-18'],['lifetime','2026-12-03']]){
  const selected=select(period,date),request=cloudTotalsRequest('plant',selected);
  assert.equal(request.kind,'power');assert.equal(request.period,period==='day'?'week':period);
  assert.ok(Date.parse(request.start_time)<Date.parse(request.end_time));
 }
 assert.throws(()=>select('day','2026-12-04'),/future/);
 const card=fixture({_config:{week_start:0}}),week=select('week','2026-11-25',card);
 assert.equal(week.start,time('2026-11-22'));
 assert.equal(week.end,time('2026-11-29'));
 assert.equal(Date.parse(cloudTotalsRequest('plant',week).start_time),week.start);
 assert.equal(Date.parse(cloudTotalsRequest('plant',week).end_time),week.end);
});

test('selected historical day uses exactly one signed measured energy bucket, including true zero',()=>{
 const selected=select('day','2026-12-02'),result=cloudEnergyTotals(response(line('solar_energy',['2026-12-01','2026-12-02','2026-12-03'],[500,20.94,600]),line('home_energy',['2026-12-02'],-46.71),line('grid_export_energy',['2026-12-02'],0)),selected);
 assert.equal(result.values.solar_today,20.94);assert.equal(result.values.home_today,46.71);assert.equal(result.values.grid_export_today,0);assert.equal(result.values.ac_today,null);
 assert.equal(result.observed_at,'2026-12-03T11:59:00Z');
});

test('week, month, year and lifetime add each native energy bucket exactly once',()=>{
 const cases=[['week','2026-11-25',dates('2026-11-23','2026-11-29'),7],['month','2026-11-15',dates('2026-11-01','2026-11-30'),30],['year','2026-12-03',dates('2026-01-01','2026-12-01','month'),12],['lifetime','2026-12-03',dates('2024-01-01','2026-01-01','year'),3]];
 for(const [period,date,buckets,total] of cases){
  const result=cloudEnergyTotals(response(line('solar_energy',buckets,1000,'Wh'),line('battery_charge_energy',buckets,-.001,'MWh')),select(period,date));
  assert.equal(result.values.solar_today,total,period);assert.equal(result.values.battery_charge_today,total,period);
 }
});

test('calendar totals respect DST, leap February, year ends and a non-UTC plant',()=>{
 for(const [date,hours] of [['2026-03-29',23],['2026-10-25',25]]){
  const selected=select('day',date);assert.equal((selected.end-selected.start)/3600000,hours);
  assert.equal(cloudEnergyTotals(response(line('solar_energy',[date],2)),selected).values.solar_today,2);
 }
 const leap=select('month','2024-02-29');assert.equal(cloudEnergyTotals(response(line('solar_energy',dates('2024-02-01','2024-02-29'),1)),leap).values.solar_today,29);
 const au=fixture({_config:{timezone:'Australia/Sydney'}}),selected=select('day','2026-12-02',au),series={key:'solar_energy',unit:'kWh',points:[{time:time('2026-12-02','Australia/Sydney'),value:8},{time:time('2026-12-03','Australia/Sydney'),value:900}]};
 assert.equal(cloudEnergyTotals(response(series),selected).values.solar_today,8);
});

test('commissioning coverage is explicit and internal gaps, nulls, duplicate buckets and wrong units remain unknown',()=>{
 const selected=select('year','2026-12-03'),good=line('solar_energy',['2026-10-01','2026-11-01','2026-12-01'],[10,20,30]);
 const result=cloudEnergyTotals(response(good),selected);assert.equal(result.values.solar_today,60);assert.equal(result.from,time('2026-10-01'));
 for(const points of [[good.points[0],good.points[2]],[...good.points,{...good.points[0]}],[good.points[0],{...good.points[1],value:null},good.points[2]],[{...good.points[0],time:time('2026-10-02')}]])assert.equal(cloudEnergyTotals(response({...good,points}),selected).values.solar_today,null);
 assert.equal(cloudEnergyTotals(response({...good,unit:'kW'}),selected).values.solar_today,null);
 assert.equal(cloudEnergyTotals(response(good,good),selected).values.solar_today,null);
});

test('forecast, nonfinite, future and end-boundary values cannot inflate energy totals',()=>{
 const selected=select('day','2026-12-02'),good=line('solar_energy',['2026-12-02'],3);
 for(const value of [null,NaN,Infinity,'3',true,-1])assert.equal(cloudEnergyTotals(response({...good,points:[{...good.points[0],value}]}),selected).values.solar_today,null);
 assert.equal(cloudEnergyTotals(response({...good,forecast:true}),selected).values.solar_today,null);
 assert.equal(cloudEnergyTotals(response({...good,points:[...good.points,{time:selected.end,value:999},{time:selected.start-1,value:999},{time:NOW+1,value:999}]}),selected).values.solar_today,3);
});

test('Recorder requests cumulative energy changes in kWh with a preceding baseline and excludes the next day',()=>{
 const selected=select('day','2026-12-02'),entities={solar_lifetime:'sensor.solar_total'},request=recorderTotalsRequest(selected,entities);
 assert.deepEqual(request.statistic_ids,['sensor.solar_total']);assert.deepEqual(request.types,['change']);assert.deepEqual(request.units,{energy:'kWh'});assert.equal(Date.parse(request.start_time),time('2026-12-01'));
 const raw={'sensor.solar_total':[{start:time('2026-12-01'),change:1.57},{start:time('2026-12-02'),change:20.94},{start:time('2026-12-03'),change:999}]};
 assert.equal(recorderEnergyTotals(raw,selected,entities).values.solar_today,20.94);
 raw['sensor.solar_total'].shift();assert.equal(recorderEnergyTotals(raw,selected,entities).values.solar_today,null);
});

test('Recorder month/year/week totals reject incomplete coverage and keep Home separate from chargers',()=>{
 for(const [period,date,first,last] of [['week','2026-11-25','2026-11-23','2026-11-29'],['month','2026-11-15','2026-11-01','2026-11-30'],['year','2025-11-15','2025-01-01','2025-12-31']]){
  const selected=select(period,date),entities={solar_lifetime:'sensor.solar_total'},days=dates(shiftDate(first,'day',-1),last),raw={'sensor.solar_total':days.map(date=>({start:time(date),change:1}))};
  assert.equal(recorderEnergyTotals(raw,selected,entities).values.solar_today,days.length-1,period);
  raw['sensor.solar_total'].splice(2,1);assert.equal(recorderEnergyTotals(raw,selected,entities).values.solar_today,null,period);
 }
 const selected=select('day','2026-12-02'),entities={home_lifetime:'sensor.home',ac_plant_lifetime:'sensor.ac',dc_plant_lifetime:'sensor.dc'},raw=Object.fromEntries([['home',71.44],['ac',24.82],['dc',0]].map(([key,change])=>[`sensor.${key}`,[{start:time('2026-12-01'),change:1},{start:time('2026-12-02'),change}]]));
 assert.ok(Math.abs(recorderEnergyTotals(raw,selected,entities).values.home_today-46.62)<1e-8);
 delete raw['sensor.ac'];assert.equal(recorderEnergyTotals(raw,selected,entities).values.home_today,null);
});

test('shared loads coalesce requests and stay isolated by plant, HA connection and mappings',async()=>{
 const card=fixture(),requests=[];card._hass.callWS=async request=>{requests.push(request);return response(line('solar_energy',['2026-12-02'],20.94));};
 const selected=select('day','2026-12-02',card);
 const [one,two]=await Promise.all([loadEnergyTotals(card,selected),loadEnergyTotals(card,selected)]);
 assert.equal(requests.length,1);assert.equal(one,two);assert.equal(one.values.solar_today,20.94);
 card._config.config_entry='other';await loadEnergyTotals(card,select('day','2026-12-02',card));assert.equal(requests.length,2);
 card._entities={solar_lifetime:'sensor.other'};await loadEnergyTotals(card,select('day','2026-12-02',card));assert.equal(requests.length,3);
 card._hass={...card._hass};await loadEnergyTotals(card,select('day','2026-12-02',card));assert.equal(requests.length,4);
});

test('cloud failure falls back to actual Recorder changes, never today or zero, and unavailable reads are retry bounded',async()=>{
 const card=fixture(),requests=[];card._hass.callWS=async request=>{requests.push(request);if(request.type==='sigen_hybrid/history')throw Error('offline');return {'sensor.solar_total':[{start:time('2026-12-01'),change:1},{start:time('2026-12-02'),change:20.94}]};};
 const result=await loadEnergyTotals(card,select('day','2026-12-02',card));assert.equal(result.source,'local_recorder');assert.equal(result.values.solar_today,20.94);assert.equal(requests.length,2);
 const empty=fixture();let calls=0;empty._hass.callWS=async()=>{calls++;throw Error('offline');};
 const selection=select('month','2026-11-01',empty),missing=await loadEnergyTotals(empty,selection);assert.ok(Object.values(missing.values).every(value=>value===null));await loadEnergyTotals(empty,selection);assert.equal(calls,2);
});

test('all energy keys have plant-wide cumulative mappings; charger device lifetimes are not substituted',()=>{
 assert.equal(Object.keys(ENERGY_COUNTERS).length,9);assert.equal(ENERGY_COUNTERS.ac_today,'ac_plant_lifetime');assert.equal(ENERGY_COUNTERS.dc_today,'dc_plant_lifetime');
});

test('a configuration change while Cloud is pending cannot change the Recorder fallback plant',async()=>{
 const card=fixture();let rejectCloud;const requests=[];
 card._hass.callWS=request=>{requests.push(request);if(request.type==='sigen_hybrid/history')return new Promise((resolve,reject)=>{rejectCloud=reject;});return Promise.resolve({'sensor.solar_total':[{start:time('2026-12-01'),change:1},{start:time('2026-12-02'),change:20.94}]});};
 const pending=loadEnergyTotals(card,select('day','2026-12-02',card));
 card._entities={solar_lifetime:'sensor.other_plant'};card._config.config_entry='other-plant';rejectCloud(Error('offline'));
 const result=await pending;assert.deepEqual(requests[1].statistic_ids,['sensor.solar_total']);assert.equal(result.values.solar_today,20.94);
});
