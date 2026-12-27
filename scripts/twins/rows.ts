/** Which houses take which design: one row per street side, so that a row shares its ground height (`area`; place.ts cuts long ones up). */
import type {Twin} from './house.ts';

export interface Row {area: string; design: string; twins: Twin[]}
const row = (area: string, design: string, ...twins: Twin[]): Row => ({area, design, twins});

/** Houses by the last six digits of their number in the register, an m behind the mirrored ones. */
const sisters = (area: string, design: string, ground: string, list: string): Row => row(area, design, ...list.split(' ').map(q => ({pand: `0363100012${q.slice(0, 6)}`, ground, mirror: q.endsWith('m')})));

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
    {no: '58', pand: '0363100012157057', ground: 'pui'}, {no: '60', pand: '0363100012159983', ground: 'home'}, {no: '64', pand: '0363100012164233', ground: 'home', mirror: true}),
  row('twins-huidekoperstraat', 'white-bay-pointed', {no: '4', pand: '0363100012177798'}, {no: '6', pand: '0363100012177799'}, {no: '8', pand: '0363100012177807'}, {no: '14', pand: '0363100012177804'}, {no: '16', pand: '0363100012177803'}, {no: '18', pand: '0363100012171231'}),
  row('twins-huidekoperstraat', 'white-bay-round', {no: '10', pand: '0363100012177806'}, {no: '12', pand: '0363100012177805'}),
  sisters('twins-west-1', 'red-canted-bay', 'home', '061605 104585 092136 088468m 130362 120147m 083685m 080040m 074189m'),
  sisters('twins-west-1', 'red-flat-windows', 'home', '116589'),
  sisters('twins-west-2', 'two-broad-windows', 'home', '145046m 097019m 138456m 091667m 099328 114413'),
  sisters('twins-west-3', 'pointed-loggia', 'home', '148864 118806 090746 128123 093179 070395 110215 124138 095308 118854 153966 144890 140948'),
  sisters('twins-west-3', 'round-bay', 'home', '108809 139316 112286'),
  sisters('twins-west-4', 'orange-broad-window', 'home', '123814 154605 146298 086919 135157 113125m 111963m 065162m 151402 075241m 110363m'),
  sisters('twins-zuid-1', 'stair-strips', 'porch', '109503 071213 104356 116068 106569 088374m 144435 086366m 117514m 094633m 122195 108474m 061272 102907 153948 074575'),
  sisters('twins-west-7', 'three-and-squares', 'home', '132925 065552 072723 078140 067737 105427 084431 076190 078900 114087'),
  sisters('twins-west-5', 'yellow-flat', 'home', '135883 072787 118257'),
  sisters('twins-west-5', 'yellow-corner-bay', 'home', '146187 062016 062153 110300m 105849m 073433'),
  sisters('twins-west-6', 'grooved-square', 'home', '115491 093645 121692 080085 149273 154455 099667 114151m 118248'),
  sisters('twins-west-8', 'middle-gable', 'home', '174803 174802 174114 168229 168166 168216'),
  sisters('twins-oost-1', 'three-balconies', 'stair', '166864 159910 158545 165946 161543'),
  sisters('twins-oost-1', 'three-balconies', 'arch', '157146 163213'),
  sisters('twins-west-9', 'concrete-strip', 'porch', '134156 089748 072514 150674 105480 072690 109959 149352 127224'),
  sisters('twins-marnix', 'wide-arches', 'stair', '169695 169697 168634 169469 173337 173336 173362m 168633m 173378m'),
  sisters('twins-marnix', 'white-keys', 'stair', '173333m 173332m'),
  sisters('twins-marnix', 'white-keys-frieze', 'stair', '173254m 173338'),
];
