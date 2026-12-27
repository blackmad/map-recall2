/** Which houses take which design: one row per street side, so that a row shares one ground height (`area`). */
import type {Twin} from './house.ts';

export interface Row {area: string; design: string; twins: Twin[]}
const row = (area: string, design: string, ...twins: Twin[]): Row => ({area, design, twins});

export const rows: Row[] = [
  row('twins-blasiusstraat-4', 'iron-middle',
    {no: '4', pand: '0363100012155375', ground: 'home'}, {no: '6', pand: '0363100012166893', ground: 'home'}, {no: '8', pand: '0363100012158254', ground: 'garage'}, {no: '10', pand: '0363100012167044', ground: 'shop'}),
  row('twins-blasiusstraat-4', 'striped-keyed',
    {no: '14', pand: '0363100012166455', ground: 'home'}, {no: '16', pand: '0363100012163746', ground: 'home'}, {no: '18', pand: '0363100012107063', ground: 'home'}, {no: '20', pand: '0363100012157317', ground: 'pui'}),
  row('twins-blasiusstraat-4', 'plain-three', {no: '24', pand: '0363100012157499', ground: 'pui'}, {no: '26', pand: '0363100012157385', ground: 'pui'}),
  row('twins-blasiusstraat-28', 'round-hoods', {no: '28', pand: '0363100012162884', ground: 'shop', mirror: true}, {no: '30', pand: '0363100012163568', ground: 'shop'}, {no: '32', pand: '0363100012165918', ground: 'home'}),
  row('twins-blasiusstraat-28', 'plaster-gate',
    {no: '34', pand: '0363100012157711', ground: 'gate'}, {no: '36', pand: '0363100012162896', ground: 'gate', mirror: true}, {no: '38', pand: '0363100012118749', ground: 'gate'}, {no: '40', pand: '0363100012162640', ground: 'gate', mirror: true},
    {no: '42', pand: '0363100012166518', ground: 'gate'}, {no: '44', pand: '0363100012162213', ground: 'gate', mirror: true}, {no: '46', pand: '0363100012154249', ground: 'gate'}),
  row('twins-blasiusstraat-48', 'timber-gable', {no: '48', pand: '0363100012160005', ground: 'home', mirror: true}, {no: '50', pand: '0363100012152636', ground: 'home'}, {no: '52', pand: '0363100012155923', ground: 'home', mirror: true}),
  row('twins-blasiusstraat-48', 'narrow-courses', {no: '54', pand: '0363100012156541', ground: 'stone', mirror: true}, {no: '56', pand: '0363100012079691', ground: 'stone'}),
  row('twins-blasiusstraat-48', 'plain-key',
    {no: '58', pand: '0363100012157057', ground: 'pui'}, {no: '60', pand: '0363100012159983', ground: 'home'}, {no: '62', pand: '0363100012158872', ground: 'pui'}, {no: '64', pand: '0363100012164233', ground: 'home', mirror: true}, {no: '66', pand: '0363100012166470', ground: 'pui'}),
  row('twins-huidekoperstraat', 'white-bay-pointed', {no: '4', pand: '0363100012177798'}, {no: '6', pand: '0363100012177799'}, {no: '8', pand: '0363100012177807'}, {no: '14', pand: '0363100012177804'}, {no: '16', pand: '0363100012177803'}, {no: '18', pand: '0363100012171231'}),
  row('twins-huidekoperstraat', 'white-bay-round', {no: '10', pand: '0363100012177806'}, {no: '12', pand: '0363100012177805'}),
];
