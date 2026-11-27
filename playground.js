import {total,products} from './model.js';
import {stock,today,warehouseReservations,reservationRemaining} from './workflow.js';
import {remaining} from './order-service.js';

const addDays = (date,days) => {
  const value = new Date(date+'T12:00:00Z');
  value.setUTCDate(value.getUTCDate()+days);
  return value.toISOString().slice(0,10);
};
const productName = sku => products.find(product=>product.sku===sku)?.name || sku;

const leadTimes = {Sea:4, Air:1};
export function orderBy(date,months) {
  if (!date) return '';
  const [year,month,day]=date.split('-').map(Number);
  const last=new Date(Date.UTC(year,month-months,0)).getUTCDate();
  return new Date(Date.UTC(year,month-1-months,Math.min(day,last))).toISOString().slice(0,10);
}
export function freightPlan(date,asOf=today()) {
  const sea=orderBy(date,leadTimes.Sea);
  const air=orderBy(date,leadTimes.Air);
  const suggested=!date?'Confirm need date':asOf<=sea?'Sea':asOf<=air?'Air':'Escalate shortage';
  return {sea,air,suggested};
}

export function reviewOrder(orders,customer,items) {
  const previous = orders.find(order=>order.customer===customer&&order.status==='Approved');
  const previousCodes = new Set(previous?.items.map(item=>item.sku));
  const newCodes = [...new Set(items.map(item=>item.sku))].filter(sku=>!previousCodes.has(sku));
  return {previous,newCodes,replacement:customer==='C1'?{sku:'HOME-FAN',date:addDays(today(),18)}:null};
}

export function replenishment(orders,sku,inbound=[],onHand=stock(orders,sku,'FR').onHand+stock(orders,sku,'DE').onHand,reservations=warehouseReservations) {
  const commitments = [];
  for (const order of orders.filter(order=>order.status==='Approved')) {
    for (const delivery of order.deliveries.filter(delivery=>delivery.shipment.status==='Not shipped')) {
      const qty = order.items.reduce((sum,item,index)=>sum+(item.sku===sku?delivery.lines[index]:0),0);
      if(qty) commitments.push({id:delivery.id,qty,date:delivery.shipment.pickup?.date||order.requestedDate||''});
    }
    const unplanned = order.items.reduce((sum,item,index)=>sum+(item.sku===sku?remaining(order,index):0),0);
    if(unplanned) commitments.push({id:order.id,qty:unplanned,date:order.requestedDate||''});
  }
  const held=reservations.filter(row=>row.sku===sku).reduce((sum,row)=>sum+reservationRemaining(orders,row),0);
  const dates=[...new Set(commitments.map(row=>row.date))].sort((a,b)=>(a||'9999').localeCompare(b||'9999'));
  let short=0;
  let need='';
  for(const date of dates){
    const demand=commitments.filter(row=>!date||row.date&&row.date<=date).reduce((sum,row)=>sum+row.qty,0);
    const arriving=inbound.filter(row=>date&&row.date<=date).reduce((sum,row)=>sum+row.qty,0);
    const gap=Math.max(0,demand-onHand+held-arriving);
    if(gap&&!short) need=date;
    short=Math.max(short,gap);
  }
  return {commitments,onHand,held,short,need};
}

export function playground({orders,customers,esc,btn,heading}) {
  const $=selector=>document.querySelector(selector);
  const select=(label,id,entries)=>'<label class="field">'+label+'<select id="'+id+'">'+entries.map(([value,name])=>'<option value="'+esc(value)+'">'+esc(name)+'</option>').join('')+'</select></label>';
  const customerOptions=customers.map(c=>[c.id,c.name]);
  const panel=(title,body)=>'<section class="card order-panel"><h3>'+title+'</h3>'+body+'</section>';
  const table=(headers,rows)=>'<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  function salesResult(customer,items) {
    const {previous,newCodes,replacement}=reviewOrder(orders,customer,items);
    return panel('Order review result',
      (previous?'<p><strong>Previous approved order</strong> · '+esc(previous.id)+'</p>'+
        table(['Previous product codes','Current product codes'],[[esc([...new Set(previous.items.map(i=>i.sku))].join(', ')),esc([...new Set(items.map(i=>i.sku))].join(', '))]])+
        '<p>'+ (newCodes.length?'<strong>Confirm product code changes</strong> · '+esc(newCodes.join(', ')):'No new product codes compared with the previous order.')+'</p>':'<p>No approved order history for this customer.</p>')+
      (replacement?'<p><strong>Upcoming replacement · demo installation record</strong> · '+esc(replacement.sku)+' · '+replacement.date+'</p>':'<p>No replacement schedule on file.</p>'));
  }
  function page(role){
    const intro=heading('AI Playground','Rule-based suggestions and simulated data. Review the evidence before acting.');
    if(role==='Sales') return intro+panel('Review before submitting',
      '<div class="grid">'+select('Customer','pg-customer',customerOptions)+select('Product','pg-product',[...products].reverse().map(p=>[p.sku,p.sku+' · '+p.name]))+'</div>'+
      btn('Review sample order','pg-sales')+' '+btn('Create order','create'))+'<div id="pg-output" aria-live="polite"></div>';
    if(role==='Operations') return intro+panel('Headquarters replenishment',
      '<div class="grid">'+select('Planning data','pg-plan',[['live','Current portal data'],['demo','Sample shortage'],['air','Sample air shipment'],['sea','Sample sea shipment']])+select('Product','pg-product',products.map(p=>[p.sku,p.sku+' · '+p.name]))+'</div>'+
      '<p class="muted">Compares open DOs and approved quantities without a DO against on-hand stock and dated inbound supply.</p>'+
      btn('Calculate replenishment','pg-ops','',true))+'<div id="pg-output" aria-live="polite"></div>';

  }
  function plan(){
    const sku=$('#pg-product').value;
    const scenario=$('#pg-plan').value;
    const demo=scenario!=='live';
    const date=addDays(today(),{demo:7,air:65,sea:160}[scenario]||0);
    const demoOrders=[{id:'SO-DEMO-01',status:'Approved',requestedDate:date,items:[{sku,qty:120}],deliveries:[{id:'DO-DEMO-01',lines:[120],shipment:{status:'Not shipped'}}]}];
    const result=demo?replenishment(demoOrders,sku,[{qty:20,date:addDays(date,-1)}],80,[]):replenishment(orders,sku);
    const inbound=demo?20:0;
    const freight=freightPlan(result.need);
    const demand=result.commitments.reduce((sum,row)=>sum+row.qty,0);
    $('#pg-output').innerHTML=panel('Replenishment result',
      table(['Product','Open demand','On hand','Manual reservations','Confirmed inbound','Suggested quantity'],[[esc(sku),demand,result.onHand,result.held,inbound,result.short]])+
      (result.short?table(['First shortage date','Sea order deadline','Air order deadline','Suggested transport'],[[result.need||'Date unknown',freight.sea||'Date unknown',freight.air||'Date unknown',esc(freight.suggested)]]):'')+
      '<h4>Demand references</h4>'+
      (result.commitments.length?table(['Reference','Quantity','Needed by'],result.commitments.map(row=>[esc(row.id),row.qty,row.date||'Date unknown'])):'<p>No open demand for this product.</p>')+
      '<p class="muted">'+(demo?'Sample data · 20 units are due in before the demand date.':'Current portal data · inbound orders are unavailable and counted as zero.')+'</p>'+
      (result.short?'<div class="card order-panel"><h3>Headquarters order draft</h3><div class="grid"><label class="field">Product<input readonly value="'+esc(sku)+'"></label><label class="field">Quantity<input id="pg-draft-qty" type="number" min="1" value="'+result.short+'"></label><label class="field">Transport<select id="pg-draft-mode">'+['To confirm','Sea','Air'].map(mode=>'<option value="'+mode+'"'+(mode===freight.suggested?' selected':'')+'>'+mode+'</option>').join('')+'</select></label><label class="field">Requested receipt date<input id="pg-draft-date" type="date" value="'+esc(result.need)+'"></label></div><div id="pg-draft" class="callout" aria-live="polite"></div><p class="muted">Draft only · no order is sent.</p></div>':'<p>No replenishment required for the recorded demand.</p>'));
    if(result.short) updateDraft();
  }
  function updateDraft(){
    const sku=$('#pg-product').value;
    $('#pg-draft').innerHTML='<strong>Headquarters replenishment request</strong><p>'+esc(sku)+' · '+esc(productName(sku))+'</p><p><strong>Quantity</strong> · '+esc($('#pg-draft-qty').value)+'</p><p><strong>Requested receipt date</strong> · '+esc($('#pg-draft-date').value||'To confirm')+'</p><p><strong>Transport</strong> · '+esc($('#pg-draft-mode').value)+'</p>';
  }
  function alerts(){
    const rows=products.map(p=>({sku:p.sku,...replenishment(orders,p.sku)})).filter(r=>r.short);
    const sorted=rows.sort((a,b)=>(a.need||'9999').localeCompare(b.need||'9999'));
    return '<div class="warehouse">'+panel('Replenishment alerts (sea 4 months · air 1 month)',
      (sorted.length?table(['Product','Suggested quantity','First shortage date','Sea order deadline','Air order deadline','Suggested transport'],sorted.map(r=>{
        const freight=freightPlan(r.need);
        return [esc(r.sku),r.short,r.need||'Date unknown',freight.sea||'Date unknown',freight.air||'Date unknown',esc(freight.suggested)];
      })):'<p>No shortages projected from approved orders.</p>')+btn('Open replenishment planner','nav','AI Playground'))+'</div>';
  }
  return {alerts,page,salesResult,plan,updateDraft};
}
