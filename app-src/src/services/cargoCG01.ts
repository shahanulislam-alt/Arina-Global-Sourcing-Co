import type { GarmentPart, StylePresetDefinition } from './partConsumptionEngine';
import type { PomSpec } from '../types';

export const cargoRows = [
  {"code":"P01","description":"Half waist","tol":0.7,"grade":2.5,"xs":36.5,"s":39,"m":41.5,"l":44,"xl":46.5,"xxl":49,"method":"Align waistband edges and measure straight across top, button closed."},
  {"code":"P02","description":"Half hip","tol":1,"grade":2.5,"xs":48,"s":50.5,"m":53,"l":55.5,"xl":58,"xxl":60.5,"method":"Measure across 20 cm below top edge, excluding cargo pockets."},
  {"code":"P03","description":"Front rise","tol":0.5,"grade":0.7,"xs":26.6,"s":27.3,"m":28,"l":28.7,"xl":29.4,"xxl":30.1,"method":"Follow centre front seam from crotch join to waistband top."},
  {"code":"P04","description":"Back rise","tol":0.7,"grade":1,"xs":37,"s":38,"m":39,"l":40,"xl":41,"xxl":42,"method":"Follow centre back seam from crotch join to waistband top."},
  {"code":"P05","description":"Half thigh","tol":0.7,"grade":1.25,"xs":30.5,"s":31.75,"m":33,"l":34.25,"xl":35.5,"xxl":36.75,"method":"Across one leg 2.5 cm below crotch, perpendicular to grain."},
  {"code":"P06","description":"Half knee","tol":0.5,"grade":0.6,"xs":21.8,"s":22.4,"m":23,"l":23.6,"xl":24.2,"xxl":24.8,"method":"Across one leg 35 cm down inseam, perpendicular to grain."},
  {"code":"P07","description":"Half opening","tol":0.5,"grade":0.5,"xs":19,"s":19.5,"m":20,"l":20.5,"xl":21,"xxl":21.5,"method":"Across one leg at bottom edge."},
  {"code":"P08","description":"Inseam","tol":1,"grade":0,"xs":81,"s":81,"m":81,"l":81,"xl":81,"xxl":81,"method":"Follow inside seam from crotch join to hem."},
  {"code":"P09","description":"Outseam","tol":1,"grade":0.7,"xs":105.6,"s":106.3,"m":107,"l":107.7,"xl":108.4,"xxl":109.1,"method":"Follow side seam from waistband top to hem."},
  {"code":"P10","description":"Waistband height","tol":0.2,"grade":0,"xs":4,"s":4,"m":4,"l":4,"xl":4,"xxl":4,"method":"Top edge to joining seam at side."},
  {"code":"P11","description":"Loop width","tol":0.1,"grade":0,"xs":1.2,"s":1.2,"m":1.2,"l":1.2,"xl":1.2,"xxl":1.2,"method":"Measure finished folded strip across centre."},
  {"code":"P12","description":"Loop clearance","tol":0.2,"grade":0,"xs":4.5,"s":4.5,"m":4.5,"l":4.5,"xl":4.5,"xxl":4.5,"method":"Inside distance between securing bar tacks."},
  {"code":"P13","description":"Fly length","tol":0.5,"grade":0.5,"xs":15,"s":15.5,"m":16,"l":16.5,"xl":17,"xxl":17.5,"method":"Waistband joining seam to bottom fly tack."},
  {"code":"P14","description":"Fly width","tol":0.2,"grade":0,"xs":3.5,"s":3.5,"m":3.5,"l":3.5,"xl":3.5,"xxl":3.5,"method":"Centre front fold to straight fly topstitch."},
  {"code":"P15","description":"Front opening","tol":0.5,"grade":0.3,"xs":16.4,"s":16.7,"m":17,"l":17.3,"xl":17.6,"xxl":17.9,"method":"Along slant between reinforcement tacks."},
  {"code":"P16","description":"Front pocket inset","tol":0.3,"grade":0.2,"xs":5.6,"s":5.8,"m":6,"l":6.2,"xl":6.4,"xxl":6.6,"method":"Side seam to upper opening at waistband join."},
  {"code":"P17","description":"Front bag depth","tol":0.5,"grade":0.5,"xs":26,"s":26.5,"m":27,"l":27.5,"xl":28,"xxl":28.5,"method":"Waistband joining seam to deepest point inside."},
  {"code":"P18","description":"Cargo flap position","tol":0.5,"grade":0.5,"xs":30,"s":30.5,"m":31,"l":31.5,"xl":32,"xxl":32.5,"method":"Waistband top to flap attachment along side seam."},
  {"code":"P19","description":"Cargo width","tol":0.3,"grade":0.5,"xs":18,"s":18.5,"m":19,"l":19.5,"xl":20,"xxl":20.5,"method":"Across pocket mouth with pleat folded flat."},
  {"code":"P20","description":"Cargo height","tol":0.3,"grade":0.5,"xs":19,"s":19.5,"m":20,"l":20.5,"xl":21,"xxl":21.5,"method":"Mouth to bottom edge at centre."},
  {"code":"P21","description":"Cargo pleat intake","tol":0.3,"grade":0,"xs":6,"s":6,"m":6,"l":6,"xl":6,"xxl":6,"method":"Unfolded panel width less folded width before attachment."},
  {"code":"P22","description":"Cargo flap width","tol":0.3,"grade":0.5,"xs":18.6,"s":19.1,"m":19.6,"l":20.1,"xl":20.6,"xxl":21.1,"method":"Across top of flap, centred over pocket."},
  {"code":"P23","description":"Cargo flap depth","tol":0.2,"grade":0,"xs":6,"s":6,"m":6,"l":6,"xl":6,"xxl":6,"method":"Attachment seam to bottom edge at centre."},
  {"code":"P24","description":"Cargo mouth drop","tol":0.2,"grade":0,"xs":1,"s":1,"m":1,"l":1,"xl":1,"xxl":1,"method":"Flap attachment to pocket mouth, measured vertically."},
  {"code":"P25","description":"Back flap drop","tol":0.3,"grade":0.2,"xs":4.6,"s":4.8,"m":5,"l":5.2,"xl":5.4,"xxl":5.6,"method":"Waistband joining seam to flap top at inner corner."},
  {"code":"P26","description":"Back pocket offset","tol":0.3,"grade":0.3,"xs":3.4,"s":3.7,"m":4,"l":4.3,"xl":4.6,"xxl":4.9,"method":"Centre back seam to inner mouth corner, horizontally."},
  {"code":"P27","description":"Back pocket width","tol":0.3,"grade":0.4,"xs":14.7,"s":15.1,"m":15.5,"l":15.9,"xl":16.3,"xxl":16.7,"method":"Across upper edge of patch."},
  {"code":"P28","description":"Back pocket depth","tol":0.3,"grade":0.4,"xs":15.2,"s":15.6,"m":16,"l":16.4,"xl":16.8,"xxl":17.2,"method":"Mouth to bottom at centre, excluding flap."},
  {"code":"P29","description":"Back flap width","tol":0.3,"grade":0.4,"xs":15.2,"s":15.6,"m":16,"l":16.4,"xl":16.8,"xxl":17.2,"method":"Across attachment seam, centred over patch."},
  {"code":"P30","description":"Back flap depth","tol":0.2,"grade":0,"xs":5,"s":5,"m":5,"l":5,"xl":5,"xxl":5,"method":"Attachment seam to lower edge at centre."},
  {"code":"P31","description":"Back mouth drop","tol":0.2,"grade":0,"xs":1,"s":1,"m":1,"l":1,"xl":1,"xxl":1,"method":"Flap attachment to patch mouth vertically."},
  {"code":"P32","description":"Hem turn-up","tol":0.2,"grade":0,"xs":3,"s":3,"m":3,"l":3,"xl":3,"xxl":3,"method":"Inside leg, bottom fold to upper folded edge."}
];

// Approximate rectangles for costing only. Use finished W32 values in centimetres.
export function cargoParts(rows: PomSpec[]): GarmentPart[] {
  const m = (i:number) => rows.find(r => r.code === cargoRows[i-1].code)?.m ?? cargoRows[i-1].m;
  const part = (id:string, name:string, category:GarmentPart['category'], length:number, width:number, quantity=2, hem=0):GarmentPart => ({
    id:'cg01-'+id, name, category, patternLengthCm:length, patternWidthCm:width, quantity,
    fabricComponent:id==='bag'?'Cotton pocketing':'Cotton twill', fabricGsm:id==='bag'?115:270,
    seamAllowanceCm:1, hemAllowanceCm:hem, cuttingWastagePct:5, notes:'Estimate only. Confirm pattern and allowances before cutting.'
  });
  return [
    part('front','Front leg','Body Shell',m(9)-m(10),m(5)-1,2,m(32)),
    part('back','Back leg','Body Shell',m(9)-m(10),m(5)+3,2,m(32)),
    part('band','Folded waistband','Cuffs & Hem',2*m(1)+4,2*m(10),1),
    part('loop','Belt loop','Cuffs & Hem',m(12)+2,2*m(11),5),
    part('fly','Fly facing and shield','Hood & Facing',m(13)+2,m(14)+1),
    part('bag','Front pocket bag layers','Pockets',m(17),m(15)+2,4),
    part('facing','Slant pocket facing','Pockets',m(15)+2,m(16)+2),
    part('patch','Back patch pocket','Pockets',m(28),m(27),2,2),
    part('rearflap','Back flap layers','Pockets',m(30),m(29),4),
    part('cargo','Pleated cargo pocket','Pockets',m(20),m(19)+m(21),2,2),
    part('flap','Cargo flap layers','Pockets',m(23),m(22),4)
  ];
}

export const cargoPreset:StylePresetDefinition = {
  id:'cg01', styleNumber:'CG-01', styleName:"Men’s Straight Cargo • W28–W38", buyerName:'Development',
  category:'Woven', productCategory:'Pants, Chinos & Trousers (Woven)', fabricType:'Olive cotton twill',
  composition:'100% Cotton', cuttableWidthInches:58, gsm:270, shrinkageLengthPct:0, shrinkageWidthPct:0,
  layDirection:'One-Way (Nap / Print Directional)', bundleRatio:{XS:1,S:1,M:1,L:1,XL:1,XXL:1},
  orderQuantity:6, sampleFileName:'Cargo_Pant_Spec.xlsx', specs:cargoRows, parts:cargoParts(cargoRows)
};
