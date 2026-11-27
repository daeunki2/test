import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrder,operate} from '../model.js';
import {upgrade,makeDelivery,pickAvailability,decideOrder,shipmentAction} from '../order-service.js';
import {warehouseReservations,reserveInventory,reservationRemaining,reservationUsed,releaseInventory,stock,today} from '../workflow.js';
function setup(customer='C1',items=[{sku:'HOME-FAN',qty:10,price:9.5}]){
 const o=createOrder('SO-9000',customer,{street:'18 Rue des Amandiers',postal:'75020',city:'Paris'},items);
 upgrade(o);operate(o,'approve');return o;
}
test('only the operator’s warehouse and matching customer allocation can be picked',()=>{
 warehouseReservations.length=0;const o=setup();
 reserveInventory([o],'ops-kim','FR','HOME-FAN','C2',20);
 reserveInventory([o],'ops-park','DE','HOME-FAN','C1',20);
 assert.equal(pickAvailability([o],o,0,'FR','ops-kim').limit,0);
 assert.throws(()=>makeDelivery([o],o,[10],undefined,'FR','ops-kim'));
 assert.throws(()=>makeDelivery([o],o,[10],undefined,'DE','ops-kim'));
 assert.throws(()=>makeDelivery([o],o,[10]));
 const r=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',15);
 const before=stock([o],'HOME-FAN','FR');
 makeDelivery([o],o,[10],undefined,'FR','ops-kim');
 assert.equal(reservationRemaining([o],r),5);assert.equal(reservationUsed([o],r.id),10);
 assert.deepEqual(stock([o],'HOME-FAN','FR'),before);
 assert.equal(o.deliveries[0].operatorId,'ops-kim');
 assert.equal(o.deliveries[0].allocations[0].reservationId,r.id);
 assert.throws(()=>releaseInventory([o],r.id,'ops-park'));
 releaseInventory([o],r.id,'ops-kim');assert.equal(r.quantity,10);
 assert.equal(stock([o],'HOME-FAN','FR').available,before.available+5);
 decideOrder(o,'Operations','cancel','No longer needed');
 assert.equal(reservationRemaining([o],r),10);
});
test('duplicate SKU lines cannot overspend reservations and failure does not consume stock',()=>{
 warehouseReservations.length=0;
 const o=setup('C1',[{sku:'HOME-FAN',qty:7,price:9.5},{sku:'HOME-FAN',qty:7,price:9.5}]);
 const r=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',10);
 assert.throws(()=>makeDelivery([o],o,[7,7],undefined,'FR','ops-kim'));
 assert.equal(o.deliveries.length,0);assert.equal(reservationRemaining([o],r),10);
 makeDelivery([o],o,[7,3],undefined,'FR','ops-kim');
 assert.equal(reservationRemaining([o],r),0);
});
test('dispatch reduces physical stock without releasing consumed reservations for reuse',()=>{
 warehouseReservations.length=0;const o=setup();
 const r=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',15);
 makeDelivery([o],o,[10],undefined,'FR','ops-kim');
 const before=stock([o],'HOME-FAN');const d=o.deliveries[0];
 shipmentAction([o],o,d,'pickup',{date:today(),slot:'08:00–10:00',carrier:'Carrier Demo'});
 shipmentAction([o],o,d,'dispatch');
 const after=stock([o],'HOME-FAN');
 assert.equal(after.onHand,before.onHand-10);assert.equal(after.reserved,before.reserved-10);assert.equal(after.available,before.available);
 assert.equal(reservationRemaining([o],r),5);
});
test('tagged reservations stay separate and explicit DO picks consume only selected rows',()=>{
 warehouseReservations.length=0;const o=setup();
 const first=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',20,'첫 번째 재고');
 const second=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',20,'두 번째 재고');
 assert.notEqual(first.id,second.id);assert.equal(first.sku,second.sku);
 makeDelivery([o],o,[10],undefined,'FR','ops-kim',[{reservationId:second.id,sku:'HOME-FAN',quantity:10}]);
 assert.equal(reservationRemaining([o],first),20);assert.equal(reservationRemaining([o],second),10);
 assert.equal(o.deliveries[0].allocations[0].label,'두 번째 재고');
 const restored=JSON.parse(JSON.stringify(o));
 assert.equal(restored.deliveries[0].allocations[0].reservationId,second.id);
 decideOrder(o,'Operations','cancel','Cancel shipment');
 assert.equal(reservationRemaining([o],second),20);
});
test('explicit picks reject excess, mismatched, foreign and missing reservations without mutation',()=>{
 warehouseReservations.length=0;const o=setup();
 const r=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',6,'예약 재고');
 const foreign=reserveInventory([o],'ops-kim','FR','HOME-FAN','C2',20,'다른 고객');
 const pick=(reservationId,quantity)=>({reservationId,sku:'HOME-FAN',quantity});
 for(const allocations of [[pick(r.id,5),pick(r.id,5)],[pick(r.id,5)],[pick(foreign.id,10)],[pick('missing',10)],[]]){
  assert.throws(()=>makeDelivery([o],o,[10],undefined,'FR','ops-kim',allocations));
  assert.equal(o.deliveries.length,0);assert.equal(reservationRemaining([o],r),6);
 }
});
test('a DO can split one product across several tagged reservations',()=>{
 warehouseReservations.length=0;const o=setup();
 const a=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',4,'A 재고');
 const b=reserveInventory([o],'ops-kim','FR','HOME-FAN','C1',20,'B 재고');
 makeDelivery([o],o,[10],undefined,'FR','ops-kim',[
  {reservationId:a.id,sku:'HOME-FAN',quantity:4},{reservationId:b.id,sku:'HOME-FAN',quantity:6}
 ]);
 assert.equal(reservationRemaining([o],a),0);assert.equal(reservationRemaining([o],b),14);
 assert.equal(o.deliveries[0].allocations.length,2);
});
