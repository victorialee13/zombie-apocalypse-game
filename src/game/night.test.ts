import { describe, expect, it } from "vitest";
import {
  HUNGER_DAMAGE,
  REST_HEAL,
  THIRST_DAMAGE,
  UNTREATED_DAMAGE,
  breachDamage,
  hordeFor,
  needsRationing,
  nightsCovered,
  rationNeeds,
  resolveNight,
  rosterOrderPlan,
} from "./night";
import type { Supplies } from "./supplies";
import type { Survivor } from "./survivors";

const survivor = (id: string, overrides: Partial<Survivor> = {}): Survivor => ({
  id,
  name: `${id[0].toUpperCase()}${id.slice(1)} Test`,
  role: id,
  health: 80,
  status: "Healthy",
  ...overrides,
});

const plenty: Supplies = { food: 50, water: 50, medicine: 20, ammo: 76 };

const byId = (list: Survivor[], id: string) => list.find((s) => s.id === id)!;

describe("resolveNight: food and water", () => {
  it("uses one ration and one litre per living survivor when stores cover everyone", () => {
    const night = resolveNight(1, plenty, [survivor("ana"), survivor("ben")]);

    expect(night.supplies.food).toBe(48);
    expect(night.supplies.water).toBe(48);
  });

  it("hurts and marks Hungry the survivors the plan leaves without food", () => {
    const people = [survivor("ana"), survivor("ben")];
    const plan = { food: ["ana"], water: ["ana", "ben"], medicine: [] };

    const night = resolveNight(1, { ...plenty, food: 1 }, people, plan);

    expect(byId(night.survivors, "ben").health).toBe(80 - HUNGER_DAMAGE);
    expect(byId(night.survivors, "ben").status).toBe("Hungry");
    expect(byId(night.survivors, "ana").health).toBe(80 + REST_HEAL);
  });

  it("hurts the survivors the plan leaves without water", () => {
    const plan = { food: ["ana"], water: [], medicine: [] };

    const night = resolveNight(1, { ...plenty, water: 0 }, [survivor("ana")], plan);

    expect(byId(night.survivors, "ana").health).toBe(80 - THIRST_DAMAGE);
  });

  it("gets a Hungry survivor back to Healthy once they eat", () => {
    const night = resolveNight(1, plenty, [survivor("ana", { status: "Hungry" })]);

    expect(byId(night.survivors, "ana").status).toBe("Healthy");
  });

  it("only charges the stores for what was actually handed out", () => {
    const plan = { food: ["ana"], water: ["ana"], medicine: [] };

    const night = resolveNight(1, plenty, [survivor("ana"), survivor("ben")], plan);

    expect(night.supplies.food).toBe(49);
    expect(night.supplies.water).toBe(49);
  });
});

describe("resolveNight: rest", () => {
  it("heals a survivor who eats and drinks", () => {
    const night = resolveNight(1, plenty, [survivor("ana", { health: 50 })]);

    expect(byId(night.survivors, "ana").health).toBe(50 + REST_HEAL);
  });

  it("never heals past 100", () => {
    const night = resolveNight(1, plenty, [survivor("ana", { health: 98 })]);

    expect(byId(night.survivors, "ana").health).toBe(100);
  });

  it("doesn't heal a survivor who goes hungry", () => {
    const plan = { food: [], water: ["ana"], medicine: [] };

    const night = resolveNight(1, { ...plenty, food: 0 }, [survivor("ana", { health: 50 })], plan);

    expect(byId(night.survivors, "ana").health).toBe(50 - HUNGER_DAMAGE);
  });

  it("doesn't heal a patient left without a kit", () => {
    const plan = { food: ["ana"], water: ["ana"], medicine: [] };

    const night = resolveNight(1, plenty, [survivor("ana", { health: 50, status: "Sick" })], plan);

    expect(byId(night.survivors, "ana").health).toBe(50 - UNTREATED_DAMAGE);
  });

  it("heals a patient who is treated, fed and watered", () => {
    const night = resolveNight(1, plenty, [survivor("ana", { health: 50, status: "Injured" })]);

    expect(byId(night.survivors, "ana").health).toBe(50 + REST_HEAL);
  });
});

describe("resolveNight: medicine", () => {
  it("treats a sick survivor who gets a kit, making them Healthy", () => {
    const night = resolveNight(1, plenty, [survivor("ana", { status: "Sick" })]);

    expect(byId(night.survivors, "ana").status).toBe("Healthy");
    expect(night.supplies.medicine).toBe(19);
  });

  it("hurts an injured survivor left without a kit", () => {
    const plan = { food: ["ana"], water: ["ana"], medicine: [] };

    const night = resolveNight(1, plenty, [survivor("ana", { status: "Injured" })], plan);

    expect(byId(night.survivors, "ana").health).toBe(80 - UNTREATED_DAMAGE);
    expect(byId(night.survivors, "ana").status).toBe("Injured");
  });

  it("keeps a sick survivor sick when they also go hungry, instead of the hunger curing them", () => {
    const plan = { food: [], water: ["ana"], medicine: [] };

    const night = resolveNight(1, { ...plenty, food: 0, medicine: 0 }, [survivor("ana", { status: "Sick" })], plan);

    expect(byId(night.survivors, "ana").status).toBe("Sick");
  });

  it("keeps an injured survivor injured when they also go hungry", () => {
    const plan = { food: [], water: ["ana"], medicine: [] };

    const night = resolveNight(1, { ...plenty, food: 0, medicine: 0 }, [survivor("ana", { status: "Injured" })], plan);

    expect(byId(night.survivors, "ana").status).toBe("Injured");
  });
});

describe("resolveNight: the horde", () => {
  it("spends tonight's rounds and hurts nobody when there is enough ammo", () => {
    const night = resolveNight(3, plenty, [survivor("ana")]);

    expect(night.supplies.ammo).toBe(76 - hordeFor(3).ammo);
    expect(byId(night.survivors, "ana").health).toBe(80 + REST_HEAL);
  });

  it("hurts everyone by tonight's full breach damage when there is no ammo at all", () => {
    const night = resolveNight(4, { ...plenty, ammo: 0 }, [survivor("ana"), survivor("ben")]);

    expect(byId(night.survivors, "ana").health).toBe(80 + REST_HEAL - hordeFor(4).breachDamage);
    expect(byId(night.survivors, "ben").health).toBe(80 + REST_HEAL - hordeFor(4).breachDamage);
    expect(night.supplies.ammo).toBe(0);
  });

  it("fires every round it has when short, and only the gap gets through", () => {
    const horde = hordeFor(4);
    const short = horde.ammo - 2;

    const night = resolveNight(4, { ...plenty, ammo: short }, [survivor("ana", { health: 100 })]);

    expect(night.supplies.ammo).toBe(0);
    expect(byId(night.survivors, "ana").health).toBe(100 - Math.ceil((horde.breachDamage * 2) / horde.ammo));
  });

  it("does less damage the more rounds were fired", () => {
    expect(breachDamage(4, hordeFor(4).ammo - 1)).toBeLessThan(breachDamage(4, 1));
    expect(breachDamage(4, 1)).toBeLessThan(breachDamage(4, 0));
  });

  it("does no damage once tonight's rounds are covered", () => {
    expect(breachDamage(4, hordeFor(4).ammo)).toBe(0);
  });

  it("counts how many nights in a row the ammo will fully hold, as the horde grows", () => {
    const firstTwo = hordeFor(1).ammo + hordeFor(2).ammo;

    expect(nightsCovered(1, firstTwo)).toBe(2);
    expect(nightsCovered(1, firstTwo - 1)).toBe(1);
    expect(nightsCovered(1, 0)).toBe(0);
  });

  it("never counts past the last night", () => {
    expect(nightsCovered(7, 999)).toBe(1);
  });

  it("grows stronger every night", () => {
    for (let night = 2; night <= 7; night++) {
      expect(hordeFor(night).ammo).toBeGreaterThan(hordeFor(night - 1).ammo);
      expect(hordeFor(night).breachDamage).toBeGreaterThan(hordeFor(night - 1).breachDamage);
    }
  });
});

describe("resolveNight: deaths", () => {
  it("reports a survivor who dies during the night", () => {
    const night = resolveNight(1, { ...plenty, ammo: 0 }, [survivor("ana", { health: 5 })]);

    expect(byId(night.survivors, "ana").health).toBe(0);
    expect(night.report.some((line) => line.text.includes("Ana Test didn’t make it"))).toBe(true);
  });

  it("leaves the dead out: they don't eat, drink or take damage", () => {
    const dead = survivor("ana", { health: 0 });

    const night = resolveNight(1, { ...plenty, ammo: 0 }, [dead, survivor("ben")]);

    expect(night.supplies.food).toBe(49);
    expect(byId(night.survivors, "ana").health).toBe(0);
    expect(night.report.some((line) => line.text.includes("Ana"))).toBe(false);
  });
});

describe("rationing", () => {
  const people = [survivor("ana", { status: "Sick" }), survivor("ben"), survivor("cal")];

  it("doesn't ask the player when the stores cover everyone", () => {
    expect(needsRationing(plenty, people)).toBe(false);
  });

  it("asks the player when there is some food but not enough for everyone", () => {
    expect(needsRationing({ ...plenty, food: 2 }, people)).toBe(true);
  });

  it("doesn't ask when a supply is completely gone, since there is nothing to hand out", () => {
    expect(needsRationing({ ...plenty, food: 0 }, people)).toBe(false);
  });

  it("only counts the sick and injured as needing medicine", () => {
    expect(rationNeeds(plenty, people).medicine.candidates.map((s) => s.id)).toEqual(["ana"]);
  });

  it("by default hands supplies down the roster until they run out", () => {
    expect(rosterOrderPlan({ ...plenty, food: 2 }, people).food).toEqual(["ana", "ben"]);
  });
});
