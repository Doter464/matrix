import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS } from '../src/state/actions.js';
import { createStore } from '../src/state/store.js';
import { createStorage, initState, STORAGE_KEY } from '../src/state/storage.js';
import {
  todayAlerts, surplusOffers, answerCommand, kpis, ingredientPlan, markdownSuggestions,
  menuAccuracy, dishForecast, jointPurchaseOffer, profitExplanation, recipeCosts, stockRows,
  expiringSplit, surplusFor,
} from '../src/state/selectors.js';
import { createDemoState, DEMO_VERSION } from '../src/data/demo.js';
import { onHand } from '../src/core/inventory.js';

const TODAY = '2026-12-14';
const fresh = () => createDemoState({ today: TODAY });
const milkOffer = { ingredientId: 'milk', qty: 11000, expiresOn: '2026-12-16', pricePerUnit: 6000, date: TODAY };

test('actions never change the state they are given', () => {
  const state = fresh();
  const before = structuredClone(state);
  ACTIONS.sell(state, { lines: [{ dishId: 'cappuccino', qty: 3 }], date: TODAY });
  ACTIONS.receive(state, { ingredientId: 'milk', qty: 1000, expiresOn: '2026-12-20', unitCost: 7500 });
  ACTIONS.writeOff(state, { batchId: 'b-croissant', qty: 2 });
  ACTIONS.count(state, { counts: { milk: 20000, ham: 900 }, date: TODAY });
  const offered = ACTIONS.offerSurplus(state, milkOffer);
  ACTIONS.acceptDeal(offered, { dealId: offered.deals[0].id, venueId: 'n1', qty: 11000 });
  ACTIONS.joinPurchase(state, { ingredientId: 'coffee', qty: 7000, date: TODAY });
  assert.deepEqual(state, before);
});

test('selling 10 cappuccino takes 1.8 L of milk and records the sale', () => {
  const state = fresh();
  const next = ACTIONS.sell(state, { lines: [{ dishId: 'cappuccino', qty: 10 }], date: TODAY });
  assert.equal(onHand(state.batches, 'milk') - onHand(next.batches, 'milk'), 1800);
  assert.deepEqual(next.sales.at(-1), { date: TODAY, dishId: 'cappuccino', qty: 10 });
});

test('sell records shortfall and never makes stock negative', () => {
  const next = ACTIONS.sell(fresh(), { lines: [{ dishId: 'sandwich', qty: 10 }], date: TODAY });
  assert.equal(onHand(next.batches, 'ham'), 0);
  assert.ok(next.batches.every((b) => b.qty > 0));
  assert.deepEqual(next.shortfalls, [{ date: TODAY, ingredientId: 'ham', qty: 100, valueTyiyn: 7000 }]);
});

test('receive adds a batch with a fresh id', () => {
  const state = fresh();
  const next = ACTIONS.receive(state, { ingredientId: 'milk', qty: 1000, expiresOn: '2026-12-20', unitCost: 7500 });
  const added = next.batches.at(-1);
  assert.deepEqual({ ...added, id: undefined }, { id: undefined, ingredientId: 'milk', qty: 1000, expiresOn: '2026-12-20', unitCost: 7500 });
  assert.ok(!state.batches.some((b) => b.id === added?.id));
});

test('writeOff removes stock from one batch', () => {
  const next = ACTIONS.writeOff(fresh(), { batchId: 'b-croissant', qty: 2 });
  assert.equal(next.batches.find((b) => b.id === 'b-croissant')?.qty, 22);
});

test('count stores shortages and sets stock to what was counted', () => {
  const next = ACTIONS.count(fresh(), { counts: { milk: 25000, ham: 500 }, date: TODAY });
  assert.equal(onHand(next.batches, 'milk'), 25000);
  assert.equal(onHand(next.batches, 'ham'), 500);
  assert.deepEqual(next.counts[0].shortages.map((s) => [s.ingredientId, s.variance, s.valueTyiyn]), [['milk', 2000, 15000]]);
});

test('offering the same surplus twice updates the offer', () => {
  const once = ACTIONS.offerSurplus(fresh(), milkOffer);
  const twice = ACTIONS.offerSurplus(once, { ...milkOffer, qty: 10500 });
  assert.equal(twice.deals.length, 1);
  assert.equal(twice.deals[0].qty, 10500);
  assert.equal(twice.deals[0].status, 'offered');
});

test('accepting the milk deal saves its cost and takes milk from the earliest batch', () => {
  const offered = ACTIONS.offerSurplus(fresh(), milkOffer);
  const next = ACTIONS.acceptDeal(offered, { dealId: offered.deals[0].id, venueId: 'n1', qty: 11000 });
  assert.equal(next.savedTyiyn, 82500);
  assert.equal(next.batches.find((b) => b.id === 'b-milk-event')?.qty, 9000);
  assert.equal(next.batches.find((b) => b.id === 'b-milk')?.qty, 7000);
  assert.deepEqual([next.deals[0].status, next.deals[0].venueId], ['accepted', 'n1']);
  assert.equal(next.neighbors.find((n) => n.id === 'n1')?.needs.milk.qty, 1000);
});

test('a deal can be accepted only once', () => {
  const offered = ACTIONS.offerSurplus(fresh(), milkOffer);
  const accepted = ACTIONS.acceptDeal(offered, { dealId: offered.deals[0].id, venueId: 'n1', qty: 11000 });
  assert.throws(() => ACTIONS.acceptDeal(accepted, { dealId: offered.deals[0].id, venueId: 'n3', qty: 4000 }), /No open deal/);
});

test('joinPurchase records one order per ingredient and day', () => {
  const once = ACTIONS.joinPurchase(fresh(), { ingredientId: 'coffee', qty: 7000, date: TODAY });
  const again = ACTIONS.joinPurchase(once, { ingredientId: 'coffee', qty: 8000, date: TODAY });
  assert.deepEqual(again.jointOrders, [{ ingredientId: 'coffee', qty: 8000, date: TODAY }]);
});

test('store dispatch runs the action, then onChange and subscribers', () => {
  const seen = [];
  const store = createStore(fresh(), { onChange: () => seen.push('change') });
  const unsubscribe = store.subscribe(() => seen.push('subscriber'));
  store.dispatch('writeOff', { batchId: 'b-croissant', qty: 1 });
  unsubscribe();
  store.dispatch('writeOff', { batchId: 'b-croissant', qty: 1 });
  assert.deepEqual(seen, ['change', 'subscriber', 'change']);
  assert.equal(store.getState().batches.find((b) => b.id === 'b-croissant')?.qty, 22);
});

test('store rejects an unknown action', () => {
  const store = createStore(fresh());
  assert.throws(() => store.dispatch('fly', {}), /Unknown action: fly/);
  assert.throws(() => store.dispatch('toString', {}), /Unknown action: toString/);
});

test('store reset replaces the whole state', () => {
  const store = createStore(ACTIONS.writeOff(fresh(), { batchId: 'b-croissant', qty: 5 }));
  store.reset(fresh());
  assert.equal(store.getState().batches.find((b) => b.id === 'b-croissant')?.qty, 24);
});

function memoryStorage() {
  const data = new Map();
  return { getItem: (key) => (data.has(key) ? data.get(key) : null), setItem: (key, value) => data.set(key, String(value)) };
}

test('load returns null on corrupt JSON / version mismatch', () => {
  const ls = memoryStorage();
  const storage = createStorage(ls);
  ls.setItem(STORAGE_KEY, '{not json');
  assert.equal(storage.load(STORAGE_KEY, DEMO_VERSION), null);
  ls.setItem(STORAGE_KEY, JSON.stringify({ version: DEMO_VERSION + 1 }));
  assert.equal(storage.load(STORAGE_KEY, DEMO_VERSION), null);
});

test('storage works without localStorage at all', () => {
  const storage = createStorage(null);
  assert.equal(storage.load(STORAGE_KEY, DEMO_VERSION), null);
  storage.save(STORAGE_KEY, fresh());
});

test('save swallows a throwing setItem', () => {
  const storage = createStorage({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } });
  storage.save(STORAGE_KEY, fresh());
});

test('initState keeps a demo that was saved today', () => {
  const storage = createStorage(memoryStorage());
  storage.save(STORAGE_KEY, { ...fresh(), savedTyiyn: 500 });
  assert.equal(initState(storage, TODAY, createDemoState).savedTyiyn, 500);
});

test('initState regenerates when createdOn differs from today', () => {
  const ls = memoryStorage();
  const storage = createStorage(ls);
  storage.save(STORAGE_KEY, { ...createDemoState({ today: '2026-12-13' }), savedTyiyn: 999 });
  const state = initState(storage, TODAY, createDemoState);
  assert.equal(state.createdOn, TODAY);
  assert.equal(state.savedTyiyn, 0);
  assert.equal(JSON.parse(ls.getItem(STORAGE_KEY)).createdOn, TODAY);
});

test('todayAlerts warns that the 20 L of milk expires in two days', () => {
  const milk = todayAlerts(fresh(), TODAY).find((a) => a.kind === 'expiring' && a.ingredientId === 'milk');
  assert.deepEqual(milk, { kind: 'expiring', ingredientId: 'milk', qty: 20000, daysLeft: 2 });
});

test('todayAlerts flags ham as running low', () => {
  const ham = todayAlerts(fresh(), TODAY).find((a) => a.ingredientId === 'ham');
  assert.equal(ham?.kind, 'low');
});

test('todayAlerts shows shortages from the latest count', () => {
  const counted = ACTIONS.count(fresh(), { counts: { milk: 25000 }, date: TODAY });
  const shortage = todayAlerts(counted, TODAY).find((a) => a.kind === 'shortage');
  assert.deepEqual(shortage, { kind: 'shortage', ingredientId: 'milk', qty: 2000, valueTyiyn: 15000 });
});

test('surplusOffers offers the milk surplus at 80% of cost with neighbour 1 on top', () => {
  const offers = surplusOffers(fresh(), TODAY);
  assert.deepEqual(offers.map((o) => o.ingredientId), ['milk']);
  assert.ok(offers[0].qty >= 8000 && offers[0].qty <= 16000);
  assert.equal(offers[0].expiresOn, '2026-12-16');
  assert.equal(offers[0].pricePerUnit, 6000);
  assert.equal(offers[0].partners[0].venueId, 'n1');
});

test('surplusOffers does not offer a leftover worth less than 100 som', () => {
  const state = fresh();
  const [offer] = surplusOffers(state, TODAY);
  const offered = ACTIONS.offerSurplus(state, { ...offer, date: TODAY });
  const accepted = ACTIONS.acceptDeal(offered, { dealId: offered.deals[0].id, venueId: 'n1', qty: offer.partners[0].takeQty });
  assert.ok(offer.qty - offer.partners[0].takeQty < 1334, 'this check needs a leftover under 100 som');
  assert.deepEqual(surplusOffers(accepted, TODAY), []);
});

test('a partner that has covered its need drops out of the ranking', () => {
  const state = fresh();
  const [offer] = surplusOffers(state, TODAY);
  const offered = ACTIONS.offerSurplus(state, { ...offer, date: TODAY });
  const accepted = ACTIONS.acceptDeal(offered, { dealId: offered.deals[0].id, venueId: 'n3', qty: 4000 });
  const [rest] = surplusOffers(accepted, TODAY);
  assert.equal(rest.qty, offer.qty - 4000);
  assert.ok(!rest.partners.some((p) => p.venueId === 'n3'));
});

test('answerCommand answers a stock question with the milk on hand', () => {
  assert.deepEqual(
    answerCommand(fresh(), { intent: 'stock', ingredientId: 'milk' }, TODAY),
    { key: 'voice.stock', params: { ingredientId: 'milk', qty: 27000, unit: 'ml' } });
});

test('answerCommand turns a spoken delivery into a receive action', () => {
  const answer = answerCommand(fresh(), { intent: 'add', ingredientId: 'milk', qty: 10000, unit: 'ml' }, TODAY);
  assert.equal(answer.key, 'voice.added');
  assert.deepEqual(answer.action, { type: 'receive', payload: { ingredientId: 'milk', qty: 10000, expiresOn: '2026-12-21', unitCost: 7500 } });
});

test('answerCommand asks for what is missing and rejects the wrong unit', () => {
  const state = fresh();
  assert.equal(answerCommand(state, { intent: 'add' }, TODAY).key, 'voice.whichIngredient');
  assert.equal(answerCommand(state, { intent: 'add', ingredientId: 'milk' }, TODAY).key, 'voice.addHowMuch');
  assert.equal(answerCommand(state, { intent: 'add', ingredientId: 'milk', qty: 2000, unit: 'g' }, TODAY).key, 'voice.unitMismatch');
  assert.equal(answerCommand(state, { intent: 'unknown' }, TODAY).key, 'voice.unknown');
});

test('answerCommand lists what expires soon', () => {
  const answer = answerCommand(fresh(), { intent: 'expiring' }, TODAY);
  assert.equal(answer.key, 'voice.expiring');
  assert.deepEqual(answer.params?.items.map((i) => i.ingredientId), ['croissant', 'milk', 'cheesecake']);
});

test('kpis: nothing saved yet and a food cost share typical for cafés', () => {
  const result = kpis(fresh(), TODAY);
  assert.equal(result.savedTyiyn, 0);
  assert.equal(result.revenueTodayTyiyn, 0);
  assert.ok(result.revenueYesterdayTyiyn > 0);
  assert.ok(result.foodCostPct > 0.25 && result.foodCostPct < 0.4, `food cost ${result.foodCostPct}`);
});

test('ingredientPlan suggests ordering ham and none of the milk', () => {
  const state = fresh();
  assert.ok(ingredientPlan(state, 'ham', TODAY).suggestedQty > 0);
  const milk = ingredientPlan(state, 'milk', TODAY);
  assert.equal(milk.suggestedQty, 0);
  assert.deepEqual(milk.suppliers.map((s) => s.supplierId).sort(), ['distributor', 'farm', 'wholesale']);
});

test('jointPurchaseOffer pools coffee with neighbours to reach the 25 kg price', () => {
  const offer = jointPurchaseOffer(fresh(), 'coffee', TODAY);
  assert.ok(offer.totalQty >= 25000, `total ${offer.totalQty}`);
  assert.equal(offer.tierPrice, 150000);
  assert.ok(offer.mine.savingsTyiyn > 0);
  assert.equal(offer.joined, false);
});

test('markdownSuggestions proposes a discount on croissants that will not sell in time', () => {
  const croissant = markdownSuggestions(fresh(), TODAY).find((m) => m.dishId === 'croissant');
  assert.ok(croissant && croissant.discountPct > 0, JSON.stringify(croissant));
  assert.equal(croissant.price, 12000);
  assert.ok(croissant.newPrice < croissant.price);
});

test('profitExplanation finds the planted causes', () => {
  const keys = profitExplanation(fresh()).causes.filter((c) => c.amountTyiyn < 0).map((c) => c.key);
  for (const key of ['supplierPrices', 'writeOffs', 'shortages']) assert.ok(keys.includes(key), key);
});

test('menuAccuracy and dishForecast report error against the baseline', () => {
  const state = fresh();
  const menu = menuAccuracy(state, TODAY);
  assert.ok(menu.wape < menu.baselineWape);
  const latte = dishForecast(state, 'latte', TODAY);
  assert.equal(latte.history.length, 14);
  assert.equal(latte.forecast.length, 14);
  assert.ok(latte.wape >= 0 && latte.baselineWape >= 0);
});

test('recipeCosts prices a cappuccino from its techcard', () => {
  const cappuccino = recipeCosts(fresh()).find((r) => r.dishId === 'cappuccino');
  // 180 ml milk at 75 som/L = 13.50 som; 18 g coffee at 1800 som/kg = 32.40 som
  assert.deepEqual(cappuccino.lines.map((l) => l.costTyiyn), [1350, 3240]);
  assert.equal(cappuccino.costTyiyn, 4590);
  assert.equal(cappuccino.priceTyiyn, 18000);
  assert.ok(Math.abs(cappuccino.margin - (18000 - 4590) / 18000) < 1e-9);
});

test('stockRows marks milk at risk and coffee as fresh, batches oldest first', () => {
  const rows = stockRows(fresh(), TODAY);
  const byId = Object.fromEntries(rows.map((r) => [r.ingredientId, r]));
  assert.equal(rows.length, 12);
  assert.equal(byId.milk.onHand, 27000);
  assert.equal(byId.milk.state, 'risk');
  assert.ok(byId.milk.surplusQty > 0);
  assert.deepEqual(byId.milk.batches.map((b) => b.id), ['b-milk-event', 'b-milk']);
  assert.equal(byId.coffee.state, 'fresh');
  assert.equal(byId.coffee.daysLeft, 120);
});

test('expiringSplit splits the 20 L of event milk into what the forecast uses and the surplus', () => {
  const state = fresh();
  const split = expiringSplit(state, 'milk', TODAY);
  assert.equal(split.unit, 'ml');
  assert.equal(split.expiresOn, '2026-12-16');
  assert.equal(split.atRisk, 20000);
  assert.equal(split.surplus, surplusFor(state, 'milk', TODAY).qty);
  assert.equal(split.used + split.surplus, split.atRisk);
});

test('expiringSplit has nothing at risk when nothing will be left over', () => {
  const split = expiringSplit(fresh(), 'coffee', TODAY);
  assert.deepEqual([split.atRisk, split.used, split.surplus], [0, 0, 0]);
});

test('stockRows shows an ingredient with no batches as out of stock', () => {
  const state = fresh();
  const noTea = { ...state, batches: state.batches.filter((b) => b.ingredientId !== 'tea') };
  const tea = stockRows(noTea, TODAY).find((r) => r.ingredientId === 'tea');
  assert.equal(tea.state, 'out');
  assert.equal(tea.onHand, 0);
  assert.equal(tea.daysLeft, null);
});
