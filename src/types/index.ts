export * from './JSONData';
export * from './MapLocation';
export * from './Meeting';
export * from './MetaType';
export * from './Translation';

export type TypeGroup =
  | 'access'
  | 'attendance'
  | 'communities'
  | 'features'
  | 'format'
  | 'languages'
  | 'other';

export type Index = {
  group?: TypeGroup; // only for types
  key: string;
  name: string;
  slugs: string[];
  children?: Index[];
};
