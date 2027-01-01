export * from './JSONData';
export * from './MapLocation';
export * from './Meeting';
export * from './MetaType';
export * from './Translation';

export type Index = {
  group?: string; // only for types
  key: string;
  name: string;
  slugs: string[];
  children?: Index[];
};
