import {customers,products,total,validateAddress,detect} from './model.js';
export const cents = value => Math.round(value * 100);
export const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date());
export const initialStock = {'HOME-LAMP':12000,'SERVICE-ANNUAL':500,'HOME-FAN':700,'HOME-KETTLE':420,'HOME-VACUUM':64,'INSTALL-KIT':1200};
export const warehouses = [
  {id:'FR',name:'France · Paris'},
  {id:'DE',name:'Germany · Frankfurt'}
];
const germanStock = {'HOME-LAMP':6000,'SERVICE-ANNUAL':0,'HOME-FAN':420,'HOME-KETTLE':360,'HOME-VACUUM':48,'INSTALL-KIT':900};
export const operators=[{id:'ops-kim',name:'Operations',warehouse:'FR'},{id:'ops-park',name:'Operations',warehouse:'DE'}];
export const warehouseReservations = [];
export function reservationUsed(orders,id) {
  return orders.filter(o=>o.status!=='Cancelled').flatMap(o=>o.deliveries||[]).flatMap(d=>d.allocations||[]).filter(a=>a.reservationId===id).reduce((n,a)=>n+a.quantity,0);
}
export const reservationRemaining=(orders,r)=>Math.max(0,r.quantity-reservationUsed(orders,r.id));
export function assignedReservations(orders,operatorId,customer,sku,warehouse) {
  const operator=operators.find(o=>o.id===operatorId);
  if(!operator||operator.warehouse!==warehouse) return [];
  return warehouseReservations.filter(r=>r.operatorId===operatorId&&r.customer===customer&&r.sku===sku&&r.warehouse===warehouse&&reservationRemaining(orders,r)>0);
}
export function reserveInventory(orders,operatorId,warehouse,sku,customer,quantity,note='') {
  const operator=operators.find(o=>o.id===operatorId);
  if(!operator||operator.warehouse!==warehouse) throw Error('Use your assigned warehouse.');
  if(!customers.some(c=>c.id===customer&&c.active!==false)) throw Error('Select an active customer for this reservation.');
  if(!products.some(p=>p.sku===sku)||!Number.isSafeInteger(quantity)||quantity<1||quantity>stock(orders,sku,warehouse).available) throw Error('Enter a quantity within this warehouse’s available stock.');
  const reservation={id:crypto.randomUUID(),warehouse,sku,customer,operatorId,operator:operator.name,quantity,note};
  warehouseReservations.push(reservation);
  return reservation;
}
export function releaseInventory(orders,id,operatorId) {
  const r=warehouseReservations.find(row=>row.id===id);
  if(!r||r.operatorId!==operatorId||!operators.some(o=>o.id===operatorId&&o.warehouse===r.warehouse)) throw Error('Only the assigned operator can release this reservation.');
  const used=reservationUsed(orders,id);
  if(used===r.quantity) throw Error('No unused reservation remains to release.');
  if(used) r.quantity=used;
  else warehouseReservations.splice(warehouseReservations.indexOf(r),1);
}

export function stock(orders,sku,warehouse='FR') {
  let shipped = 0;
  let reserved = 0;
  for (const order of orders) {
    const deliveries = (order.deliveries || []).filter(d=>(d.warehouse||'FR')===warehouse);
    const fullReservation = warehouse==='FR'&&order.reserved;
    const shippedForOrder = deliveries.filter(d=>(d.reserved||fullReservation)&&d.shipment.status!=='Not shipped').reduce((n,d)=>n+deliveryUnits(order,d,sku),0);
    shipped += shippedForOrder;
    reserved += fullReservation ? units(order,sku)-shippedForOrder-(order.deliveries||[]).filter(d=>d.warehouse==='DE').reduce((n,d)=>n+deliveryUnits(order,d,sku),0) : deliveries.filter(d=>d.reserved&&d.shipment.status==='Not shipped').reduce((n,d)=>n+deliveryUnits(order,d,sku),0);
  }
  reserved += warehouseReservations.filter(r=>r.warehouse===warehouse&&r.sku===sku).reduce((sum,r)=>sum+reservationRemaining(orders,r),0);
  const onHand=(warehouse==='DE'?germanStock:initialStock)[sku]-shipped;
  return {onHand,reserved,available:onHand-reserved};
}
const deliveryUnits = (o,d,sku) => o.items.reduce((n,item,i)=>n+(item.sku===sku?d.lines[i]:0),0);
const units = (o,sku) => o.items.filter(i=>i.sku===sku).reduce((n,i)=>n+i.qty,0);
export const shortages = (orders,o) => o.reserved ? [] : products.flatMap(p=>{
  const committed=(o.deliveries||[]).reduce((n,d)=>n+deliveryUnits(o,d,p.sku),0);
  const deficit=units(o,p.sku)-committed-warehouses.reduce((n,w)=>n+stock(orders,p.sku,w.id).available,0);
  return deficit>0?[p.sku+' short by '+deficit]:[];
});
export function log(o,text,channel='Order') {
  o.events.unshift({text,channel,at:new Date().toISOString()});
}
export function fulfil(orders,o,action,data) {
  if(['Rejected','Cancelled'].includes(o.status)) throw Error('This action is unavailable for the current order state.');
  if(action==='request'){
    if(o.hold||o.deliveries?.length||o.erp||!data.trim()) throw Error('Enter a message before creating any delivery orders or sending to ERP.');
    o.status='Pending approval'; o.reserved=false;
    o.hold=data.trim(); log(o,'Operations requested clarification · '+o.hold);
  } else if(action==='reply'){
    if(!o.hold||!data.note.trim()) throw Error('Enter a response for Operations.');
    const items=o.items.map((item,index)=>({...item,qty:Number(data.quantities[index])}));
    if(items.some(i=>!Number.isSafeInteger(i.qty)||i.qty<1||i.qty>1000000)) throw Error('Enter a positive whole quantity for each line.');
    validateAddress(data.address);
    o.items=items; o.address=data.address; o.flags=detect(items); o.review=null; o.hold=null;
    log(o,'Sales resubmitted order · '+data.note.trim());
  } else if(action==='delay'){
    if(!['In transit','Out for delivery'].includes(o.shipment)) throw Error('Only active shipments can be delayed.');
    if(data!==undefined&&!data.trim()) throw Error('Enter a reason for the delay.');
    o.delay=data?.trim()||null;
    log(o,o.delay?'Delivery delayed · '+o.delay:'Delivery delay cleared');
    log(o,o.delay?'Delivery delay notification queued':'Delivery delay cleared notification queued','Email simulation');
  } else if(action==='reserve'){
    throw Error('Reserve inventory for your customer in Inventory before creating a DO.');
  } else if(action==='release'){
    if(!o.reserved||o.shipment!=='Not shipped') throw Error('Only unshipped reservations can be released.');
    o.reserved=false; o.pickup=null; o.deliveries?.forEach(d=>{d.shipment.pickup=null;}); log(o,'Inventory released and pickup cleared');
  } else if(action==='pickup'){
    if(!o.reserved||o.shipment!=='Not shipped'||!o.delivery||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||data.date<today()||!data.slot||!data.carrier) throw Error('Select a pickup date from today onward, a time slot, and a carrier. A delivery order and reserved stock are required.');
    if(orders.some(other=>other!==o&&other.shipment==='Not shipped'&&other.pickup?.date===data.date&&other.pickup?.slot===data.slot)) throw Error('This warehouse pickup slot is already booked.');
    o.pickup=data; log(o,'Pickup scheduled · '+data.date+' '+data.slot+' · '+data.carrier);
  }
}
export function billingDefaults(customer) {
  return {legal:customer.name,email:'billing@'+customer.id.toLowerCase()+'.example',street:customer.street,postal:customer.postal,city:customer.city,vat:'',terms:30};
}
export function invoiceRecord(o,customer,issued=today()) {
  const billing={...(customer.billing||billingDefaults(customer))};
  const due=new Date(issued+'T00:00:00Z');
  due.setUTCDate(due.getUTCDate()+Number(billing.terms));
  return {billing,issued,due:due.toISOString().slice(0,10),amount:cents(total(o))};
}
export const unapplied = payment => payment.amount-payment.allocations.reduce((n,a)=>n+a.amount,0)-payment.refunds.reduce((n,a)=>n+a.amount,0);
export function balance(o,payments) {
  if(!o.invoice) return 0;
  const applied=payments.flatMap(p=>p.allocations).filter(a=>a.invoice===o.invoice).reduce((n,a)=>n+a.amount,0);
  return Math.max(0,o.invoiceData.amount-applied);
}
export function paymentStatus(o,payments) {
  if(!o.invoice) return 'Invoice pending';
  const due=balance(o,payments);
  if(!due) return 'Paid';
  return due===o.invoiceData.amount?'Unpaid':'Partially paid';
}
export function settle(payment,o,amount,reference,date,payments,orderId) {
  if(!Number.isSafeInteger(amount)||amount<=0||amount>unapplied(payment)) throw Error('Enter a positive amount within the unallocated receipt balance.');
  if(o){
    if(!o.invoice||o.customer!==payment.customer||amount>balance(o,payments)) throw Error('Select an invoice for this customer and an amount within its outstanding balance.');
    payment.allocations.push({invoice:o.invoice,orderId:o.id,amount,date});
    o.payment=paymentStatus(o,payments); log(o.order||o,'Finance allocated receipt '+payment.reference+' to '+o.invoice);
  } else {
    if(!reference.trim()||!date||date>today()) throw Error('Enter a refund reference and a valid date.');
    payment.refunds.push({amount,reference:reference.trim(),date,orderId});
  }
}
