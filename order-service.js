import {createOrder} from './model.js';
import {invoiceRecord,log,today,balance,stock,warehouses,operators,assignedReservations,reservationRemaining} from './workflow.js';

export const get_order = (orders,id) => orders.find(order=>order.id===id);
export const get_order_shipments = order => order.deliveries.map(delivery=>delivery.shipment);
export const get_invoice = (orders,id) => invoiceRows(orders).find(row=>row.invoice===id);
export const invoiceRows = orders => orders.flatMap(order=>order.invoices.map(doc=>({
  id:order.id, customer:order.customer, order, invoice:doc.id, invoiceData:doc
})));
const shipmentStages=['Not shipped','In transit','Out for delivery','Delivered'];
const deliveryUnits=(delivery,index)=>delivery.lines[index]||0;
export const remaining = (order,index) => order.items[index].qty-order.deliveries.reduce((sum,d)=>sum+deliveryUnits(d,index),0);
export const create_notification = (order,type,roles,message,email=true,ref='') => {
  const id=order.id+'-'+(order.alerts.length+1);
  order.alerts.unshift({id,orderId:order.id,type,roles,message,email,ref,read:[],at:new Date().toISOString()});
  log(order,message,type==='pod'?'Carrier simulation':'Order');
  if(email) log(order,'Simulated email queued · '+roles.join(', ')+' · '+message,'Email simulation');
};
export function upgrade(order) {
  if(order.deliveries) return;
  order.alerts=[];
  order.deliveries=order.delivery?[{
    id:order.delivery,orderId:order.id,lines:order.items.map(item=>item.qty),
    shipment:{id:'SHP-'+order.id.slice(3),orderId:order.id,deliveryId:order.delivery,status:order.shipment,tracking:order.tracking,pod:order.pod,pickup:order.pickup,delay:order.delay,legacy:true}
  }]:[];
  for(const delivery of order.deliveries) {
    if(delivery.shipment.pod) Object.assign(delivery.shipment.pod,{orderId:order.id,shipmentId:delivery.shipment.id});
  }
  order.invoices=order.invoice?[{...order.invoiceData,id:order.invoice,orderId:order.id,deliveryId:order.delivery}]:[];
  if(order.status==='Pending approval') order.alerts.push({id:order.id+'-1',orderId:order.id,type:'submitted',roles:['Operations'],message:'Order awaiting review',email:false,read:[],at:order.created});
}
export function shipmentSummary(order) {
  const shipments=get_order_shipments(order);
  if(!shipments.some(s=>s.status!=='Not shipped')) return 'Not shipped';
  if(shipments.every(s=>s.status==='Delivered')&&order.items.every((_,index)=>remaining(order,index)===0)) return 'Delivered';
  if(shipments.some(s=>s.status==='Delivered')&&shipments.every(s=>['Delivered','Not shipped'].includes(s.status))) return 'Partially delivered';
  return shipments.some(s=>s.status==='Out for delivery')?'Out for delivery':'In transit';
}
export function syncOrder(order) {
  order.delivery=order.deliveries[0]?.id;
  order.shipment=shipmentSummary(order);
  order.pickup=get_order_shipments(order).find(s=>s.status==='Not shipped'&&s.pickup)?.pickup||null;
  order.delay=get_order_shipments(order).find(s=>s.delay)?.delay||null;
  order.pod=order.shipment==='Delivered'&&get_order_shipments(order).every(s=>s.pod);
}
export function pickAvailability(orders,order,index,warehouse='FR',operatorId) {
  const {sku}=order.items[index];
  const counts=stock(orders,sku,warehouse);
  const assigned=assignedReservations(orders,operatorId,order.customer,sku,warehouse).reduce((n,r)=>n+reservationRemaining(orders,r),0);
  return {...counts,assigned,limit:order.reserved?0:assigned};
}
export function makeDelivery(orders,order,lines,approve,warehouse='FR',operatorId,selectedAllocations) {
  if(!operators.some(o=>o.id===operatorId&&o.warehouse===warehouse)) throw Error('Use your assigned warehouse.');
  if(order.reserved) throw Error('Release the legacy full-order reservation before using assigned stock.');
  if(!warehouses.some(w=>w.id===warehouse)) throw Error('Select a valid warehouse.');
  if(order.hold||(!order.review&&order.flags.length)||!['Pending approval','Approved'].includes(order.status)) throw Error('Resolve any Sales requests or open anomaly reviews before creating a DO.');
  if(order.status!=='Approved'&&!approve) throw Error('Confirm that you have reviewed the order.');
  if(lines.length!==order.items.length||!lines.some(q=>q>0)||lines.some((q,i)=>!Number.isSafeInteger(q)||q<0||q>remaining(order,i))) throw Error('Pick at least one item within the remaining order quantities.');
  const picks=new Map();
  order.items.forEach(({sku},i)=>picks.set(sku,(picks.get(sku)||0)+lines[i]));
  const allocations=[];
  if(selectedAllocations!==undefined) {
    if(!Array.isArray(selectedAllocations)) throw Error('Select valid reserved stock rows.');
    const used=new Map();
    const totals=new Map();
    for(const pick of selectedAllocations) {
      const r=assignedReservations(orders,operatorId,order.customer,pick.sku,warehouse).find(r=>r.id===pick.reservationId);
      if(!r||!Number.isSafeInteger(pick.quantity)||pick.quantity<=0) throw Error('Select valid reserved stock rows.');
      used.set(r.id,(used.get(r.id)||0)+pick.quantity);
      if(used.get(r.id)>reservationRemaining(orders,r)) throw Error('Selected quantity exceeds the remaining reserved stock.');
      totals.set(r.sku,(totals.get(r.sku)||0)+pick.quantity);
      allocations.push({reservationId:r.id,sku:r.sku,quantity:pick.quantity,label:r.note||''});
    }
    if([...totals].some(([sku,qty])=>qty!==(picks.get(sku)||0))||[...picks].some(([sku,qty])=>qty!==(totals.get(sku)||0))) throw Error('Selected stock must match the delivery quantities.');
  } else {
  for(const [sku,qty] of picks) {
    let needed=qty;
    for(const r of assignedReservations(orders,operatorId,order.customer,sku,warehouse)) {
      const quantity=Math.min(needed,reservationRemaining(orders,r));
      if(quantity) allocations.push({reservationId:r.id,sku,quantity});
      needed-=quantity;
      if(!needed) break;
    }
    if(needed) throw Error('Insufficient stock assigned to you for this customer. Reserve stock in Inventory first.');
  }
  }
  if(order.status!=='Approved') approve();
  const suffix=order.id.slice(3)+'-'+(order.deliveries.length+1);
  const id='DO-'+suffix;
  order.deliveries.push({id,orderId:order.id,lines,warehouse,operatorId,allocations,reserved:true,shipment:{warehouse,id:'SHP-'+suffix,orderId:order.id,deliveryId:id,status:'Not shipped'}});
  create_notification(order,'do',['Sales'],id+' created · picked stock reserved',true,id);
}
export function deliveryReserved(order,delivery) { return order.reserved||delivery.reserved; }
export function issueInvoice(order,delivery,customer) {
  if(order.status!=='Approved'||delivery.shipment.status!=='Delivered') throw Error('Invoices can be issued after delivery is complete.');
  const existing=order.invoices.find(inv=>inv.deliveryId===delivery.id);
  if(existing) return existing;
  const items=order.items.map((item,i)=>({...item,qty:delivery.lines[i]})).filter(item=>item.qty);
  const doc={...invoiceRecord({...order,items},customer),id:'INV-'+order.id.slice(3)+'-'+(order.invoices.length+1),orderId:order.id,deliveryId:delivery.id,shipmentId:delivery.shipment.id,automatic:false,items};
  order.invoices.push(doc);
  create_notification(order,'invoice',['Finance','Sales'],doc.id+' issued by Operations',true,doc.id);
  return doc;
}
export function shipmentAction(orders,order,delivery,action,data) {
  if(isClosed(order)) throw Error('This action is unavailable for the current order state.');
  const shipment=delivery.shipment;
  if(action==='pickup'){
    if(!deliveryReserved(order,delivery)||shipment.status!=='Not shipped'||data.date<today()||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!data.slot||!data.carrier) throw Error('Reserve stock and select a valid pickup date, slot, and carrier.');
    if(orders.some(o=>get_order_shipments(o).some(s=>s!==shipment&&(s.warehouse||'FR')===(shipment.warehouse||'FR')&&s.status==='Not shipped'&&s.pickup?.date===data.date&&s.pickup?.slot===data.slot))) throw Error('This warehouse pickup slot is already booked.');
    shipment.pickup=data; log(order,shipment.id+' pickup scheduled · '+data.date+' '+data.slot+' · '+data.carrier);
  } else if(action==='dispatch'){
    if(shipment.status!=='Not shipped'||!deliveryReserved(order,delivery)||!shipment.pickup) throw Error('Reserve stock and schedule a pickup before dispatch.');
    shipment.tracking='Carrier-DEMO-'+shipment.id.slice(4);
    shipment.status='In transit';
    create_notification(order,'dispatch',['Sales'],shipment.id+' dispatched',true,shipment.id);
  } else if(action==='check'){
    const previous=shipment.status;
    const updated=check_delivery_status(shipment);
    shipment.status=updated;
    log(order,shipment.id+' · '+updated,'Carrier simulation');
    if(updated==='Delivered'){
      shipment.delay=null;
      if(previous!==updated) create_notification(order,'delivered',['Sales','Operations'],shipment.id+' delivered',true,shipment.id);
      retrieve_pod(order,shipment);
    }
  } else if(action==='delay'){
    if(!['In transit','Out for delivery'].includes(shipment.status)) throw Error('Only active shipments can be delayed.');
    if(data!==undefined&&!data.trim()) throw Error('Enter a reason for the delay.');
    shipment.delay=data?.trim()||null;
    create_notification(order,'delay',['Sales','Operations'],shipment.id+(shipment.delay?' delayed · '+shipment.delay:' delay cleared'),true,shipment.id);
  }
  syncOrder(order);
}
export function check_delivery_status(shipment) {
  const index=shipmentStages.indexOf(shipment.status);
  if(index<1||!shipment.tracking) throw Error('Dispatch the shipment and associate a tracking number first.');
  return shipmentStages[Math.min(index+1,shipmentStages.length-1)];
}
export function retrieve_pod(order,shipment) {
  if(shipment.status!=='Delivered') throw Error('Proof of delivery is available only after delivery.');
  if(shipment.pod) return shipment.pod;
  if(shipment.pickup?.carrier==='Carrier B Demo') {
    if(!shipment.podAttempted) create_notification(order,'pod-unavailable',['Operations'],shipment.id+' POD unavailable from the simulated carrier',false,shipment.id);
    shipment.podAttempted=true;
    return null;
  }
  shipment.pod={reference:'POD-'+shipment.id.slice(4),shipmentId:shipment.id,orderId:order.id,signedBy:'Demo Receiving Desk',at:new Date().toISOString()};
  create_notification(order,'pod',['Operations'],shipment.pod.reference+' collected by simulated Carrier',true,shipment.id);
  return shipment.pod;
}
export function updateOverdue(orders,payments) {
  for(const row of invoiceRows(orders)){
    if(row.invoiceData.due>=today()||!balance(row,payments)||row.order.alerts.some(n=>n.type==='overdue'&&n.ref===row.invoice)) continue;
    create_notification(row.order,'overdue',['Finance'],row.invoice+' is overdue',true,row.invoice);
  }
}
export function orderPayment(order,payments) {
  const docs=invoiceRows([order]);
  const billed=docs.reduce((sum,row)=>sum+row.invoiceData.amount,0);
  const outstanding=docs.reduce((sum,row)=>sum+balance(row,payments),0);
  const complete=order.items.every((item,i)=>order.deliveries.filter(d=>order.invoices.some(inv=>inv.deliveryId===d.id)).reduce((sum,d)=>sum+d.lines[i],0)===item.qty);
  return {billed,outstanding,status:!docs.length?'Invoice pending':!outstanding?(complete?'Paid':'Issued invoices paid · billing incomplete'):outstanding===billed?'Unpaid':'Partially paid'};
}

export const isClosed = order => ['Rejected','Cancelled'].includes(order.status);
export const canEditOrder = order => ['Pending approval','Rejected','Approved'].includes(order.status)&&!order.deliveries.length&&!order.invoices.length&&!order.erp;
export const canCancelOrder = order => ['Pending approval','Approved','Rejected'].includes(order.status)&&!order.invoices.length&&!order.erp&&order.deliveries.every(d=>d.shipment.status==='Not shipped');
export function editOrder(order,role,customer,address,items,requestedDate) {
  if(role!=='Sales'||order.salesId!=='sales-1'||!canEditOrder(order)) throw Error('This order cannot be edited or deleted after fulfilment has started.');
  const draft=createOrder(order.id,customer,address,items);
  Object.assign(order,{customer: draft.customer,address:draft.address,items:draft.items,flags:draft.flags,requestedDate,status:'Pending approval',review:null,hold:null,reserved:false,decisionReason:null});
  create_notification(order,'resubmitted',['Operations'],'Sales updated and resubmitted the order');
}
export function deleteOrder(orders,order,role) {
  if(role!=='Sales'||order.salesId!=='sales-1'||!canEditOrder(order)) throw Error('This order cannot be edited or deleted after fulfilment has started.');
  const index=orders.indexOf(order);
  if(index<0) throw Error('Order not found.');
  orders.splice(index,1);
}
export function decideOrder(order,role,action,reason) {
  if(role!=='Operations'||!['reject','cancel'].includes(action)) throw Error('This action is unavailable for the current order state.');
  if(action==='reject'&&(order.status!=='Pending approval'||!canEditOrder(order))) throw Error('Only pending orders without fulfilment can be rejected.');
  if(action==='cancel'&&!canCancelOrder(order)) throw Error('Orders with shipments, invoices, or ERP records cannot be cancelled.');
  if(!reason?.trim()) throw Error('Enter a reason.');
  order.status=action==='reject'?'Rejected':'Cancelled';
  order.decisionReason=reason.trim(); order.hold=null; order.reserved=false;
  order.deliveries.forEach(d=>{d.reserved=false;d.shipment.pickup=null;});
  syncOrder(order);
  create_notification(order,action,['Sales'],(action==='reject'?'Order rejected':'Order cancelled')+' · '+reason.trim());
}
