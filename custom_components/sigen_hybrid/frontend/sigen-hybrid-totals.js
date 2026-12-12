/* SPDX-License-Identifier: GPL-3.0-only
 * Measured energy buckets only. Never integrate power or sum resetting counters.
 */
import { dateAt, periodRange, shiftDate } from './sigen-hybrid-charts.js?v=0.2.16';

export const ENERGY_COUNTERS=Object.freeze({solar_today:'solar_lifetime',home_today:'home_lifetime',battery_charge_today:'battery_charge_lifetime',battery_discharge_today:'battery_discharge_lifetime',grid_import_today:'grid_import_lifetime',grid_export_today:'grid_export_lifetime',ac_today:'ac_plant_lifetime',dc_today:'dc_plant_lifetime',dc_discharge_today:'dc_discharge_lifetime'});
const CLOUD_KEYS={solar_today:'solar_energy',home_today:'home_energy',battery_charge_today:'battery_charge_energy',battery_discharge_today:'battery_discharge_energy',grid_import_today:'grid_import_energy',grid_export_today:'grid_export_energy',ac_today:'ac_energy',dc_today:'dc_charge_energy',dc_discharge_today:'dc_discharge_energy'};
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const empty=()=>Object.fromEntries(Object.keys(ENERGY_COUNTERS).map(key=>[key,null]));
const stamp=value=>typeof value==='number'?value:Date.parse(value);
const measured=value=>value&&!['forecast','predicted','estimated'].some(key=>value[key]===true);
const connections=new WeakMap();
const iso=value=>new Date(value).toISOString();

export function totalsSelection(card,selection=card._statsSelection){
  const timezone=card._config?.timezone??card._hass?.config?.time_zone??'UTC',now=card._now(),today=dateAt(now,timezone);
  const {period='day',date=today}=selection??{};
  if(date>today)throw new RangeError('Energy date must not be in the future');
  const range=periodRange({period,date,timezone,now,weekStart:card._config?.week_start??card._config?.weekStart??1});
  const identity=JSON.stringify([card._config?.config_entry??'',timezone,period,range.start,range.end===now?'now':range.end,card._entities]);
  return {period,date,timezone,now,today,...range,identity};
}

// Cloud daily charts contain kW. A selected day must read a measured daily kWh
// bucket from the week endpoint, then filter to exactly that local calendar day.
export function cloudTotalsRequest(entry,selection){
  const {period,date,timezone,now}=selection;
  const requestPeriod=period==='day'?'week':period;
  const range=period==='day'?periodRange({period:requestPeriod,date,timezone,now,weekStart:1}):selection;
  return {type:'sigen_hybrid/history',config_entry:entry,kind:'power',period:requestPeriod,date,start_time:iso(range.start),end_time:iso(range.end)};
}

function expectedBuckets(selection,step,start=selection.start){
  const dates=[];
  for(let date=dateAt(start,selection.timezone);dates.length<400;date=shiftDate(date,step,1)){
    const time=periodRange({period:'day',date,timezone:selection.timezone,now:selection.now}).start;
    if(time>=selection.end||date>selection.today)break;
    dates.push(time);
  }
  return dates;
}

export function cloudEnergyTotals(response,selection){
  const values=empty(),coverage=[];
  const step=selection.period==='year'?'month':selection.period==='lifetime'?'year':'day';
  for(const [key,remote] of Object.entries(CLOUD_KEYS)){
    const lines=(response?.series??[]).filter(line=>line.key===remote&&measured(line));
    if(lines.length!==1)continue;
    const line=lines[0],factor={Wh:.001,kWh:1,MWh:1000}[line.unit];
    if(!factor)continue;
    const points=new Map();let invalid=false;
    for(const point of line.points??[]){
      const time=stamp(point.time);
      if(!measured(point)||!finite(time)||time<selection.start||time>=selection.end||time>selection.now)continue;
      // Duplicate buckets cannot safely be counted twice, even if values match.
      if(points.has(time)){invalid=true;break;}
      const date=dateAt(time,selection.timezone),boundary=periodRange({period:step,date,timezone:selection.timezone,now:selection.now}).start;
      if(time!==boundary){invalid=true;break;}
      const valid=finite(point.value)&&(!['solar_today','battery_discharge_today','grid_import_today','dc_discharge_today'].includes(key)||point.value>=0);
      points.set(time,valid?Math.abs(point.value)*factor:null);
    }
    if(invalid||!points.size)continue;
    const first=Math.min(...points.keys());
    // Native annual/monthly reports can start at commissioning. Show that
    // coverage explicitly; gaps *inside* the reported interval remain unknown.
    const expected=expectedBuckets(selection,step,first);
    if(expected.some(time=>!finite(points.get(time))))continue;
    values[key]=expected.reduce((sum,time)=>sum+points.get(time),0);
    coverage.push(first);
  }
  return {values,source:'sigenergy_cloud',from:coverage.length?Math.max(...coverage):null,observed_at:response?.observed_at??null};
}

export function recorderTotalsRequest(selection,entities){
  const first=dateAt(selection.start,selection.timezone),before=shiftDate(first,'day',-1);
  return {type:'recorder/statistics_during_period',statistic_ids:[...new Set(Object.values(ENERGY_COUNTERS).map(key=>entities?.[key]).filter(id=>/^sensor\.[a-z0-9_]+$/.test(id??'')))],start_time:iso(periodRange({period:'day',date:before,timezone:selection.timezone,now:selection.now}).start),end_time:iso(selection.end),period:'day',types:['change'],units:{energy:'kWh'}};
}

export function recorderEnergyTotals(response,selection,entities){
  const values=empty(),expected=expectedBuckets(selection,'day');
  for(const [key,counter] of Object.entries(ENERGY_COUNTERS)){
    const points=new Map();let invalid=false;
    for(const row of response?.[entities?.[counter]]??[]){
      const time=stamp(row.start);
      // Core can include a bucket starting at end_time. It belongs to tomorrow.
      if(!finite(time)||time>=selection.end||time>selection.now)continue;
      if(points.has(time)){invalid=true;break;}
      points.set(time,row.change);
    }
    const before=periodRange({period:'day',date:shiftDate(dateAt(selection.start,selection.timezone),'day',-1),timezone:selection.timezone,now:selection.now}).start;
    // The first recorded bucket may be a partial installation day. Require a
    // preceding baseline and every requested day; never call a partial sum full.
    if(invalid||!finite(points.get(before))||expected.some(time=>!finite(points.get(time))||points.get(time)<0))continue;
    values[key]=expected.reduce((sum,time)=>sum+points.get(time),0);
  }
  // Plant load cumulative Modbus registers include EV charging. Cloud's TO_LOAD
  // report separates it. Use the same non-EV Home meaning in this Sankey only.
  separateHome(values,entities);
  return {values,source:'local_recorder',from:selection.start,observed_at:null};
}

export function separateHome(values,entities){
  if(values.home_today===null)return values;
  let chargers=0;
  for(const key of ['ac_today','dc_today']){
    if(!entities?.[key]&&!entities?.[ENERGY_COUNTERS[key]])continue;
    if(!finite(values[key])){values.home_today=null;return values;}
    chargers+=values[key];
  }
  const home=values.home_today-chargers;
  values.home_today=home>=-.02?Math.max(0,home):null;
  return values;
}

export function totalsCacheKey(card,selection=totalsSelection(card)){
  return selection.identity;
}

export async function loadEnergyTotals(card,selection=totalsSelection(card)){
  const hass=card._hass;
  const entry=card._config?.config_entry,entities={...card._entities};
  if(typeof hass?.callWS!=='function')return {values:empty(),source:'unavailable'};
  const connection=hass.connection??hass;
  let cache=connections.get(connection);if(!cache){cache=new Map();connections.set(connection,cache);}
  const key=totalsCacheKey(card,selection),cached=cache.get(key),clock=Date.now();
  if(cached&&cached.expires>clock)return cached.promise;
  const record={expires:clock+(selection.end>selection.now||selection.period==='lifetime'?900000:86400000)};
  record.promise=(async()=>{
    if(entry){
      try{
        const remote=cloudEnergyTotals(await hass.callWS(cloudTotalsRequest(entry,selection)),selection);
        if(Object.values(remote.values).some(finite))return remote;
      }catch{/* Read-only local fallback, using existing recorded cumulative energy. */}
    }
    if(selection.period!=='lifetime'){
      const request=recorderTotalsRequest(selection,entities);
      if(request.statistic_ids.length){
        try{
          const local=recorderEnergyTotals(await hass.callWS(request),selection,entities);
          if(Object.values(local.values).some(finite))return local;
        }catch{/* Keep unknown energy unknown. */}
      }
    }
    record.expires=Date.now()+60000;
    return {values:empty(),source:'unavailable'};
  })();
  cache.set(key,record);while(cache.size>32)cache.delete(cache.keys().next().value);
  return record.promise;
}
