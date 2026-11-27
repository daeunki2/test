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
