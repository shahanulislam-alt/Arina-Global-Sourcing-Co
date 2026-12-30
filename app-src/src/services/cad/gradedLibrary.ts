import type {ComponentRecipeItem,UniversalGarmentTemplate as Block} from './productTaxonomy';
import type {CanonicalGeometryParam as Param,UniversalProductFamily as Family} from './universalCadTypes';

// Development specs in cm. Each grade is one size step.
const cargo:Block['defaultPomsCm']=[
  {"code":"P01","description":"Half waist","param":"waistHalfMm","tolCm":0.7,"baseValueCm":41.5,"gradeStepCm":2.5},
  {"code":"P02","description":"Half hip","param":"hipHalfMm","tolCm":1,"baseValueCm":53,"gradeStepCm":2.5},
  {"code":"P03","description":"Front rise","param":"frontRiseMm","tolCm":0.5,"baseValueCm":28,"gradeStepCm":0.7},
  {"code":"P04","description":"Back rise","param":"backRiseMm","tolCm":0.7,"baseValueCm":39,"gradeStepCm":1},
  {"code":"P05","description":"Half thigh","param":"thighHalfMm","tolCm":0.7,"baseValueCm":33,"gradeStepCm":1.25},
  {"code":"P06","description":"Half knee","param":"kneeHalfMm","tolCm":0.5,"baseValueCm":23,"gradeStepCm":0.6},
  {"code":"P07","description":"Half opening","param":"legOpeningHalfMm","tolCm":0.5,"baseValueCm":20,"gradeStepCm":0.5},
  {"code":"P08","description":"Inseam","param":"inseamMm","tolCm":1,"baseValueCm":81,"gradeStepCm":0},
  {"code":"P09","description":"Outseam","param":"outseamMm","tolCm":1,"baseValueCm":107,"gradeStepCm":0.7},
  {"code":"P10","description":"Waistband height","param":"waistbandHeightMm","tolCm":0.2,"baseValueCm":4,"gradeStepCm":0},
  {"code":"P11","description":"Loop width","param":"unmapped","tolCm":0.1,"baseValueCm":1.2,"gradeStepCm":0},
  {"code":"P12","description":"Loop clearance","param":"unmapped","tolCm":0.2,"baseValueCm":4.5,"gradeStepCm":0},
  {"code":"P13","description":"Fly length","param":"unmapped","tolCm":0.5,"baseValueCm":16,"gradeStepCm":0.5},
  {"code":"P14","description":"Fly width","param":"unmapped","tolCm":0.2,"baseValueCm":3.5,"gradeStepCm":0},
  {"code":"P15","description":"Front opening","param":"unmapped","tolCm":0.5,"baseValueCm":17,"gradeStepCm":0.3},
  {"code":"P16","description":"Front pocket inset","param":"unmapped","tolCm":0.3,"baseValueCm":6,"gradeStepCm":0.2},
  {"code":"P17","description":"Front bag depth","param":"unmapped","tolCm":0.5,"baseValueCm":27,"gradeStepCm":0.5},
  {"code":"P18","description":"Cargo flap position","param":"unmapped","tolCm":0.5,"baseValueCm":31,"gradeStepCm":0.5},
  {"code":"P19","description":"Cargo width","param":"unmapped","tolCm":0.3,"baseValueCm":19,"gradeStepCm":0.5},
  {"code":"P20","description":"Cargo height","param":"unmapped","tolCm":0.3,"baseValueCm":20,"gradeStepCm":0.5},
  {"code":"P21","description":"Cargo pleat intake","param":"unmapped","tolCm":0.3,"baseValueCm":6,"gradeStepCm":0},
  {"code":"P22","description":"Cargo flap width","param":"unmapped","tolCm":0.3,"baseValueCm":19.6,"gradeStepCm":0.5},
  {"code":"P23","description":"Cargo flap depth","param":"unmapped","tolCm":0.2,"baseValueCm":6,"gradeStepCm":0},
  {"code":"P24","description":"Cargo mouth drop","param":"unmapped","tolCm":0.2,"baseValueCm":1,"gradeStepCm":0},
  {"code":"P25","description":"Back flap drop","param":"unmapped","tolCm":0.3,"baseValueCm":5,"gradeStepCm":0.2},
  {"code":"P26","description":"Back pocket offset","param":"unmapped","tolCm":0.3,"baseValueCm":4,"gradeStepCm":0.3},
  {"code":"P27","description":"Back pocket width","param":"unmapped","tolCm":0.3,"baseValueCm":15.5,"gradeStepCm":0.4},
  {"code":"P28","description":"Back pocket depth","param":"unmapped","tolCm":0.3,"baseValueCm":16,"gradeStepCm":0.4},
  {"code":"P29","description":"Back flap width","param":"unmapped","tolCm":0.3,"baseValueCm":16,"gradeStepCm":0.4},
  {"code":"P30","description":"Back flap depth","param":"unmapped","tolCm":0.2,"baseValueCm":5,"gradeStepCm":0},
  {"code":"P31","description":"Back mouth drop","param":"unmapped","tolCm":0.2,"baseValueCm":1,"gradeStepCm":0},
  {"code":"P32","description":"Hem turn-up","param":"unmapped","tolCm":0.2,"baseValueCm":3,"gradeStepCm":0}
];
type Changes=Partial<Record<Param,number|[number,number]>>;
const panel=(codeSuffix:string,name:string,cuttingQuantity:number,blockType:ComponentRecipeItem['blockType']='Custom'):ComponentRecipeItem=>({
  codeSuffix,name,cuttingQuantity,blockType,fabricRole:'Shell',mirroredRule:'Single',
  seamAllowanceMm:10,hemAllowanceMm:0,notes:'Development estimate. Verify cut shape and allowances.'
});
export function gradedLibrary(originals:Block[]){
 const blocks:Block[]=[];
 function add(id:string,name:string,productFamily:Family,parent:string,changes:Changes={},remove='',fabric?:[string,number,string]){
   const source=[...originals,...blocks].find(b=>b.id===parent)!;
   const b:Block={...structuredClone(source),geometryParent:source.geometryParent??source.id,id,name,productFamily,productionValidated:false,
     constructionSummary:'Development measurements based on '+source.name+'. Review fit, pattern pieces and fabric before costing.'};
   b.components=b.components.filter(c=>!remove.split(' ').includes(c.codeSuffix));
   const sleeveless=!b.components.some(c=>c.blockType==='Sleeve');
   if(sleeveless && remove.includes('SL')){
     const skip:Param[]=['sleeveLengthMm','sleeveOpeningMm','bicepWidthMm','cuffHeightMm'];
     b.defaultPomsCm=b.defaultPomsCm.filter(p=>!skip.includes(p.param));
     b.criticalMeasurements=b.criticalMeasurements.filter(p=>!skip.includes(p));
   }
   for(const [key,value] of Object.entries(changes)){
     if(value===undefined) continue;
     const param=key as Param;
     const existing=b.defaultPomsCm.find(p=>p.param===param);
     const [baseValueCm,gradeStepCm]=Array.isArray(value)?value:[value,existing?.gradeStepCm??0.5];
     if(existing) Object.assign(existing,{baseValueCm,gradeStepCm});
     else b.defaultPomsCm.push({param,code:'SPEC-'+(b.defaultPomsCm.length+1),description:key.replace(/Mm$/,'').replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()),tolCm:0.5,baseValueCm,gradeStepCm});
   }
   if(fabric) Object.assign(b.defaultFabrics.find(f=>f.role==='Shell')??b.defaultFabrics[0],{fabrication:fabric[0],gsm:fabric[1],composition:fabric[2]});
   b.defaultFabrics=b.defaultFabrics.filter(f=>f.role==='Shell'||b.components.some(c=>c.fabricRole===f.role));
   blocks.push(b);
   return b;
 }
 const knit='Circular Knit', tee='tshirt_basic', chino='trouser_chino', leg='activewear_legging', woven='Light Woven', heavy='Heavy Woven';
 const cg=add('cargo_pant','Cargo Pants • CG-01',heavy,chino,{},'',['Olive cotton twill',270,'100% Cotton']);
 cg.defaultSizeColumns=['W28','W30','W32','W34','W36','W38'];
 cg.defaultBaseSize='W32';
 cg.defaultSizeRatios={W28:1,W30:2,W32:3,W34:3,W36:2,W38:1};
 cg.defaultPomsCm=cargo;
 cg.components.find(c=>c.codeSuffix==='PB')!.name='Front pocket bags';
 cg.components.find(c=>c.codeSuffix==='WB')!.cuttingQuantity=1;
 cg.components.find(c=>c.codeSuffix==='WB')!.mirroredRule='Single';
 cg.components.push(panel('CP','Pleated cargo pocket',2),panel('CFP','Cargo flap layers',4),panel('BP','Back patch pocket',2),panel('BFP','Back flap layers',4),panel('LOOP','Belt loops',5));
 cg.constructionSummary='CG-01 • 32 POMs. Paired cargo and back pockets, double-layer flaps and five loops. Confirm seam and fold allowances.';
 const shorts=add('cargo_shorts','Cargo Shorts',heavy,'cargo_pant',{inseamMm:[27,0],outseamMm:[53,.7],legOpeningHalfMm:[28,1]});
 shorts.defaultPomsCm.find(p=>p.code==='P18')!.baseValueCm=26;
 shorts.defaultPomsCm.find(p=>p.code==='P06')!.baseValueCm=29;
 add('bermuda','Bermuda Shorts',heavy,chino,{inseamMm:[24,0],legOpeningHalfMm:27,kneeHalfMm:28});
 add('wide_leg','Wide Leg Trousers',heavy,chino,{hipHalfMm:56,thighHalfMm:35,kneeHalfMm:30,legOpeningHalfMm:29,inseamMm:[79,0]});
 add('work_pant','Utility Work Trousers',heavy,chino,{thighHalfMm:34,kneeHalfMm:25,legOpeningHalfMm:22},'',['Cotton drill',300,'100% Cotton']);
 add('ls_tee','Long Sleeve T-Shirt',knit,tee,{sleeveLengthMm:[63,1],sleeveOpeningMm:10});
 add('tank','Tank Top / Vest',knit,tee,{halfChestMm:48,acrossShoulderMm:32,armholeStraightMm:25,frontNeckDropMm:15},'SL');
 add('oversized','Oversized T-Shirt',knit,tee,{halfChestMm:61,acrossShoulderMm:56,bodyLengthHpsMm:76,sleeveLengthMm:24,bottomHemWidthMm:60});
 add('vneck','Deep Neck T-Shirt',knit,tee,{neckWidthMm:21,frontNeckDropMm:16});
 add('ls_polo','Long Sleeve Polo',knit,'polo_pique',{sleeveLengthMm:[64,1],cuffHeightMm:6});
 add('crop','Cropped Jersey Top',knit,tee,{halfChestMm:46,bodyLengthHpsMm:44,acrossShoulderMm:38,sleeveLengthMm:17,bottomHemWidthMm:44}).department='Ladieswear';
 add('short_shirt','Short Sleeve Shirt',woven,'woven_shirt',{sleeveLengthMm:[24,.5],sleeveOpeningMm:18},'CF');
 add('tunic','Long Tunic',woven,'ladies_blouse',{bodyLengthHpsMm:85,hipHalfMm:56,bottomHemWidthMm:60});
 const maxi=add('maxi','Maxi Dress',woven,'dress_aline',{dressLengthMm:[139,1],sleeveLengthMm:58});
 // Long one-way panels require a wide roll in this spread orientation.
 Object.assign(maxi.defaultFabrics.find(f=>f.role==='Shell')!,{nominalWidthInches:64,usableWidthInches:62.5});
 add('shift','Sleeveless Shift Dress',woven,'dress_aline',{dressLengthMm:96,acrossShoulderMm:34},'SL');
 const skirt=add('skirt','A-Line Midi Skirt',woven,'dress_aline');
 skirt.defaultPomsCm=skirt.defaultPomsCm.filter(p=>['hipHalfMm','waistHalfMm'].includes(p.param));
 skirt.defaultPomsCm.push({code:'SK-L',description:'Skirt length',param:'skirtLengthMm',baseValueCm:75,gradeStepCm:1,tolCm:1},{code:'SK-W',description:'Waistband height',param:'waistbandHeightMm',baseValueCm:4,gradeStepCm:0,tolCm:.2});
 skirt.criticalMeasurements=['hipHalfMm','waistHalfMm','skirtLengthMm'];
 // The pattern has no lining piece, so a default lining would be listed without ever being costed.
 skirt.defaultFabrics=skirt.defaultFabrics.filter(f=>f.role!=='Lining');
 skirt.components=[panel('SK','Quarter skirt panels',4,'Skirt'),panel('WB','Waistband',2,'Waistband')];
 add('jean_short','Denim Shorts','Denim','denim_5pocket',{inseamMm:[21,0],legOpeningHalfMm:26,kneeHalfMm:27});
 add('relaxed_jeans','Relaxed Jeans','Denim','denim_5pocket',{thighHalfMm:34,kneeHalfMm:26,legOpeningHalfMm:23});
 add('denim_skirt','Denim Skirt','Denim','skirt',{skirtLengthMm:48},'',['Denim',340,'100% Cotton']);
 add('overshirt','Denim Overshirt','Denim','woven_shirt',{halfChestMm:60,backLengthCbMm:78,acrossShoulderMm:51},'',['Denim',245,'100% Cotton']);
 add('gilet','Padded Gilet','Outerwear','outerwear_parka',{bodyLengthHpsMm:68,armholeStraightMm:28},'SL HD');
 add('shell_jacket','Unpadded Shell Jacket','Outerwear','outerwear_parka',{bodyLengthHpsMm:72,halfChestMm:59},'PD');
 add('coat','Long Tailored Coat','Tailoring','tailoring_blazer',{backLengthCbMm:107,halfChestMm:61,sleeveLengthMm:66},'',['Wool blend',390,'60% Wool 40% Polyester']);
 add('suit_pants','Suit Trousers','Tailoring',chino,{legOpeningHalfMm:18.5,inseamMm:82},'',['Suiting',230,'55% Polyester 45% Wool']);

 const sport:[string,number,string]=['Performance jersey',155,'100% Polyester'];
 const swim:[string,number,string]=['Swim tricot',200,'80% Nylon 20% Elastane'];
 const stretch:[string,number,string]=['Stretch jersey',170,'95% Cotton 5% Elastane'];
 add('bike','Cycling Shorts','Activewear',leg,{inseamMm:[22,0],legOpeningHalfMm:18,kneeHalfMm:19});
 add('capri','Capri Leggings','Activewear',leg,{inseamMm:[48,0],legOpeningHalfMm:15});
 add('run','Running Singlet','Activewear','tank',{halfChestMm:46,bodyLengthHpsMm:67},'',sport);
 add('team_top','Team Jersey','Sportswear',tee,{halfChestMm:55,sleeveLengthMm:23},'',sport);
 add('training','Training Shorts','Sportswear','joggers_fleece',{inseamMm:[18,0],legOpeningHalfMm:29,kneeHalfMm:30},'AC',sport);
 add('track','Track Pants','Sportswear','joggers_fleece',{inseamMm:80,legOpeningHalfMm:21},'AC',['Tricot',225,'100% Polyester']);
 add('board','Board Shorts','Swimwear','bermuda',{inseamMm:[20,0],legOpeningHalfMm:28},'FY',['Microfibre',125,'100% Polyester']);
 add('rash','Rash Guard','Swimwear','ls_tee',{halfChestMm:45,bodyLengthHpsMm:66,bottomHemWidthMm:43},'NR',swim);
 add('jammer','Swim Jammer','Swimwear',leg,{waistHalfMm:35,hipHalfMm:43,thighHalfMm:24,inseamMm:[26,0],legOpeningHalfMm:17,kneeHalfMm:19},'',swim).department='Menswear';
 add('boxer','Woven Boxer Shorts','Underwear','bermuda',{waistHalfMm:36,hipHalfMm:55,inseamMm:[10,0],legOpeningHalfMm:30,kneeHalfMm:30},'PB FY',['Poplin',110,'100% Cotton']);
 add('trunk','Stretch Boxer Briefs','Underwear','jammer',{inseamMm:[9,0],frontRiseMm:24,legOpeningHalfMm:22,kneeHalfMm:23},'',stretch);
 add('undershirt','Sleeveless Undershirt','Underwear','tank',{halfChestMm:44,bodyLengthHpsMm:72,bottomHemWidthMm:44},'',stretch);
 add('cami','Camisole • wide strap','Lingerie','tank',{halfChestMm:40,acrossShoulderMm:29,bodyLengthHpsMm:55,bottomHemWidthMm:44,neckWidthMm:23},'NR',stretch).department='Ladieswear';
 add('slip','Sleeveless Slip Dress','Lingerie','shift',{dressLengthMm:84,halfChestMm:44,waistHalfMm:39,hipHalfMm:50},'LN',['Satin',100,'100% Polyester']);
 add('pj_top','Pyjama Shirt','Sleepwear','woven_shirt',{halfChestMm:59,backLengthCbMm:75},'IN',['Cotton lawn',115,'100% Cotton']);
 add('pj_bottom','Pyjama Trousers','Sleepwear',chino,{waistHalfMm:37,hipHalfMm:56,inseamMm:76,legOpeningHalfMm:23},'FY',['Cotton lawn',115,'100% Cotton']);
 add('nightie','Nightdress','Sleepwear','dress_aline',{dressLengthMm:110,halfChestMm:52,waistHalfMm:50,hipHalfMm:57},'LN',stretch);
 add('kid_long','Kids Long Sleeve Tee','Kidswear','kids_tee',{sleeveLengthMm:[40,5],bodyLengthHpsMm:[46,4]});
 add('kid_tank','Kids Tank Top','Kidswear','kids_tee',{armholeStraightMm:17,acrossShoulderMm:23},'SL');
 const kid=add('kids_jog','Kids Joggers','Kidswear','joggers_fleece',{waistHalfMm:[25,1.5],hipHalfMm:[35,2],thighHalfMm:[21,1.5],inseamMm:[49,8],frontRiseMm:[21,1.5],backRiseMm:[27,2],legOpeningHalfMm:[10,.5]});
 const child=originals.find(b=>b.id==='kids_tee')!;
 Object.assign(kid,{department:child.department,defaultSizeColumns:child.defaultSizeColumns,defaultBaseSize:child.defaultBaseSize,defaultSizeRatios:child.defaultSizeRatios,sizeDomain:child.sizeDomain});
 add('kids_short','Kids Shorts','Kidswear','kids_jog',{inseamMm:[13,1.5],legOpeningHalfMm:[19,1.2],kneeHalfMm:[20,1.2]},'AC');
 add('baby_long','Long Sleeve Romper','Babywear','baby_romper',{sleeveLengthMm:[26,2]});
 add('baby_tee','Infant T-Shirt','Babywear','baby_romper',{bodyLengthHpsMm:[32,2],sleeveLengthMm:[10,1]},'BD');
 add('baby_vest','Infant Sleeveless Vest','Babywear','baby_tee',{bodyLengthHpsMm:[34,2],acrossShoulderMm:[17,1]},'SL');
 add('sweater_relaxed','Relaxed Pullover','Flat Knit & Sweater','sweater_flatknit',{halfChestMm:60,acrossShoulderMm:55,bodyLengthHpsMm:74,sleeveLengthMm:57});
 add('sweater_crop','Cropped Pullover','Flat Knit & Sweater','sweater_flatknit',{halfChestMm:50,acrossShoulderMm:43,bodyLengthHpsMm:48,sleeveLengthMm:59}).department='Ladieswear';
 for(const [id,name,parent,width] of [['contrast_tee','Contrast Sleeve Tee',tee,54],['contrast_polo','Contrast Sleeve Polo','polo_pique',55],['contrast_hood','Contrast Sleeve Hoodie','hoodie_pullover',60]] as const){
   const b=add(id,name,'Multi-Fabric Garment',parent,{halfChestMm:width});
   b.defaultFabrics.push({...structuredClone(b.defaultFabrics[0]),id:id+'-contrast',role:'Contrast',fabrication:'Contrast jersey',gsm:190,composition:'100% Cotton'});
   b.components.find(c=>c.codeSuffix==='SL')!.fabricRole='Contrast';
 }
 return blocks;
}
