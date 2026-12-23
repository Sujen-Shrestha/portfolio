import type { Bike } from "../sim/types";

export const BIKES = {
  scooter: { id: "scooter", name: "Phurti 110", topSpeed: 34, accel: 10, grip: 1.12, toughness: 0.9 },
  commuter: { id: "commuter", name: "Bijuli 150", topSpeed: 38, accel: 9, grip: 1, toughness: 1 },
  classic: { id: "classic", name: "Himal 350", topSpeed: 41, accel: 7.5, grip: 0.9, toughness: 1.35 },
  dirt: { id: "dirt", name: "Yak 250", topSpeed: 39, accel: 9.5, grip: 1.05, toughness: 1.1 },
} satisfies Record<string, Bike>;
