import {financeNotices} from './finance-notices.js';
import {playground} from './playground.js';
import {initLanguage} from './language.js';
import {isClosed, canEditOrder, canCancelOrder, editOrder, deleteOrder, decideOrder, get_order, get_order_shipments, get_invoice, invoiceRows, create_notification, upgrade, syncOrder, remaining, pickAvailability, deliveryReserved, makeDelivery, issueInvoice, shipmentAction, updateOverdue, orderPayment} from './order-service.js';
import {allocationDemoCustomers,customers,products,total,createOrder,operate,visibleOrders,repository,workspaceRepository} from './model.js';

import {desks} from './desks.js';
import {today,shortages,fulfil,billingDefaults,invoiceRecord,balance,paymentStatus,warehouses,warehouseReservations,operators,reserveInventory,assignedReservations,reservationRemaining} from './workflow.js';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const money = value => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(value);
const customerName = id => customers.find(customer => customer.id === id).name;
const stamp = value => new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
const badge = (value, color = '') => '<span class="badge '+color+'">'+esc(value)+'</span>';
const btn = (label, action, value = '', primary = false) => '<button type="button" '+(primary?'class="primary" ':'')+'data-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const stored = workspaceRepository.load();
const financeNoticeRecords=stored?.financeNoticeRecords||{};
const orders = stored?.orders || repository.load();
const payments = stored?.payments || [];
let nextOrderNumber=Math.max(stored?.nextOrderNumber||1049,...orders.map(o=>Number(o.id.slice(3))+1));
if (stored) customers.splice(0,customers.length,...stored.customers);
else {
  customers.forEach(c=>Object.assign(c,{salesId:'sales-1',active:true,contact:'Demo Purchasing Desk',email:'orders@'+c.id.toLowerCase()+'.example'}));
  orders.filter(o=>o.invoice).forEach(o=>{
    o.invoiceData=invoiceRecord(o,customers.find(c=>c.id===o.customer),o.created.slice(0,10));
    if(o.payment==='Paid') payments.push({id:'legacy-'+o.id,customer:o.customer,reference:'DEMO-'+o.invoice,date:o.invoiceData.issued,amount:o.invoiceData.amount,allocations:[{invoice:o.invoice,amount:o.invoiceData.amount,date:o.invoiceData.issued}],refunds:[]});
  });
}
for(const c of allocationDemoCustomers) if(!customers.some(row=>row.id===c.id)) customers.push({...c,salesId:'sales-1',active:true,contact:'Demo Purchasing Desk',email:'orders@demo.example'});
orders.forEach(upgrade);
orders.forEach(syncOrder);
for(const payment of payments) {
  for(const allocation of payment.allocations) allocation.orderId ||= get_invoice(orders,allocation.invoice)?.id;
  for(const refund of payment.refunds) refund.orderId ||= payment.orderId || payment.allocations[0]?.orderId;
}
warehouseReservations.push(...(stored?.warehouseReservations||[]));
for(const r of warehouseReservations) if(!r.operatorId){
  const owner=operators.find(o=>o.warehouse===r.warehouse);
  if(owner){r.operatorId=owner.id;r.operator=owner.name;}
}
if(!stored?.allocationDemoVersion){
  reserveInventory(orders,'ops-kim','FR','HOME-LAMP','C4',7000,'고객사 4');
  reserveInventory(orders,'ops-kim','FR','HOME-LAMP','C5',3000,'고객사 5');
  reserveInventory(orders,'ops-park','DE','HOME-LAMP','C4',4000,'고객사 4');
}
const persist = () => workspaceRepository.save({orders,customers,payments,warehouseReservations,financeNoticeRecords,nextOrderNumber,allocationDemoVersion:1});
persist();
let operatorId=operators[0].id;
const currentOperator=()=>operators.find(o=>o.id===operatorId);
let role = 'Operations';
let customer = customers[0].id;
let page = 'Overview';
let selected;
let noticeTimer;
let filter = 'All orders';

const views = {Operations:['Overview','Orders','Notifications','Order history','Inventory','Pickup schedule','AI Playground'],Sales:['Sales overview','Assigned orders','Notifications','Customers','AI Playground'],Finance:['Finance overview','Notifications','Receivables','Overdue invoices','Unallocated receipts','Cash movements','Billing customers','AI Playground'],Customer:['My orders']};
const opsFilters = {
  'Pending approval':o=>o.status==='Pending approval'&&!o.hold,
  'Rejected':o=>o.status==='Rejected',
  'Cancelled':o=>o.status==='Cancelled',
  'Approved':o=>o.status==='Approved',
  'Needs review':o=>!isClosed(o)&&o.flags.length&&!o.review,
  'Awaiting Sales':o=>Boolean(o.hold),
  'Stock shortage':o=>!isClosed(o)&&o.shipment==='Not shipped'&&shortages(orders,o).length,
  'Pickup needed':o=>o.status==='Approved'&&(get_order_shipments(o).some(s=>s.status==='Not shipped'&&!s.pickup)||o.items.some((_,i)=>remaining(o,i)>0)),
  'Pickup today':o=>get_order_shipments(o).some(s=>s.status==='Not shipped'&&s.pickup?.date===today()),
  'POD needed':o=>get_order_shipments(o).some(s=>s.status==='Delivered'&&!s.pod),
  'Invoice needed':o=>!isClosed(o)&&o.deliveries.some(d=>d.shipment.status==='Delivered'&&!o.invoices.some(inv=>inv.deliveryId===d.id)),
  'Out for delivery':o=>o.shipment==='Out for delivery',
  'Delayed shipment':o=>Boolean(o.delay)
};
const metrics = rows => '<section class="stats">'+rows.map(([label,value,target,metricFilter])=>'<button class="stat" data-action="metric" data-value="'+esc(target)+'" data-filter="'+esc(metricFilter||'All orders')+'"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></button>').join('')+'</section>';
const pg=playground({orders,customers,payments,esc,money,btn,heading});
const financePg=financeNotices({orders,customers,payments,records:financeNoticeRecords,esc,money,btn,heading,persist,render,notify});
function save(message) { persist(); $('#dialog').close(); render(); notify(message); }
const desk = desks({customers,orders,payments,esc,money,btn,badge,heading,showDialog,save,metrics,currentOperator});
function heading(title,description,action = '') {
  return '<section class="hero"><div><div class="eyebrow">'+esc(role.toUpperCase())+' PORTAL</div><h1>'+title+'</h1><p>'+description+'</p></div>'+action+'</section>';
}
function orderTable(list, title, withFilter = false) {
  const visible = filter === 'All orders' || !withFilter ? list : list.filter(order => opsFilters[filter]?.(order));
  const table = visible.map(order => '<tr><td><button class="link" data-action="open" data-value="'+esc(order.id)+'">'+esc(order.id)+'</button></td>' +
    (role === 'Customer' ? '' : '<td data-user-content>'+esc(customerName(order.customer))+'</td>') +
    '<td>'+money(total(order))+'</td><td>'+badge((role!=='Customer'&&order.hold?'Awaiting Sales':order.status),order.status === 'Approved'?'good':'warn')+'</td><td>'+badge((order.delay?'Delayed':order.pickup&&order.shipment==='Not shipped'?'Pickup scheduled':order.shipment),order.shipment === 'Delivered'?'good':'neutral')+'</td>'+
    (role === 'Sales'?'<td>'+esc(order.pickup?.date||'—')+'</td><td>'+badge(orderPayment(order,payments).status,'neutral')+'</td>':'')+
    (role === 'Customer' ? '' : '<td>'+(order.flags.length ? badge(order.review?'Reviewed':'Needs review',order.review?'good':'warn') : '—')+'</td>')+'</tr>').join('');
  return '<section class="card"><div class="toolbar"><h2>'+title+'</h2>'+
    (withFilter?'<label>Filter <select id="filter">'+['All orders',...Object.keys(opsFilters)].map(option => '<option'+(option===filter?' selected':'')+'>'+option+'</option>').join('')+'</select></label>':'')+
    '</div>'+(visible.length?'<div class="scroll"><table><thead><tr><th>Order</th>'+(role === 'Customer'?'':'<th>Customer</th>')+'<th>Amount</th><th>Approval</th><th>Shipment</th>'+(role==='Sales'?'<th>Pickup date</th><th>Payment</th>':'')+(role === 'Customer'?'':'<th>Review</th>')+'</tr></thead><tbody>'+table+'</tbody></table></div>':'<p class="muted">No orders match this view.</p>')+'</section>';
}
function history(list, channels) {
  const entries = list.flatMap(order => order.events.map(entry => ({...entry,id:order.id}))).filter(entry => !channels || channels.includes(entry.channel)).sort((a,b)=> b.at.localeCompare(a.at));
  return '<section class="card"><div class="scroll"><table><thead><tr><th>Time</th><th>Order</th><th>Source</th><th>Event</th></tr></thead><tbody>'+entries.map(entry=>'<tr><td>'+stamp(entry.at)+'</td><td><button class="link" data-action="open" data-value="'+esc(entry.id)+'">'+esc(entry.id)+'</button></td><td>'+badge(entry.channel,'neutral')+'</td><td>'+esc(entry.text)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
const shipmentPriority=o=>['In transit','Out for delivery'].includes(o.shipment)?0:o.pickup&&o.shipment==='Not shipped'?1:o.shipment==='Delivered'?3:2;
function notifications(list) {
  return list.flatMap(o=>o.alerts.filter(n=>n.roles.includes(role))).sort((a,b)=>b.at.localeCompare(a.at));
}
function inbox(list,preview=false,embedded=false) {
  const notes=notifications(list);
  return '<section class="card inbox"><div class="toolbar"><h2>Notifications</h2>'+(preview&&!embedded?btn('Open notifications','nav','Notifications'):'')+'</div>'+
    ((preview?notes.slice(0,3):notes).map(n=>'<div class="toolbar note"><div><strong>'+esc(n.message)+'</strong><div class="muted">'+esc(n.orderId)+' · '+stamp(n.at)+(n.email?' · Simulated email':'')+(n.read.includes(role)?' · Read':' · New')+'</div></div><div class="actions">'+(embedded?'':btn('Open order','open',n.orderId))+(!n.read.includes(role)?btn('Mark read','read',n.id):'')+'</div></div>').join('')||'<p class="muted">No notifications.</p>')+'</section>';
}
function render() {
  const eventCount=orders.reduce((sum,o)=>sum+o.alerts.length,0);
  updateOverdue(orders,payments);
  if(eventCount!==orders.reduce((sum,o)=>sum+o.alerts.length,0)) persist();
  $('#crumb').textContent = role+' workspace / '+page;
  $('#nav').innerHTML = views[role].map(view => '<button data-action="nav" data-value="'+view+'" aria-current="'+(view === page)+'">'+view+'</button>').join('');
  const list = role==='Finance'?orders:visibleOrders(orders,role,customer);
  let html;
  if (page==='AI Playground') {
    html=role==='Finance'?financePg.page():pg.page(role);
  } else if (page==='Notifications') {
    html=heading('Notifications','Review business events and open the originating order.')+inbox(list);
  } else if (role === 'Finance') {
    html = desk.finance(page)+(page==='Finance overview'?inbox(list,true):'');
  } else if (role === 'Sales' && page === 'Customers') {
    html = heading('Customers','Manage assigned accounts, contacts, and default delivery addresses.',btn('Register customer','customer-new','',true))+desk.customerGrid(role);
  } else if (role === 'Sales' && page === 'Sales overview') {
    html = heading('Sales overview','Manage customer accounts and follow orders through warehouse dispatch and delivery.',btn('Create order','create','',true))+
      metrics([['Assigned customers',customers.filter(c=>c.salesId==='sales-1'&&c.active).length,'Customers'],...['Pending approval','Awaiting Sales','Needs review','Delayed shipment'].map(name=>[name,list.filter(opsFilters[name]).length,'Assigned orders',name])])+orderTable(list.slice(0,6),'Recent orders')+inbox(list,true);
  } else if (role === 'Sales') {
    html = heading('Assigned orders','Create orders and follow your submissions. Signed in as 영업 담당자 1, demo sales representative.',btn('Create order','create','',true))+orderTable(list,'My orders',true);
  } else if (role === 'Customer') {
    html = heading('My orders','Read-only order and delivery updates for your selected demo account.')+
      '<div class="card toolbar"><label>Demo customer <select id="customer">'+customers.map(entry=>'<option data-user-content value="'+entry.id+'"'+(entry.id===customer?' selected':'')+'>'+esc(entry.name)+'</option>').join('')+'</select></label>'+badge('Read only','neutral')+'</div>'+ '<section class="stats">'+[['Scheduled',list.filter(o=>o.pickup&&o.shipment==='Not shipped').length],['In transit',list.filter(o=>['In transit','Out for delivery'].includes(o.shipment)).length],['Delivered',list.filter(o=>o.shipment==='Delivered').length]].map(([label,count])=>'<div class="stat"><span>'+label+'</span><strong>'+count+'</strong></div>').join('')+'</section>'+orderTable([...list].sort((a,b)=>shipmentPriority(a)-shipmentPriority(b)),'Order summary');
  } else if (page === 'Overview') {
    const stats = ['Pending approval','Needs review','Awaiting Sales','Stock shortage','Pickup today','Pickup needed','POD needed'].map(name=>[name,list.filter(opsFilters[name]).length,'Orders',name]);
    html = heading('Order operations','Review orders, check warehouse stock, and coordinate pickups.',btn('Open order queue','nav','Orders'))+metrics(stats)+pg.alerts()+orderTable(list.slice(0,6),'Recent orders')+inbox(list,true);
  } else if (page === 'Inventory') {
    html=desk.inventory();
  } else if (page === 'Pickup schedule') {
    html=desk.dispatch();
  } else if (page === 'Orders') {
    html = heading('Order queue','Open an order to review anomalies, approve it, and manage fulfilment.')+orderTable(list,'All sales orders',true);
  } else if (page === 'Order history') {
    html = heading('Order history','A timestamped record of approvals, fulfilment, payments, and connector activity.')+history(list);
  }
  $('#content').innerHTML = html;
}
function showDialog(html, focusSelector) {
  const dialog = $('#dialog');
  dialog.innerHTML = html;
  const bar = dialog.querySelector('.toolbar');
  const last = bar.lastElementChild;
  if (last?.tagName === 'BUTTON') {
    const controls = document.createElement('div');
    controls.className = 'actions';
    last.before(controls);
    const languageToggle = document.createElement('button');
    languageToggle.type = 'button';
    languageToggle.setAttribute('data-language-toggle','');
    controls.append(languageToggle,last);
  }
  if (!dialog.open) dialog.showModal();
  if (focusSelector) $(focusSelector)?.focus();
}
function detail(order) {
  const ops = role === 'Operations';
  const external = role === 'Customer';
  const actions = [];
  const canPick=ops&&!isClosed(order)&&!order.hold&&order.items.some((_,i)=>remaining(order,i)>0);
  const reviewNeeded=order.flags.length&&!order.review;
  if (ops&&!isClosed(order)&&!order.hold&&!order.deliveries.length&&!order.erp) actions.push(btn('Request Sales confirmation','fulfil-form','request'));
  if (canPick) actions.push(reviewNeeded?'<button type="button" class="primary" disabled>Create DO</button>':btn('Create DO','doc-action','create:',true));
  if (role==='Sales'&&order.hold) actions.push(btn('Reply and resubmit','fulfil-form','reply',true));
  if(role==='Sales'&&canEditOrder(order)) actions.push(btn(order.status==='Rejected'?'Edit and resubmit':'Edit order','edit-order'),btn('Delete order','decision-form','delete'));
  if(ops&&order.status==='Pending approval'&&canEditOrder(order)) actions.push(btn('Reject order','decision-form','reject'));
  if(ops&&canCancelOrder(order)) actions.push(btn('Cancel order','decision-form','cancel'));
  const payment=orderPayment(order,payments);
  const milestones = [(!external&&order.hold?'Awaiting Sales':order.status),order.shipment];
  if(!external) milestones.push(payment.status);
  const items = order.items.map(item=>'<tr><td>'+esc(products.find(p=>p.sku===item.sku).name)+'</td><td>'+item.qty+'</td><td>'+money(item.price)+'</td></tr>').join('');
  showDialog('<div class="toolbar"><div><div class="muted" data-user-content>'+esc(customerName(order.customer))+'</div><h2>'+esc(order.id)+'</h2></div>'+btn('Close','close')+'</div>'+
    '<div class="pipeline">'+milestones.map(value=>badge(value,value==='Delivered'||value==='Approved'||value==='Paid'?'good':'neutral')).join('')+'</div>'+
    '<section class="card"><h3>Order information</h3><div>'+esc(order.address.street)+' · '+esc(order.address.postal)+' '+esc(order.address.city)+', <span>France</span></div>'+
    (order.requestedDate?'<p>Requested delivery · '+esc(order.requestedDate)+'</p>':'')+'</section>'+
    '<div class="scroll"><table><thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th></tr></thead><tbody>'+items+'</tbody></table></div><p><strong>Order total '+money(total(order))+'</strong></p>'+
    (order.decisionReason?'<p class="callout"><strong>Decision reason</strong> · <span data-user-content>'+esc(order.decisionReason)+'</span></p>':'')+
    (!external&&order.hold?'<p class="callout">Operations request · '+esc(order.hold)+'</p>':'')+

    (!external && order.flags.length?'<div class="callout"><h3>Rule-based anomaly detection</h3><ul>'+order.flags.map(flag=>'<li>'+esc(flag)+'</li>').join('')+'</ul>'+(order.review?'<p>Human review · '+esc(order.review)+'</p>':ops&&!isClosed(order)&&!order.hold?'<div class="actions"><label class="field">Review note<input id="review-note" placeholder="Why is this order acceptable?"></label>'+btn('Clear anomaly','operate','review')+'</div>':'')+'</div>':'')+
    (role==='Sales'&&!canEditOrder(order)?'<p class="muted">Editing and deletion are available before fulfilment starts, except for cancelled orders.</p>':'')+
    (ops&&!canCancelOrder(order)&&!isClosed(order)?'<p class="muted">Orders with shipments, invoices, or ERP records cannot be cancelled.</p>':'')+
    (actions.length?'<div class="actions review-actions">'+actions.join('')+'</div>':'')+'<p id="detail-error" role="alert" class="error"></p>'+
    orderSections(order,external,ops&&!isClosed(order),payment)+
    (!external?'<details class="order-activity"><summary>Activity and notifications</summary>'+
      (notifications([order]).length?inbox([order],true,true):'')+
      '<ul class="history">'+order.events.map(entry=>'<li>'+esc(entry.text)+' <span class="muted">· '+stamp(entry.at)+'</span></li>').join('')+'</ul></details>':'')+
    (ops && order.status==='Approved'?'<details class="order-activity"><summary>Inventory and ERP tools</summary><div class="actions">'+
      (order.reserved&&order.shipment==='Not shipped'?btn('Release full-order reservation','fulfil','release'):'')+
      (!order.erp?btn('Send to simulated ERP','operate','erp'):'<pre class="scroll">'+esc(JSON.stringify(order.erp.payload,null,2))+'</pre>')+'</div></details>':''));
}
function orderSections(order,external,ops,payment) {
  const panel=(title,html)=>'<section class="card order-panel"><h3>'+title+'</h3>'+html+'</section>';
  const empty=text=>'<p class="muted">'+text+'</p>';
  const deliveries=order.deliveries;
  const rows=invoiceRows([order]);
  const list=deliveries.map(d=>{
    const line=d.lines.map((qty,i)=>qty?esc(order.items[i].sku)+' × '+qty:'').filter(Boolean).join(' · ');
    return '<div class="toolbar note"><div><strong>'+esc(d.id)+'</strong><div class="muted">'+esc(warehouses.find(w=>w.id===(d.warehouse||'FR')).name)+' · '+line+'</div>'+ (d.allocations||[]).map(a=>'<div data-user-content>'+esc(a.label||warehouseReservations.find(r=>r.id===a.reservationId)?.note||a.sku)+' × '+a.quantity+'</div>').join('')+'</div></div>';
  }).join('');
  const shipments=deliveries.map(d=>{
    const ship=d.shipment;
    const active=['In transit','Out for delivery'].includes(ship.status);
    return '<div class="note"><div class="toolbar"><strong>'+esc(ship.id)+'</strong>'+badge(ship.status)+'</div>'+
      '<p>'+esc(ship.tracking||'Tracking pending')+(ship.pickup?' · '+esc(ship.pickup.date+' '+ship.pickup.slot+' · '+ship.pickup.carrier):'')+'</p>'+
      (ship.delay?'<p class="callout">Delivery delayed'+(external?'':' · '+esc(ship.delay))+'</p>':'')+
      (ops?'<div class="actions">'+(ship.status==='Not shipped'&&deliveryReserved(order,d)?btn(ship.pickup?'Change pickup':'Schedule pickup','doc-action','pickup:'+d.id)+(ship.pickup?btn('Confirm dispatch','doc-action','dispatch:'+d.id,true):''):'')+
        (active?btn('Check simulated Carrier','doc-action','check:'+d.id)+btn(ship.delay?'Clear delay':'Record delay','doc-action',(ship.delay?'clear':'delay')+':'+d.id):'')+
        (ship.status==='Delivered'&&!ship.pod?btn('Retry simulated POD','doc-action','check:'+d.id):'')+'</div>':'')+'</div>';
  }).join('');
  const docs=get_order_shipments(order).filter(s=>s.pod||s.podAttempted).map(s=>'<p>'+esc(s.id+' · '+(s.pod?s.pod.reference+' · '+s.pod.signedBy:'POD unavailable'))+'</p>').join('');
  const invoices=rows.map(row=>'<div class="note"><strong>'+esc(row.invoice)+'</strong> · '+esc(row.invoiceData.deliveryId||'Legacy invoice')+' · '+money(row.invoiceData.amount/100)+' · Due '+esc(row.invoiceData.due)+' · '+badge(paymentStatus(row,payments))+
    ((ops||role==='Finance')?'<details><summary>Billing snapshot</summary><p>'+esc(row.invoiceData.billing.legal)+' · '+esc(row.invoiceData.billing.email)+'<br>'+esc(row.invoiceData.billing.street+', '+row.invoiceData.billing.postal+' '+row.invoiceData.billing.city)+'<br>'+esc(row.invoiceData.billing.vat)+' · '+esc(row.invoiceData.billing.terms)+' days</p></details>':'')+
    (role==='Finance'&&balance(row,payments)?btn('Record receipt for invoice','receipt',row.invoice):'')+'</div>').join('');
  const movements=payments.flatMap(p=>[...p.allocations.filter(a=>a.orderId===order.id).map(a=>'<p>Receipt '+esc(p.reference)+' · '+esc(a.invoice)+' · '+money(a.amount/100)+'</p>'),...p.refunds.filter(r=>r.orderId===order.id).map(r=>'<p>Refund '+esc(r.reference)+' · '+money(r.amount/100)+'</p>')]).join('');
  return (!external?orderFlow(order):'')+'<div class="grid order-grid">'+(!external&&(!ops||deliveries.length)?panel('Delivery orders (DOs)',list||empty('No delivery orders yet.')):'')+
    ((!ops||deliveries.length)?panel('Shipments and tracking',(ops?'<p class="muted">Simulated Carrier connector. Checks advance the demo carrier and attempt POD collection on delivery.</p>':'')+(shipments||empty('No shipment yet.'))):'')+
    (!external&&(!ops||rows.length)?panel('Invoices',invoices||empty('No invoices issued.'))+panel('Payments','<p>'+esc(payment.status)+' · Outstanding '+money(payment.outstanding/100)+'</p>'+movements):'')+
    ((!ops||docs)?panel('Documents and PODs',docs||empty('No proof of delivery available.')):'')+'</div>'+
    (ops?'<p id="doc-error" class="error" role="alert"></p>':'');
}
function orderFlow(order) {
  const rows=order.deliveries.map(d=>{
    const invoice=order.invoices.find(inv=>inv.deliveryId===d.id);
    const ship=d.shipment;
    const pending=isClosed(order)?order.status:ship.status==='Delivered'?'Awaiting Operations issuance':'Awaiting delivery completion';
    return '<tr><td><strong>'+esc(order.id)+'</strong><div class="muted">'+esc(d.id)+'</div></td><td><strong>'+esc(ship.id)+'</strong><div>'+badge(isClosed(order)?order.status:ship.status)+'</div><div class="muted">'+esc(ship.tracking||'Tracking pending')+'</div></td><td>'+(invoice?'<strong>'+esc(invoice.id)+'</strong><div>'+money(invoice.amount/100)+'</div><div>'+badge('Issued')+'</div><div class="muted">Issued date · '+esc(invoice.issued)+'</div>':badge(pending,'neutral')+(role==='Operations'&&!isClosed(order)&&ship.status==='Delivered'?btn('Issue invoice','doc-action','invoice:'+d.id,true):''))+'</td></tr>';
  }).join('');
  return '<section class="card order-flow"><h3>Order → Shipment → Invoice</h3><p class="muted">Operations reviews completed deliveries and issues invoices manually.</p>'+(rows?'<div class="scroll"><table><thead><tr><th>Order / Delivery order</th><th>Shipment</th><th>Invoice</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="muted">No shipment yet.</p>')+'</section>';
}
function documentAction(value) {
  const [action,id]=value.split(':');
  const d=selected.deliveries.find(row=>row.id===id);
  if(action==='create'){ pickForm(selected); return; }
  if(!d) return;
  if(!['invoice','dispatch','check','clear','delay','pickup'].includes(action)) return;
  if(action==='invoice'){
    issueInvoice(selected,d,customers.find(c=>c.id===selected.customer));
  } else if(['dispatch','check','clear'].includes(action)){
    shipmentAction(orders,selected,d,action==='clear'?'delay':action);
  } else {
    const field=(label,name,type,value='',extra='')=>'<label class="field">'+label+'<input required name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
    const select=(label,name,options,current)=>'<label class="field">'+label+'<select name="'+name+'">'+options.map(v=>'<option'+(current===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>';
    const fields=action==='delay'?field('Reason for delay','note','text'):field('Pickup date','date','date',d.shipment.pickup?.date||today(),'min="'+today()+'"')+
      select('Pickup window','slot',['08:00–10:00','10:00–12:00','13:00–15:00','15:00–17:00'],d.shipment.pickup?.slot)+select('Carrier','carrier',['Carrier Demo','Carrier B Demo'],d.shipment.pickup?.carrier);
    showDialog('<div class="toolbar"><h2>'+esc(selected.id)+'</h2>'+btn('Back to order','open',selected.id)+'</div><form data-document="'+esc(value)+'"><div class="grid">'+fields+'</div><button class="primary">Save update</button><p class="error" role="alert"></p></form>');
    return;
  }
  syncOrder(selected); persist(); render(); detail(selected); notify('Order updated');
}
function pickForm(order,warehouse=currentOperator().warehouse) {
  const rows=order.items.map((item,i)=>{
    const left=remaining(order,i);
    if(!left) return '';
    const reservations=assignedReservations(orders,operatorId,order.customer,item.sku,warehouse);
    const product='<strong>'+esc(item.sku)+'</strong><div>'+esc(products.find(p=>p.sku===item.sku).name)+'</div>';
    if(!reservations.length) return '<tr><td>'+product+'</td><td>'+left+'</td><td colspan="4">No reserved stock for this customer.</td></tr>';
    return reservations.map(r=>{
      const available=reservationRemaining(orders,r);
      const limit=order.reserved?0:Math.min(left,available);
      return '<tr><td>'+product+'</td><td>'+left+'</td><td data-user-content>'+esc(r.note||'—')+'</td><td>'+available+'</td><td><input aria-label="'+esc(item.sku+' · '+(r.note||r.id))+'" data-pick="'+i+'" data-reservation="'+esc(r.id)+'" data-available="'+available+'" type="number" min="0" step="1" max="'+limit+'" value="0" required></td><td><button type="button" data-action="pick-line" data-value="'+i+':'+esc(r.id)+'" '+(limit?'':'disabled')+'>Pick</button></td></tr>';
    }).join('');
  }).join('');
  showDialog('<div class="toolbar"><div><div class="muted">'+esc(order.id)+' · '+esc(customerName(order.customer))+'</div><h2>Create delivery order (DO)</h2></div>'+btn('Back to order','open',order.id)+'</div>'+
    '<form data-document="create:"><div class="toolbar"><input type="hidden" name="warehouse" value="'+esc(warehouse)+'">'+btn('Pick all available','pick-all')+'</div>'+
    '<div class="scroll"><table class="pick-table"><thead><tr><th>Order item</th><th>Remaining</th><th>Stock label</th><th>Remaining allocation</th><th>Pick quantity</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<p class="muted" id="pick-summary" aria-live="polite">0 units selected</p><p class="muted">Choose reserved stock rows and enter the quantity to ship from each.</p>'+
    (order.reserved?'<p class="callout">Release the legacy full-order reservation before using assigned stock.</p>':'')+
    '<div class="actions"><button class="primary">'+(order.status==='Approved'?'Create DO':'Approve and create DO')+'</button></div><p class="error" role="alert"></p></form>');
}
function fillPicks(target) {
  const fields=[...document.querySelectorAll('[data-pick]')];
  const usedRows=new Map(),usedLines=new Map();
  const matches=field=>target===undefined||field.dataset.pick+':'+field.dataset.reservation===target;
  const add=field=>{
    const id=field.dataset.reservation,i=Number(field.dataset.pick),qty=Number(field.value);
    usedRows.set(id,(usedRows.get(id)||0)+qty);usedLines.set(i,(usedLines.get(i)||0)+qty);
  };
  fields.filter(field=>!matches(field)).forEach(add);
  fields.filter(matches).forEach(field=>{
    const i=Number(field.dataset.pick),id=field.dataset.reservation;
    field.value=Math.max(0,Math.min(Number(field.max),Number(field.dataset.available)-(usedRows.get(id)||0),remaining(selected,i)-(usedLines.get(i)||0)));
    add(field);
  });
  updatePickSummary();
}
function updatePickSummary(){
  $('#pick-summary').textContent=[...document.querySelectorAll('[data-pick]')].reduce((n,input)=>n+Number(input.value),0)+' units selected';
}
function addLine(item) {
  const line = document.createElement('div');
  line.className = 'line';
  line.innerHTML = '<label class="field">Product<select name="sku">'+products.map(p=>'<option value="'+p.sku+'">'+esc(p.name)+'</option>').join('')+'</select></label>'+
    '<label class="field">Quantity<input name="qty" type="number" min="1" step="1" required></label><label class="field">Unit price (€)<input name="price" type="number" min=".01" step=".01" required></label>'+btn('Remove line','remove');
  if(item) for(const key of ['sku','qty','price']) line.querySelector('[name='+key+']').value=item[key];
  $('#lines').append(line);
  $('#lines').querySelectorAll('[data-action=remove]').forEach(button=>button.disabled=$('#lines').children.length===1);
}
function fillAddress() {
  const entry = customers.find(item=>item.id===$('#form-customer').value);
  for (const key of ['street','postal','city']) $('#'+key).value = entry[key];
}
function salesCustomers() { return customers.filter(c=>c.salesId==='sales-1'&&c.active); }
function form(customerId,editing) {
  const active=salesCustomers();
  if(!active.length){ notify('Register or activate a customer first'); return; }
  showDialog('<div class="toolbar"><h2>'+(editing?'Edit sales order':'Create sales order')+'</h2>'+btn('Close','close')+'</div><form id="order-form" data-edit="'+esc(editing?.id||'')+'">'+
    '<label class="field">Customer<select id="form-customer">'+active.map(entry=>'<option data-user-content value="'+entry.id+'"'+(entry.id===customerId?' selected':'')+'>'+esc(entry.name)+'</option>').join('')+'</select></label>'+
    '<p class="muted">Delivery addresses are checked using demo rules for France.</p><div class="grid"><label class="field">Street address<input id="street" required maxlength="120"></label><div class="row"><label class="field">Postal code<input id="postal" inputmode="numeric" maxlength="5" required></label><label class="field">City<input id="city" maxlength="60" required></label></div></div>'+
    '<label class="field">Requested delivery date<input id="requested-date" type="date" min="'+today()+'"></label><h3>Order lines</h3><div id="lines" class="lines"></div><div class="actions">'+btn('Add product','add')+btn('Review order','pg-order')+'<button class="primary">'+(editing?'Save and resubmit':'Submit order')+'</button></div><div id="pg-order-result" aria-live="polite"></div><p id="form-error" class="error" role="alert"></p></form>','#form-customer');
  if(editing) {
    editing.items.forEach(addLine);
    for(const key of ['street','postal','city']) $('#'+key).value=editing.address[key];
    $('#requested-date').value=editing.requestedDate||'';
    $('#requested-date').removeAttribute('min');
  } else {addLine(); fillAddress();}
}
function decisionForm(action) {
  const label={delete:'Delete order',reject:'Reject order',cancel:'Cancel order'}[action];
  if(!label) return;
  showDialog('<div class="toolbar"><h2>'+label+'</h2>'+btn('Back to order','open',selected.id)+'</div><p>'+esc(selected.id)+'</p><form data-decision="'+action+'">'+(action==='delete'?'<p>This permanently deletes the order from this demo.</p>':'<label class="field">Decision reason<textarea name="reason" required maxlength="1000" rows="4"></textarea></label>')+'<button class="primary">'+label+'</button><p class="error" role="alert"></p></form>');
}
function fulfilForm(action) {
  const field=(label,name,initial='',type='text')=>'<label class="field">'+label+'<input required type="'+type+'" name="'+name+'" value="'+esc(initial)+'"></label>';
  const o=selected;
  const fields={
    request:'<label class="field">Message to Sales<textarea name="note" required rows="4" maxlength="1000" placeholder="What should Sales confirm?"></textarea></label>',
    reply:'<div class="grid">'+field('Response to Operations','note')+['street','postal','city'].map((k,i)=>field(['Street address','Postal code','City'][i],k,o.address[k])).join('')+o.items.map((item,i)=>field(item.sku+' quantity','qty'+i,item.qty,'number')).join('')+'</div>',
    delay:field('Reason for delay','note'),
    pickup:'<div class="grid">'+field('Pickup date','date',o.pickup?.date||today(),'date')+['slot','carrier'].map((key,i)=>'<label class="field">'+['Pickup window','Carrier'][i]+'<select name="'+key+'">'+(i?['Carrier Demo','Carrier B Demo']:['08:00–10:00','10:00–12:00','13:00–15:00','15:00–17:00']).map(v=>'<option'+(o.pickup?.[key]===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')+'</div>'
  };
  showDialog('<div class="toolbar"><h2>'+esc(o.id)+'</h2>'+btn('Back to order','open',o.id)+'</div><form data-fulfil="'+action+'">'+fields[action]+'<div class="actions"><button class="primary">'+(action==='request'?'Send confirmation request':'Save update')+'</button></div><p role="alert" class="error"></p></form>');
}
function updateFulfil(action,data) {
  fulfil(orders,selected,action,data);
  if(action==='request') create_notification(selected,'correction',['Sales'],'Order requires correction · '+selected.hold);
  if(action==='reply') create_notification(selected,'resubmitted',['Operations'],'Sales resubmitted the order');
  syncOrder(selected);
  persist(); render(); detail(selected); notify('Order updated');
}
function notify(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  noticeTimer = setTimeout(()=>$('#notice').textContent='',3500);
}
document.addEventListener('change', event => {
  const {id,value} = event.target;
  const stale={'pg-customer':'pg-output','pg-product':'pg-output','pg-plan':'pg-output'};
  if(stale[id]&&$('#'+stale[id])) $('#'+stale[id]).replaceChildren();
  if(event.target.closest('#order-form')) $('#pg-order-result')?.replaceChildren();
  if (id === 'role') { role=value; page=views[role][0]; filter='All orders'; $('#dialog').close(); render(); }
  if (id === 'customer') { customer=value; render(); }
  if (id === 'filter') { filter=value; render(); }
  if (id === 'form-customer') fillAddress();
  if (id === 'customer-filter') refreshCustomerRows();
});
function refreshCustomerRows() {
  $('#customer-results').innerHTML=desk.customerRows(role,$('#customer-search').value,$('#customer-filter').value);
}
document.addEventListener('input',e=>{ if(['pg-draft-date','pg-draft-qty','pg-draft-mode'].includes(e.target.id)) pg.updateDraft(); if(e.target.id==='customer-search') refreshCustomerRows(); if(e.target.hasAttribute('data-pick')) updatePickSummary(); });
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const {action,value} = button.dataset;
  if(role==='Operations'&&action==='stock-reserve') desk.reserveStock(value);
  if(role==='Operations'&&action==='stock-release') {try {desk.releaseStock(value);} catch(error){notify(error.message);}}
  if(action==='pg-sales'&&role==='Sales') $('#pg-output').innerHTML=pg.salesResult($('#pg-customer').value,[{sku:$('#pg-product').value}]);
  if(action==='pg-order'&&role==='Sales') $('#pg-order-result').innerHTML=pg.salesResult($('#form-customer').value,[...$('#lines').querySelectorAll('[name=sku]')].map(input=>({sku:input.value})));
  if(action==='pg-ops'&&role==='Operations') pg.plan();
  if(role==='Finance'&&['finance-notice','finance-review','finance-terminate'].includes(action)) financePg.action(action,value);
  if (action === 'nav' && views[role].includes(value)) { page=value; filter='All orders'; render(); }
  if (action === 'metric' && views[role].includes(value)) {page=value; filter=button.dataset.filter; render();}
  if(action==='edit-order'&&role==='Sales'&&selected&&canEditOrder(selected)) form(selected.customer,selected);
  if(action==='decision-form'&&selected&&((role==='Sales'&&value==='delete')||(role==='Operations'&&['reject','cancel'].includes(value)))) decisionForm(value);
  if (action === 'create' && role==='Sales') form(value);
  if (action === 'customer-new'&&role==='Sales') desk.newCustomer();
  if (action === 'customer-detail'&&['Finance','Sales'].includes(role)) desk.customerDetail(value,role);
  if (action === 'receipt'&&role==='Finance') desk.receipt(value);
  if (action==='read') {
    const list=role==='Finance'?orders:visibleOrders(orders,role,customer);
    const note=notifications(list).find(n=>n.id===value);
    if(note&&!note.read.includes(role)){note.read.push(role);persist();render();if($('#dialog').open&&selected) detail(selected);}
  }
  if(role==='Operations'&&action==='pick-all') fillPicks();
  if(role==='Operations'&&action==='pick-line') fillPicks(value);
  if(action==='doc-action'&&role==='Operations'&&selected){
    try {documentAction(value);} catch(error){$('#doc-error').textContent=error.message;}
  }
  if (action === 'receipt-detail'&&role==='Finance') desk.receiptDetail(value);
  if (action === 'fulfil-form'&&selected&&(role==='Operations'||(role==='Sales'&&value==='reply'))) fulfilForm(value);
  if (action === 'fulfil'&&role==='Operations'&&selected) {
    try {updateFulfil(value);} catch(error){$('#detail-error').textContent=error.message;}
  }
  if (action === 'close') $('#dialog').close();
  if (action === 'add' && role==='Sales') addLine();
  if (action === 'remove' && role==='Sales' && $('#lines').children.length>1) {
    button.closest('.line').remove();
    if ($('#lines').children.length===1) $('#lines').querySelector('[data-action=remove]').disabled=true;
  }
  if (action === 'open') {
    selected = get_order(role==='Finance'?orders:visibleOrders(orders,role,customer),value);
    if (selected) detail(selected);
  }
  if (action === 'operate' && role==='Operations' && selected) {
    try {
      if(value==='approve'&&selected.hold) throw Error('Wait for the Sales response before approving.');
      if(!['approve','review','erp'].includes(value)) throw Error('Use the order document sections to manage fulfilment.');
      operate(selected,value,$('#review-note')?.value);
      persist();
      render(); detail(selected); notify('Order updated');
    } catch(error) { $('#detail-error').textContent=error.message; }
  }
});
document.addEventListener('submit', event => {
  const formElement=event.target;
  if(formElement.dataset.decision){
    event.preventDefault();
    try {
      const action=formElement.dataset.decision;
      if(action==='delete') deleteOrder(orders,selected,role);
      else decideOrder(selected,role,action,new FormData(formElement).get('reason'));
      persist(); render();
      if(action==='delete'){selected=null;$('#dialog').close();notify('Order deleted');}
      else {detail(selected);notify('Order updated');}
    } catch(error){formElement.querySelector('[role=alert]').textContent=error.message;}
    return;
  }
  if(formElement.dataset.document&&role==='Operations'&&selected){
    event.preventDefault();
    try {
      const [action,id]=formElement.dataset.document.split(':');
      const data=Object.fromEntries(new FormData(formElement));
      if(action==='create') {
        const lines=selected.items.map(()=>0),allocations=[];
        for(const input of formElement.querySelectorAll('[data-pick]')) {
          const i=Number(input.dataset.pick),quantity=Number(input.value);
          lines[i]+=quantity;
          if(quantity!==0) allocations.push({reservationId:input.dataset.reservation,sku:selected.items[i].sku,quantity});
        }
        makeDelivery(orders,selected,lines,()=>operate(selected,'approve'),data.warehouse,operatorId,allocations);
      }
      else shipmentAction(orders,selected,selected.deliveries.find(d=>d.id===id),action,action==='delay'?data.note:data);
      syncOrder(selected);persist();render();detail(selected);notify('Order updated');
    } catch(error){formElement.querySelector('[role=alert]').textContent=error.message;}
    return;
  }
  if(formElement.dataset.desk||formElement.dataset.fulfil){
    event.preventDefault();
    try {
      if(formElement.dataset.desk) desk.submit(formElement,role);
      else {
        const action=formElement.dataset.fulfil;
        const data=Object.fromEntries([...new FormData(formElement)].map(([k,v])=>[k,v.trim()]));
        if(role==='Sales'&&action==='reply') updateFulfil(action,{note:data.note,quantities:selected.items.map((_,i)=>data['qty'+i]),address:{street:data.street,postal:data.postal,city:data.city}});
        else if(role==='Operations') updateFulfil(action,action==='pickup'?data:data.note);
      }
    } catch(error){formElement.querySelector('[role=alert]').textContent=error.message;}
    return;
  }
  if (event.target.id!=='order-form') return;
  event.preventDefault();
  if (role!=='Sales') return;
  try {
    const address = Object.fromEntries(['street','postal','city'].map(key=>[key,$('#'+key).value.trim()]));
    const items = [...document.querySelectorAll('.line')].map(line=>({sku:line.querySelector('[name=sku]').value,qty:Number(line.querySelector('[name=qty]').value),price:Number(line.querySelector('[name=price]').value)}));
    const id = 'SO-'+nextOrderNumber;
    const idCustomer=$('#form-customer').value;
    if(!salesCustomers().some(c=>c.id===idCustomer)) throw Error('Select an active assigned customer.');
    if(formElement.dataset.edit){
      const order=get_order(orders,formElement.dataset.edit);
      editOrder(order,role,idCustomer,address,items,$('#requested-date').value);
      persist();render();detail(order);notify('Order updated');return;
    }
    const order = createOrder(id,idCustomer,address,items);
    order.requestedDate=$('#requested-date').value;
    upgrade(order);
    order.alerts.length=0;
    create_notification(order,'submitted',['Operations'],'New order submitted');
    nextOrderNumber++;
    orders.unshift(order);
    try {persist();} catch(error){orders.shift(); throw error;}
    page='Assigned orders';
    filter='All orders';
    $('#dialog').close(); render(); notify(id+' submitted for approval');
  } catch(error) { $('#form-error').textContent=error.message; }
});
render();
initLanguage();
