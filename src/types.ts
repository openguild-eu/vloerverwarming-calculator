export type Source = 'cv' | 'hybride' | 'wp';
export type System = 'vloer' | 'beide';
export type Insulation = 'goed' | 'gemiddeld' | 'matig';
export type Floor = 'tegel' | 'pvc' | 'hout' | 'tapijt';
export type Mixing = 'direct' | 'gemengd';
export type Thermostat = 'aanuit' | 'modulerend';
export type NoteLevel = 'bad' | 'warn' | 'info' | 'ok';
export type Brand = 'intergas' | 'nefit' | 'remeha' | 'vaillant' | 'atag' | 'overig';

/** Ketelgegevens: nominaal cv-vermogen in kW (bij 80/60 °C, tenzij in de naam anders staat). */
export interface Boiler {
  id: string;
  name: string;
  brand: Brand;
  minKw: number;
  maxKw: number;
  /** Merk stelt het vermogen in procenten in (Intergas). */
  percentScale?: boolean;
  /** Gegevens zijn afgeleid of niet volledig bevestigd. */
  estimated?: boolean;
  /** Gebruiker vult het vermogen zelf in. */
  manual?: boolean;
}

export interface BoilerGroup {
  label: string;
  boilers: Boiler[];
}

export interface Inputs {
  source: Source;
  boilerId: string;
  manualMinKw: number;
  manualMaxKw: number;
  system: System;
  /** Vloerverwarming in m². */
  area: number;
  groups: number;
  insulation: Insulation;
  floor: Floor;
  /** Warmteverlies uit een berekening (kW); 0 betekent: schatten. */
  lossKw: number;
  mixing: Mixing;
  buffer: boolean;
  outdoorSensor: boolean;
  thermostat: Thermostat;
}

export interface Tile {
  label: string;
  value: string;
  sub: string;
}

export type Row =
  | { kind: 'group'; title: string }
  | { kind: 'setting'; name: string; value: string; why: string; param?: string };

export interface Note {
  level: NoteLevel;
  text: string;
}

export interface Result {
  tiles: Tile[];
  rows: Row[];
  notes: Note[];
  steps: string[];
  minKw: number;
  maxKw: number;
  /** Ketel kan niet ver genoeg terugmoduleren voor deze vloer. */
  cycling: boolean;
}
