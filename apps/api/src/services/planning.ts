import { Instrument, Plan, PlanPrices, Quote } from '@folio/shared';
import type { UpdatePlan } from '@folio/shared';
import type { Types, ClientSession } from 'mongoose';
import type { Identity } from './auth.ts';
import type { DomainService } from './domain.ts';
import { decimal } from './financial/decimal.ts';
import { HttpError } from '../utils/http-error.ts';
import type { z } from 'zod';

const missing = () => new HttpError(404, 'RESOURCE_NOT_FOUND', 'This resource is unavailable.');
const conflict = () =>
  new HttpError(409, 'PLANNING_CHANGED', 'Your saved items changed. Review them and try again.');
const invalid = (message: string) => new HttpError(422, 'PLANNING_LIMIT', message);
const enabled = (a: Plan['alerts'][number]) => a.mode === 'recurring' || !a.firedAt;
const active = (p: Plan) => p.alerts.some(enabled);

export async function loadPlan(
  service: DomainService,
  userId: Types.ObjectId,
  session?: ClientSession,
) {
  const row = await service.models.Planning.findOne({ userId })
    .session(session ?? null)
    .lean();
  return Plan.parse(
    row?.data ?? { version: 0, watchlist: [], goals: [], alerts: [], notifications: [] },
  );
}

export async function changePlan(
  service: DomainService,
  identity: Identity,
  { version, change }: UpdatePlan,
) {
  const userId = identity.user._id;
  return service.auth.connection.transaction(async (session) => {
    await service.touchUser(identity, session);
    const plan = await loadPlan(service, userId, session);
    if (plan.version !== version) throw conflict();
    switch (change.action) {
      case 'watch': {
        const items = plan.watchlist.filter((id) => id !== change.instrumentId);
        if (change.save) {
          if (
            !(await service.models.Instrument.exists({ _id: change.instrumentId }).session(session))
          )
            throw missing();
          if (items.length >= 50) throw invalid('You can save up to 50 assets.');
          items.unshift(change.instrumentId);
        }
        plan.watchlist = items;
        break;
      }
      case 'goal': {
        const goal = change.goal;
        if (
          !(await service.models.Portfolio.exists({ _id: goal.portfolioId, userId }).session(
            session,
          ))
        )
          throw missing();
        const other = plan.goals.filter((g) => g.id !== goal.id);
        if (other.length >= 30) throw invalid('You can track up to 30 goals.');
        plan.goals = [goal, ...other];
        break;
      }
      case 'removeGoal':
        plan.goals = plan.goals.filter((g) => g.id !== change.id);
        break;
      case 'alert': {
        const alert = change.alert;
        if (
          !(await service.models.Instrument.exists({
            _id: alert.instrumentId,
            currency: alert.currency,
          }).session(session))
        )
          throw missing();
        if (plan.alerts.length >= 25)
          throw invalid('Remove an alert to stay within the 25 alert limit.');
        if (
          plan.alerts.some(
            (a) =>
              a.id === alert.id ||
              (enabled(a) &&
                a.instrumentId === alert.instrumentId &&
                a.direction === alert.direction &&
                decimal(a.target).eq(alert.target)),
          )
        )
          throw invalid('This price alert already exists.');
        plan.alerts.unshift({
          ...alert,
          createdAt: new Date().toISOString(),
          lastAt: null,
          matched: null,
          firedAt: null,
        });
        break;
      }
      case 'removeAlert':
        plan.alerts = plan.alerts.filter((a) => a.id !== change.id);
        break;
      case 'read':
        for (const n of plan.notifications)
          if (n.id === change.id && n.firedAt === change.firedAt) n.read = true;
        break;
      case 'readAll':
        for (const n of plan.notifications) n.read = true;
        break;
    }
    plan.version++;
    const data = Plan.parse(plan);
    await service.models.Planning.updateOne(
      { userId },
      {
        $set: {
          data,
          active: active(data),
          ...(change.action === 'alert' ? { nextCheck: new Date() } : {}),
        },
        ...(change.action === 'alert' ? {} : { $setOnInsert: { nextCheck: new Date() } }),
      },
      { session, upsert: true },
    );
    return data;
  });
}

export async function planPrices(service: DomainService, plan: Plan, checkOnly = false) {
  const ids = [
    ...new Set([
      ...(checkOnly ? [] : plan.watchlist),
      ...plan.alerts.filter((a) => !checkOnly || enabled(a)).map((a) => a.instrumentId),
    ]),
  ];
  const docs = await service.models.Instrument.find({ _id: { $in: ids } }).lean();
  const instruments = docs.map(({ _id, ...data }) => Instrument.parse({ id: _id, ...data }));
  const quotes: z.infer<typeof Quote>[] = [];
  for (let i = 0; i < instruments.length; i += 25) {
    const rows = await service.currentQuotes(instruments.slice(i, i + 25)).catch(() => []);
    for (const row of rows) {
      const q = Quote.safeParse(row);
      if (q.success && Date.parse(q.data.asOf) <= Date.now()) quotes.push(q.data);
    }
  }
  return PlanPrices.parse({
    checkedAt: new Date().toISOString(),
    items: instruments.map((instrument) => ({
      instrument,
      quote:
        quotes.find(
          (q) => q.instrumentId === instrument.id && q.currency === instrument.currency,
        ) ?? null,
    })),
  });
}

// First eligible observation sets a baseline. Never infer a crossing from missing or old data.
export function applyCrossings(plan: Plan, quotes: z.infer<typeof Quote>[], now: Date) {
  let changed = false;
  for (const a of plan.alerts) {
    if (!enabled(a)) continue;
    const q = quotes.find(
      (q) => q.instrumentId === a.instrumentId && q.currency === a.currency && q.status === 'fresh',
    );
    if (
      !q ||
      Date.parse(q.asOf) > now.getTime() ||
      Date.parse(q.asOf) < Date.parse(a.createdAt) ||
      (a.lastAt && Date.parse(q.asOf) <= Date.parse(a.lastAt))
    )
      continue;
    const match =
      a.direction === 'above' ? decimal(q.price).gt(a.target) : decimal(q.price).lt(a.target);
    if (
      a.matched === false &&
      match &&
      (!a.firedAt || Date.parse(q.asOf) - Date.parse(a.firedAt) >= 86400000)
    ) {
      const { id, instrumentId, currency, direction, mode, target } = a;
      a.firedAt = q.asOf;
      plan.notifications.unshift({
        id,
        instrumentId,
        currency,
        direction,
        mode,
        target,
        firedAt: q.asOf,
        fixture: q.fixture,
        read: false,
      });
      plan.notifications = plan.notifications.slice(0, 100);
    }
    a.matched = match;
    a.lastAt = q.asOf;
    changed = true;
  }
  return changed;
}

export async function checkAlerts(service: DomainService, userId: Types.ObjectId) {
  const initial = await loadPlan(service, userId);
  if (!active(initial)) return initial;
  const prices = await planPrices(service, initial, true);
  return service.auth.connection.transaction(async (session) => {
    const plan = await loadPlan(service, userId, session);
    if (
      applyCrossings(
        plan,
        prices.items.flatMap((i) => (i.quote ? [i.quote] : [])),
        new Date(),
      )
    ) {
      // Concurrent checks serialize on the same row. Never upsert after privacy erasure.
      await service.models.Planning.updateOne(
        { userId },
        { $set: { data: Plan.parse(plan), active: active(plan) } },
        { session },
      );
    }
    return plan;
  });
}

// Only the local API process has the permitted provider configuration. Lease due accounts
// atomically, limit work per pass, and let the claim expire on process failure.
export async function runDueAlerts(service: DomainService) {
  for (let n = 0; n < 5; n++) {
    const row = await service.models.Planning.findOneAndUpdate(
      { active: true, nextCheck: { $lte: new Date() } },
      { $set: { nextCheck: new Date(Date.now() + 60000) } },
      { sort: { nextCheck: 1 } },
    ).lean();
    if (!row) break;
    await checkAlerts(service, row.userId);
  }
}
