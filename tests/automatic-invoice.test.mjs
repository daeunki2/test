import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrder,operate,customers} from '../model.js';
import {upgrade,makeDelivery as createDelivery,shipmentAction,issueInvoice,reconcileDeliveredInvoices,orderPayment} from '../order-service.js';
import {today} from '../workflow.js';
import {reserveInventory,warehouseReservations} from '../workflow.js';
const makeDelivery=(orders,o,lines,approve)=>createDelivery(orders,o,lines,approve,'FR','ops-kim');
function setup(){
 const o=createOrder('SO-3000','C1',{street:'18 Rue des Amandiers',postal:'75020',city:'Paris'},[{sku:'HOME-FAN',qty:10,price:9.5}]);
 upgrade(o);operate(o,'approve');warehouseReservations.length=0;reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',10);return o;
}
function dispatch(o,d,carrier='Carrier Demo'){
 shipmentAction([o],o,d,'pickup',{date:today(),slot:'08:00–10:00',carrier});
 shipmentAction([o],o,d,'dispatch');
}
test('dispatch and out-for-delivery do not bill; completion automatically bills exactly once',()=>{
 const o=setup();makeDelivery([o],o,[10]);const d=o.deliveries[0];
 assert.throws(()=>issueInvoice(o,d,customers[0]));
 dispatch(o,d);assert.equal(o.invoices.length,0);
 shipmentAction([o],o,d,'check');assert.equal(o.invoices.length,0);
 shipmentAction([o],o,d,'check');assert.equal(o.invoices.length,1);
 const inv=o.invoices[0];
 assert.equal(inv.orderId,o.id);assert.equal(inv.deliveryId,d.id);assert.equal(inv.shipmentId,d.shipment.id);
 assert.equal(inv.amount,9500);assert.equal(inv.automatic,true);assert.equal(inv.issued,today());
 assert.ok(o.alerts.some(a=>a.type==='invoice'&&a.roles.includes('Finance')&&a.roles.includes('Sales')));
 shipmentAction([o],o,d,'check');assert.equal(o.invoices.length,1);
 assert.equal(reconcileDeliveredInvoices([o]),false);
});
test('split shipments bill only their quantities, including when POD is unavailable',()=>{
 const o=setup();makeDelivery([o],o,[4]);makeDelivery([o],o,[6]);
 const [first,second]=o.deliveries;
 dispatch(o,first,'Carrier B Demo');shipmentAction([o],o,first,'check');shipmentAction([o],o,first,'check');
 assert.ok(!first.shipment.pod);assert.equal(first.shipment.podAttempted,true);
 assert.equal(o.invoices.length,1);assert.equal(o.invoices[0].amount,3800);assert.equal(o.invoices[0].items[0].qty,4);
 dispatch(o,second);shipmentAction([o],o,second,'check');shipmentAction([o],o,second,'check');
 assert.equal(o.invoices.length,2);assert.equal(o.invoices[1].amount,5700);
 assert.notEqual(o.invoices[0].id,o.invoices[1].id);assert.equal(orderPayment(o,[]).outstanding,9500);
});
test('reload fills missing delivered invoices and preserves existing billing snapshots',()=>{
 const o=setup();makeDelivery([o],o,[4]);makeDelivery([o],o,[6]);
 o.deliveries[0].shipment.status='Delivered';
 const restored=JSON.parse(JSON.stringify(o));assert.equal(reconcileDeliveredInvoices([restored]),true);
 assert.equal(restored.invoices.length,1);const snapshot=JSON.stringify(restored.invoices);
 assert.equal(reconcileDeliveredInvoices([restored]),false);assert.equal(JSON.stringify(restored.invoices),snapshot);
 assert.equal(restored.invoices[0].items[0].qty,4);
});
