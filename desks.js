import {invoiceRows,get_invoice,get_order_shipments} from './order-service.js';
import {products,validateAddress} from './model.js';
import {stock,today,billingDefaults,balance,unapplied,settle,paymentStatus,warehouses,warehouseReservations,reservationUsed,reservationRemaining,reserveInventory,releaseInventory} from './workflow.js';
export function desks(ctx) {
  const {customers,orders,payments,esc,money,btn,badge,heading,showDialog,save,currentOperator} = ctx;
  const customerName = id => customers.find(c=>c.id===id).name;
  const field = (label,name,value='',type='text',attributes='required') => '<label class="field">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attributes+'></label>';
  const address = data => field('Street address','street',data.street)+field('Postal code','postal',data.postal)+field('City','city',data.city);
  const table = (columns,rows) => '<section class="card scroll">'+(rows.length?'<table><thead><tr>'+columns.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p class="muted">No records in this view.</p>')+'</section>';
  const orderLink = o => btn(esc(o.id),'open',o.id);
  function customerGrid(role) {
    return '<div class="toolbar"><label>Search customers <input id="customer-search" type="search"></label><label>Status <select id="customer-filter"><option>All</option><option>Active</option><option>Inactive</option></select></label></div><div id="customer-results">'+customerRows(role)+'</div>';
  }
  function customerRows(role, query='', filter='All') {
    return table(['Company','Contact','City','Status'],customers.filter(c=>(role==='Finance'||c.salesId==='sales-1')&&c.name.toLowerCase().includes(query.toLowerCase())&&(filter==='All'||(c.active?'Active':'Inactive')===filter)).map(c=>[btn(esc(c.name),'customer-detail',c.id),esc(role==='Finance'?(c.billing||billingDefaults(c)).email:c.email),esc(c.city),badge(c.active?'Active':'Inactive',c.active?'good':'neutral')]));
  }
  function customerDetail(id,role) {
    const c=customers.find(item=>item.id===id);
    if (!c || (role==='Sales'&&c.salesId!=='sales-1')) return;
    const billing=role==='Finance';
    const data=billing?c.billing||billingDefaults(c):c;
    const fields=billing?field('Billing legal name','legal',data.legal)+field('Accounts email','email',data.email,'email')+field('VAT number','vat',data.vat,'text','')+field('Payment terms (days)','terms',data.terms,'number','required min="0" max="365" step="1"'):field('Company name','name',c.name)+field('Contact name','contact',c.contact)+field('Contact email','email',c.email,'email')+'<label class="field">Status<select name="active"><option value="yes" '+(c.active?'selected':'')+'>Active</option><option value="no" '+(!c.active?'selected':'')+'>Inactive</option></select></label>';
    const history=orders.filter(o=>o.customer===id&&(billing||o.salesId==='sales-1')).map(o=>[orderLink(o),esc(o.status),esc(o.shipment)]);
    dialogForm(c.name,'customer-edit',id,'<div class="grid">'+fields+address(data)+'</div>',billing?'Save billing details':'Save customer',
      '<div class="toolbar"><h3>Order history</h3>'+(!billing&&c.active?btn('Create order for customer','create',id):'')+'</div>'+table(['Order','Approval','Shipment'],history));
  }
  function dialogForm(title,task,id,fields,label,after='') {
    showDialog('<div class="toolbar"><h2>'+esc(title)+'</h2>'+btn('Close','close')+'</div><form data-desk="'+task+'" data-id="'+esc(id)+'">'+fields+'<button class="primary">'+label+'</button><p class="error" role="alert"></p></form>'+after);
  }
  function newCustomer() {
    dialogForm('Register customer','customer-new','','<div class="grid">'+field('Company name','name')+field('Contact name','contact')+field('Contact email','email','','email')+address({})+'</div>','Register customer');
  }
  function inventory() {
    return heading('European warehouse inventory','Reserve stock by operator and customer. DOs consume only your customer’s assigned stock.')+
      warehouses.map(warehouse=>'<section class="warehouse"><h2>'+warehouse.name+'</h2>'+table(['SKU','Product','On hand','Reserved','Available','Actions'],products.map(p=>{
        const counts=stock(orders,p.sku,warehouse.id);
        return [p.sku,p.name,counts.onHand,counts.reserved,counts.available,counts.available>0&&warehouse.id===currentOperator().warehouse?btn('Reserve stock','stock-reserve',warehouse.id+':'+p.sku):'—'];
      }))+'</section>').join('')+
      '<section class="warehouse"><h2>Stock reservation notes</h2>'+table(['Warehouse','SKU','Customer','Reserved by','Allocated quantity','Used in DOs','Remaining allocation','Reservation note','Actions'],warehouseReservations.map(r=>[
        warehouses.find(w=>w.id===r.warehouse).name,esc(r.sku),'<span data-user-content>'+esc(customers.find(c=>c.id===r.customer)?.name||'Legacy reservation')+'</span>','<span data-user-content>'+esc(r.operator)+'</span>',r.quantity,reservationUsed(orders,r.id),reservationRemaining(orders,r),
        '<span data-user-content>'+esc(r.note)+'</span>',r.operatorId===currentOperator().id&&reservationRemaining(orders,r)>0?btn('Release unused allocation','stock-release',r.id):'—'
      ]))+'</section>';
  }
  function reserveStock(value) {
    const [warehouse,sku]=value.split(':');
    const location=warehouses.find(w=>w.id===warehouse);
    if(!location||!products.some(p=>p.sku===sku)) return;
    const available=stock(orders,sku,warehouse).available;
    dialogForm('Reserve stock','stock-reserve',value,'<p>'+location.name+' · '+esc(sku)+'</p><div class="grid">'+
      field('Quantity','quantity',1,'number','required min="1" step="1" max="'+available+'"')+
      '<p data-user-content>'+esc(currentOperator().name)+'</p><label class="field">Customer<select name="customer">'+customers.filter(c=>c.active).map(c=>'<option data-user-content value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label>'+
      field('Reservation note','note','','text','required maxlength="180"')+'</div>','Confirm reservation');
  }
  function releaseStock(id) {
    const snapshot=structuredClone(warehouseReservations);
    releaseInventory(orders,id,currentOperator().id);
    try {save('Reservation released');} catch(error) {warehouseReservations.splice(0,warehouseReservations.length,...snapshot);throw error;}
  }

  function dispatch() {
    const rows=orders.filter(o=>!['Rejected','Cancelled'].includes(o.status)).flatMap(o=>get_order_shipments(o).map(s=>({o,s}))).sort((a,b)=>(a.s.pickup?.date||'9999').localeCompare(b.s.pickup?.date||'9999'));
    return heading('Pickup schedule','Supporting warehouse pickup slots and carrier assignments. Open an order to make changes.')+table(['Order','Shipment','Pickup date','Slot','Carrier','Status'],rows.map(({o,s})=>[orderLink(o),esc(s.id),esc(s.pickup?.date||'Unscheduled'),esc(s.pickup?.slot||'—'),esc(s.pickup?.carrier||'—'),badge(s.status==='Not shipped'?(s.pickup?'Scheduled':'Awaiting pickup'):s.status)]));
  }
  function finance(page) {
    const invoices=invoiceRows(orders);
    const outstanding=invoices.filter(o=>balance(o,payments));
    const overdue=outstanding.filter(o=>o.invoiceData.due<today());
    const unmatched=payments.filter(p=>unapplied(p)>0);
    const widgets=[['Receivables',money(outstanding.reduce((n,o)=>n+balance(o,payments),0)/100),'Receivables'],['Overdue invoices',overdue.length,'Overdue invoices'],['Unallocated receipts',money(unmatched.reduce((n,p)=>n+unapplied(p),0)/100),'Unallocated receipts'],['Cash movements',payments.length+payments.reduce((n,p)=>n+p.refunds.length,0),'Cash movements']];
    const head=heading(page==='Finance overview'?'Finance overview':page,'Review invoices, allocate receipts, and record demo refunds.',btn('Record receipt','receipt','',true));
    if(page==='Billing customers') return heading('Billing customers','Manage billing identities and payment terms.')+customerGrid('Finance');
    if(page==='Finance overview') return head+ctx.metrics(widgets)+invoiceTable(outstanding.slice(0,8));
    if(page==='Receivables'||page==='Overdue invoices') return head+invoiceTable(page==='Receivables'?invoices:overdue);
    const entries=(page==='Unallocated receipts'?unmatched:payments).flatMap(p=>[[btn(esc(p.reference),'receipt-detail',p.id),esc(customerName(p.customer)),esc(p.date),'Receipt',money(p.amount/100),money(unapplied(p)/100)],...(page==='Unallocated receipts'?[]:p.refunds.map(r=>[esc(r.reference),esc(customerName(p.customer)),esc(r.date),'Refund',money(-r.amount/100),'—']))]);
    return head+table(['Reference','Customer','Date','Type','Amount','Unallocated'],entries);
  }
  function invoiceTable(list) {
    return table(['Invoice','Order','Customer','Due date','Amount','Outstanding','Status'],list.map(o=>[esc(o.invoice),orderLink(o),esc(customerName(o.customer)),o.invoiceData.due,money(o.invoiceData.amount/100),money(balance(o,payments)/100),badge(paymentStatus(o,payments))+(balance(o,payments)&&o.invoiceData.due<today()?' '+badge('Overdue','warn'):'')]));
  }
  function receipt(invoiceId) {
    const row=get_invoice(orders,invoiceId);
    dialogForm('Record receipt','receipt-new','','<div class="grid">'+(row?'<input type="hidden" name="orderId" value="'+row.id+'"><input type="hidden" name="invoice" value="'+row.invoice+'">':'')+'<label class="field">Customer<select name="customer">'+customers.filter(c=>!row||row.customer===c.id).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label>'+field('Receipt reference','reference')+field('Receipt date','date',today(),'date','required max="'+today()+'"')+field('Amount (€)','amount','','number','required min=".01" step=".01"')+'</div>','Save receipt');
  }
  function receiptDetail(id) {
    const p=payments.find(e=>e.id===id);
    if(!p) return;
    const available=unapplied(p);
    const eligible=invoiceRows(orders).filter(o=>o.customer===p.customer&&balance(o,payments));
    const suggested=eligible.filter(o=>p.reference.toLowerCase().includes(o.invoice.toLowerCase()));
    const refundOrders=orders.filter(o=>o.customer===p.customer);
    const refundOrder='<label class="field">Originating order<select name="orderId">'+refundOrders.map(o=>'<option'+((p.orderId||p.allocations[0]?.orderId)===o.id?' selected':'')+'>'+o.id+'</option>').join('')+'</select></label>';
    const amount=field('Amount (€)','amount','','number','required min=".01" max="'+(available/100)+'" step=".01"');
    showDialog('<div class="toolbar"><h2>'+esc(p.reference)+'</h2>'+btn('Close','close')+'</div><p>'+esc(customerName(p.customer))+' · Unallocated '+money(available/100)+'</p>'+
      (suggested.length?'<p class="callout">Rule-based suggestion · Receipt reference matches '+esc(suggested.map(o=>o.invoice).join(', '))+'. Review before allocating.</p>':'')+
      (available?'<div class="grid">'+(eligible.length?'<form class="card" data-desk="allocate" data-id="'+id+'"><h3>Allocate to invoice</h3><label class="field">Invoice<select name="invoice">'+eligible.map(o=>'<option value="'+o.invoice+'"'+(p.preferredInvoice===o.invoice?' selected':'')+'>'+o.invoice+' · '+money(balance(o,payments)/100)+'</option>').join('')+'</select></label>'+amount+'<button class="primary">Allocate receipt</button><p class="error" role="alert"></p></form>':'')+'<form class="card" data-desk="refund" data-id="'+id+'"><h3>Refund unallocated funds</h3>'+refundOrder+amount+field('Refund reference','reference')+field('Refund date','date',today(),'date','required max="'+today()+'"')+'<button>Record refund</button><p class="error" role="alert"></p></form></div>':'')+
      table(['Type','Reference','Amount'],[...p.allocations.map(a=>['Allocation',esc(a.invoice),money(a.amount/100)]),...p.refunds.map(r=>['Refund',esc(r.reference),money(r.amount/100)])]));
  }
  function submit(form,role) {
    const {desk,id}=form.dataset;
    const d=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
    if(desk==='stock-reserve'&&role==='Operations'){
      const [warehouse,sku]=id.split(':');
      const quantity=Number(d.quantity);
      reserveInventory(orders,currentOperator().id,warehouse,sku,d.customer,quantity,d.note);
      try {save('Stock reserved');} catch(error) {warehouseReservations.pop();throw error;}
      return;
    }
    const c=customers.find(e=>e.id===id);
    if((desk==='customer-new'||desk==='customer-edit')&&(role==='Sales'||role==='Finance')){
      if(role==='Finance'&&desk==='customer-new') return;
      const loc={street:d.street,postal:d.postal,city:d.city};
      validateAddress(loc);
      if(role==='Finance'){
        if(!c||!d.legal||!d.email||!Number.isInteger(Number(d.terms))||Number(d.terms)<0||Number(d.terms)>365) throw Error('Enter valid billing details and payment terms.');
        c.billing={...loc,legal:d.legal,email:d.email,vat:d.vat,terms:Number(d.terms)};
      } else {
        if(!d.name||!d.contact||!d.email) throw Error('Enter the company name, contact, and email.');
        if(customers.some(e=>e!==c&&e.name.toLowerCase()===d.name.toLowerCase())) throw Error('A customer with this name already exists.');
        const fields={...loc,name:d.name,email:d.email,contact:d.contact,active:d.active!=='no'};
        if(c?.salesId==='sales-1') Object.assign(c,fields);
        else if(desk==='customer-new') customers.push({...fields,id:'C'+crypto.randomUUID().slice(0,8),salesId:'sales-1'});
        else return;
      }
      save('Customer saved');
    } else if(role==='Finance'&&desk==='receipt-new'){
      const amount=Math.round(Number(d.amount)*100);
      if(!d.reference||!d.date||d.date>today()||!Number.isSafeInteger(amount)||amount<=0||!customers.some(c=>c.id===d.customer)) throw Error('Enter a valid receipt reference, date, customer, and amount.');
      if(payments.some(p=>p.reference.toLowerCase()===d.reference.toLowerCase())) throw Error('This receipt reference already exists.');
      payments.unshift({id:crypto.randomUUID(),orderId:d.orderId,preferredInvoice:d.invoice,customer:d.customer,reference:d.reference,date:d.date,amount,allocations:[],refunds:[]});
      save('Receipt recorded'); receiptDetail(payments[0].id);
    } else if(role==='Finance'&&(desk==='allocate'||desk==='refund')){
      const p=payments.find(e=>e.id===id);
      const o=get_invoice(orders,d.invoice);
      if(!p||(desk==='allocate'&&!o)) throw Error('Select a valid receipt and invoice.');
      if(desk==='refund'&&!orders.some(order=>order.id===d.orderId&&order.customer===p.customer)) throw Error('Select the originating customer order for the refund.');
      settle(p,o,Math.round(Number(d.amount)*100),d.reference||'',d.date||today(),payments,d.orderId);
      save(desk==='allocate'?'Receipt allocated':'Refund recorded'); receiptDetail(id);
    }
  }
  return {reserveStock,releaseStock,customerGrid,customerRows,customerDetail,newCustomer,inventory,dispatch,finance,receipt,receiptDetail,submit};
}
