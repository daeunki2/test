import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrder,operate} from '../model.js';
import {upgrade,editOrder,deleteOrder,decideOrder,makeDelivery as createDelivery,shipmentAction,issueInvoice,canCancelOrder} from '../order-service.js';
import {stock,fulfil} from '../workflow.js';
import {reserveInventory,warehouseReservations} from '../workflow.js';
const makeDelivery=(orders,o,lines,approve)=>createDelivery(orders,o,lines,approve,'FR','ops-kim');
const address={street:'18 Rue des Amandiers',postal:'75020',city:'Paris'};
const items=[{sku:'HOME-FAN',qty:10,price:9.5}];
function order(){const o=createOrder('SO-2000','C1',{...address},structuredClone(items));upgrade(o);warehouseReservations.length=0;reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',10);return o;}
test('rejection requires a reason and Sales can edit and resubmit with fresh review',()=>{
 const o=order();assert.throws(()=>decideOrder(o,'Operations','reject',' '));
 decideOrder(o,'Operations','reject','Correct quantity');
 assert.equal(o.status,'Rejected');assert.equal(o.alerts[0].roles[0],'Sales');
 assert.throws(()=>operate(o,'approve'));
 assert.throws(()=>fulfil([o],o,'request','Please confirm'));
 editOrder(o,'Sales','C1',address,[{...items[0],qty:700}],'');
 assert.equal(o.status,'Pending approval');assert.equal(o.items[0].qty,700);
 assert.equal(o.review,null);assert.equal(o.decisionReason,null);assert.ok(o.flags.length);
 assert.ok(o.events.some(e=>e.text.includes('Correct quantity')));
 assert.equal(o.alerts[0].roles[0],'Operations');
});
test('invalid edits leave order intact and ownership is enforced',()=>{
 const o=order();const before=JSON.stringify(o);
 assert.throws(()=>editOrder(o,'Sales','C1',address,[{...items[0],qty:0}],''));
 assert.equal(JSON.stringify(o),before);
 assert.throws(()=>editOrder(o,'Operations','C1',address,items,''));
 o.salesId='sales-2';assert.throws(()=>deleteOrder([o],o,'Sales'));
});
test('cancellation releases picked inventory and blocks further fulfilment',()=>{
 const o=order();const orders=[o];const before=stock(orders,'HOME-FAN').available;
 makeDelivery(orders,o,[10],()=>operate(o,'approve'));
 const d=o.deliveries[0];d.shipment.pickup={date:'2099-01-01',slot:'08:00',carrier:'Carrier Demo'};
 assert.equal(stock(orders,'HOME-FAN').available,before);
 assert.throws(()=>deleteOrder(orders,o,'Sales'));
 assert.throws(()=>editOrder(o,'Sales','C1',address,items,''));
 decideOrder(o,'Operations','cancel','Customer request');
 assert.equal(stock(orders,'HOME-FAN').available,before);
 assert.equal(d.shipment.pickup,null);assert.equal(o.status,'Cancelled');
 assert.throws(()=>shipmentAction(orders,o,d,'dispatch'));
 assert.throws(()=>makeDelivery(orders,o,[1],()=>operate(o,'approve')));
 assert.throws(()=>issueInvoice(o,d,{}));assert.throws(()=>operate(o,'approve'));
});
test('invoices, dispatch and ERP prevent cancellation',()=>{
 for(const stage of ['invoice','dispatch','erp']){
  const o=order();operate(o,'approve');
  if(stage==='erp') operate(o,'erp');
  else {makeDelivery([o],o,[10]);if(stage==='invoice') {o.deliveries[0].shipment.status='Delivered';issueInvoice(o,o.deliveries[0],{id:'C1',name:'Demo',...address});}else o.deliveries[0].shipment.status='In transit';}
  assert.equal(canCancelOrder(o),false);assert.throws(()=>decideOrder(o,'Operations','cancel','Stop'));
 }
});
test('Sales deletion removes pending and rejected orders only after role validation',()=>{
 const o=order();const orders=[o];assert.throws(()=>deleteOrder(orders,o,'Customer'));
 decideOrder(o,'Operations','reject','Revise');deleteOrder(orders,o,'Sales');assert.equal(orders.length,0);
});
