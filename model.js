export const customers = [
  {id:'C1',name:'고객사 1',street:'18 Rue des Amandiers',postal:'75020',city:'Paris'},
  {id:'C2',name:'고객사 2',street:'42 Rue des Ormes',postal:'69003',city:'Lyon'},
  {id:'C3',name:'고객사 3',street:'7 Rue des Jardins',postal:'33000',city:'Bordeaux'}
];
export const allocationDemoCustomers=[
  {id:'C4',name:'고객사 4',street:'18 Rue des Amandiers',postal:'75020',city:'Paris'},
  {id:'C5',name:'고객사 5',street:'42 Rue des Ormes',postal:'69003',city:'Lyon'}
];
export const products = [
  {sku:'HOME-LAMP',name:'Desk lamp',price:8},
  {sku:'SERVICE-ANNUAL',name:'Annual installation and maintenance service',price:600,type:'maintenance'},
  {sku:'HOME-FAN',name:'Mini fan',price:9.5},
  {sku:'HOME-KETTLE',name:'Electric kettle',price:16},
  {sku:'HOME-VACUUM',name:'Vacuum cleaner',price:145},
  {sku:'INSTALL-KIT',name:'Installation accessory kit',price:3.2}
];
const salesId = 'sales-1';
const storageKey = 'taekwang-home-demo-v2';
const time = () => new Date().toISOString();
export const total = order => order.items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.qty, 0) / 100;
export function validateAddress(address) {
  if (!/^\d+[A-Za-z]?\s+\S.{2,}$/.test(address.street.trim())) throw Error('Enter a street address with a building number and street name.');
  if (!/^[0-9]{5}$/.test(address.postal)) throw Error('Enter a five-digit French postal code.');
  if (address.city.trim().length < 2) throw Error('Enter a delivery city.');
  const expected = new Map([['paris','75'],['lyon','69'],['bordeaux','33']]).get(address.city.trim().toLowerCase());
  if (expected && !address.postal.startsWith(expected)) throw Error('The postal code does not match the selected delivery city.');
}
export function detect(items) {
  return items.flatMap(item => {
    const product = products.find(entry => entry.sku === item.sku);
    const flags = [];
    if (item.qty > 500) flags.push(product.sku + ': ' + item.qty + ' units exceeds the 500-unit review threshold.');
    if (Math.abs(item.price - product.price) > product.price * .3 + 1e-9) flags.push(product.sku + ': €' + item.price.toFixed(2) + ' differs by more than 30% from the €' + product.price.toFixed(2) + ' reference price.');
    return flags;
  });
}
function event(order, text, channel = 'Order') {
  order.events.unshift({text, channel, at:time()});
}
function email(order, text) { event(order, text, 'Email simulation'); }
export function createOrder(id, customer, address, items) {
  if (!customers.some(entry => entry.id === customer)) throw Error('Select a demo customer.');
  validateAddress(address);
  if (!items.length || items.some(item => !products.some(product => product.sku === item.sku) || !Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > 1000000 || !Number.isFinite(item.price) || item.price <= 0 || item.price > 1000000 || Math.abs(Math.round(item.price * 100) - item.price * 100) > 1e-6)) throw Error('Each line needs a product, a positive whole quantity, and a positive price with up to two decimals.');
  const order = {id,customer,address,items,salesId,status:'Pending approval',shipment:'Not shipped',payment:'Unpaid',flags:detect(items),review:null,created:time(),events:[]};
  event(order,'Order submitted by Sales');
  email(order,'Order receipt queued for ' + customers.find(entry => entry.id === customer).name);
  return order;
}
const carrier = {
  update(order) {
    const stages = ['Not shipped','In transit','Out for delivery','Delivered'];
    order.shipment = stages[stages.indexOf(order.shipment) + 1];
    order.tracking ||= 'Carrier-DEMO-' + order.id.slice(3);
    event(order,order.shipment + ' · ' + order.tracking,'Carrier simulation');
    email(order,'Shipment update queued · ' + order.shipment);
  },
  collect(order) {
    order.pod = {reference:'POD-' + order.id.slice(3),signedBy:'Demo Receiving Desk',at:time()};
    event(order,'Proof of delivery collected · ' + order.pod.reference,'Carrier simulation');
  }
};
const erp = {send(order) {
  order.erp = {reference:'ERP-DEMO-' + order.id.slice(3),payload:{orderId:order.id,customerId:order.customer,currency:'EUR',shipTo:{...order.address},items:order.items.map(item => ({...item})),total:total(order)}};
  event(order,'Approved order accepted · ' + order.erp.reference,'ERP simulation');
}};
export function operate(order, action, note = '') {
  if (['Rejected','Cancelled'].includes(order.status)) throw Error('This action is unavailable for the current order state.');
  const approved = order.status === 'Approved';
  if (action === 'review' && !approved && order.flags.length && !order.review) {
    if (!note.trim()) throw Error('Enter a reason for clearing the anomaly.');
    order.review = note.trim(); event(order,'Anomaly cleared · ' + order.review);
  } else if (action === 'approve' && !approved && (!order.flags.length || order.review)) {
    order.status = 'Approved'; event(order,'Order approved by Operations'); email(order,'Approval notification queued');
  } else if (action === 'do' && approved && !order.delivery) {
    order.delivery = 'DO-' + order.id.slice(3); event(order,'Delivery order issued · ' + order.delivery);
  } else if (action === 'invoice' && order.delivery && order.shipment === 'Delivered' && !order.invoice) {
    order.invoice = 'INV-' + order.id.slice(3); event(order,'Invoice issued · ' + order.invoice); email(order,'Invoice notification queued');
  } else if (action === 'ship' && order.delivery && order.shipment !== 'Delivered') carrier.update(order);
  else if (action === 'pod' && order.shipment === 'Delivered' && !order.pod) carrier.collect(order);
  else if (action === 'pay' && order.invoice && order.payment !== 'Paid') {
    order.payment = 'Paid'; event(order,'Payment recorded'); email(order,'Payment confirmation queued');
  } else if (action === 'erp' && approved && !order.erp) erp.send(order);
  else throw Error('This action is unavailable for the current order state.');
}
export function visibleOrders(orders, role, customer) {
  if (role === 'Customer') return orders.filter(order => order.customer === customer);
  if (role === 'Sales') return orders.filter(order => order.salesId === salesId);
  return role === 'Operations' ? orders : [];
}
function seed() {
  const make = (id, index, sku, qty, price) => {
    const {id:customer,street,postal,city} = customers[index];
    return createOrder(id,customer,{street,postal,city},[{sku,qty,price}]);
  };
  const orders = [make('SO-1048',0,'HOME-FAN',640,6),make('SO-1047',1,'HOME-KETTLE',120,16),make('SO-1046',2,'HOME-VACUUM',12,145),make('SO-1045',0,'INSTALL-KIT',250,3.2),make('SO-1044',1,'HOME-FAN',95,9.5)];
  orders[2].salesId = 'sales-2';
  for (const action of ['approve','do','ship','erp']) operate(orders[2],action);
  for (const action of ['approve','do','ship','ship','ship','invoice']) operate(orders[3],action);
  for (const action of ['approve','do','ship','ship','ship','invoice','pod','pay','erp']) operate(orders[4],action);
  return orders;
}
export const workspaceRepository = {
  load: () => JSON.parse(localStorage.getItem(storageKey+'-workspace') || 'null'),
  save: data => localStorage.setItem(storageKey+'-workspace',JSON.stringify(data))
};
export const repository = {
  load: () => JSON.parse(localStorage.getItem(storageKey) || 'null') || seed(),
  save: orders => localStorage.setItem(storageKey,JSON.stringify(orders))
};
