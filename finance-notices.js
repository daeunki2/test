import {products} from './model.js';
import {invoiceRows} from './order-service.js';
import {balance,today} from './workflow.js';

const maintenanceCodes = new Set(products.filter(product=>product.type==='maintenance').map(product=>product.sku));
function addYears(date,years) {
  const [year,month,day]=date.split('-').map(Number);
  const lastDay=new Date(Date.UTC(year+years,month,0)).getUTCDate();
  return new Date(Date.UTC(year+years,month-1,Math.min(day,lastDay))).toISOString().slice(0,10);
}
function addDays(date,days) {
  const value=new Date(date+'T12:00:00Z');
  value.setUTCDate(value.getUTCDate()+days);
  return value.toISOString().slice(0,10);
}
export function noticeRows(orders,payments,records,now=today()) {
  const annual=orders.filter(o=>o.status==='Approved'&&o.items.some(item=>maintenanceCodes.has(item.sku))).map(order=>{
    const prefix='annual:'+order.id+':';
    let date=addYears(order.created.slice(0,10),1);
    for(let cycle=2;records[prefix+date]?.sent;cycle++) date=addYears(order.created.slice(0,10),cycle);
    return {key:prefix+date,order,date,type:'Annual maintenance notice',eligible:date<=addDays(now,30)};
  });
  const overdue=invoiceRows(orders).map(row=>{
    const outstanding=balance(row,payments);
    return {key:'overdue:'+row.invoice,order:row.order,invoice:row.invoice,date:row.invoiceData.due,type:'Overdue payment notice',outstanding,eligible:row.invoiceData.due<now&&outstanding>0};
  });
  return {annual,overdue};
}
export function financeNotices({orders,customers,payments,records,esc,money,btn,heading,persist,render,notify}) {
  const demoOrder={id:'SO-DEMO-SW',customer:'C1',status:'Approved',created:addYears(addDays(today(),7),-1),items:[{sku:'SERVICE-ANNUAL',qty:1,price:600}],invoices:[{
    id:'INV-DEMO-SW',due:addDays(today(),-12),amount:60000
  }]};
  const trackerExamples = [
    {id:'SO-DEMO-21',customer:'C2',invoice:'INV-DEMO-21',amount:48000,overdueDays:21,sentDays:14},
    {id:'SO-DEMO-22',customer:'C3',invoice:'INV-DEMO-22',amount:125000,overdueDays:45,sentDays:38,reviewDays:7}
  ];
  const exampleStates=new Map(trackerExamples.map(example=>['overdue:'+example.invoice,{
    sent:addDays(today(),-example.sentDays),
    ...(example.reviewDays?{review:addDays(today(),-example.reviewDays)}:{})
  }]));
  const stateFor = key => records[key] || exampleStates.get(key);
  function rows() {
    return noticeRows(orders,payments,records);
  }
  function demoRows() {
    return noticeRows([demoOrder],[],records);
  }
  function available() {
    const actual=rows();
    const example=demoRows();
    const trackerRows=trackerExamples.map(example=>({
      key:'overdue:'+example.invoice,order:{id:example.id,customer:example.customer},invoice:example.invoice,
      date:addDays(today(),-example.overdueDays),type:'Overdue payment notice',outstanding:example.amount,eligible:true
    }));
    return {annual:!actual.annual.some(r=>r.eligible)?[...actual.annual,...example.annual]:actual.annual,overdue:[...actual.overdue,...trackerRows,...(actual.overdue.some(r=>r.eligible||records[r.key]?.sent)&&!records['overdue:INV-DEMO-SW']?.sent?[]:example.overdue)]};
  }
  const customerName = id => customers.find(customer=>customer.id===id)?.name || id;
  const orderLink = order => order.id.startsWith('SO-DEMO-')?esc(order.id)+' · <span>Demo example</span>':btn(esc(order.id),'open',order.id);
  const table = (headers,body) => '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  function page() {
    const {annual,overdue}=available();
    const pending=[...annual,...overdue].filter(row=>row.eligible&&!stateFor(row.key)?.sent).sort((a,b)=>a.date.localeCompare(b.date));
    const tracker=overdue.filter(row=>stateFor(row.key)?.sent);
    return heading('AI Playground','Finance notices and contract follow-up')+
      '<section class="card order-panel"><h2>Notice sending alerts</h2><p class="muted">Annual maintenance notices appear 30 days before the order anniversary. Payment notices appear after the invoice due date.</p>'+
      (pending.length?table(['Notice type','Customer','Order','Invoice','Relevant date','Outstanding','Actions'],pending.map(row=>[row.type,esc(customerName(row.order.customer)),orderLink(row.order),esc(row.invoice||'—'),esc(row.date),row.invoice?money(row.outstanding/100):'—',btn('Record demo notice as sent','finance-notice',row.key)])):'<p>No notices to send.</p>')+
      '</section><section class="card order-panel warehouse"><h2>Overdue contract termination tracker</h2><p class="muted">Review cases after recording the payment notice. Status changes are demo records.</p>'+
      (tracker.length?table(['Customer','Order','Invoice','Notice sent date','Outstanding','Status','Actions'],tracker.map(row=>{
        const state=stateFor(row.key);
        const status=state.terminated?'Termination recorded':row.outstanding===0?'Paid':state.review?'Termination in review':'Awaiting payment';
        const action=row.outstanding>0&&!state.terminated?(state.review?btn('Record termination','finance-terminate',row.key):btn('Start termination review','finance-review',row.key)):'—';
        return [esc(customerName(row.order.customer)),orderLink(row.order),esc(row.invoice),esc(state.sent),money(row.outstanding/100),status,action];
      })):'<p>No cases with an overdue notice recorded.</p>')+'</section>';
  }
  function action(type,key) {
    const {annual,overdue}=available();
    const row=[...annual,...overdue].find(entry=>entry.key===key);
    if(!row) return;
    const previous=records[key];
    const state=stateFor(key);
    let next;
    if(type==='finance-notice'&&row.eligible&&!state?.sent) next={sent:today()};
    if(type==='finance-review'&&row.eligible&&state?.sent&&!state.review) next={...state,review:today()};
    if(type==='finance-terminate'&&row.eligible&&state?.review&&!state.terminated) next={...state,terminated:today()};
    if(!next) return;
    records[key]=next;
    try {persist();} catch(error) {
      if(previous) records[key]=previous;
      else delete records[key];
      notify(error.message);
      return;
    }
    render();
    notify('Demo status saved');
  }
  return {page,action};
}
