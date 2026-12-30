import type {ComponentRecipeItem,UniversalGarmentTemplate} from './productTaxonomy';
import type {FabricGroupSpec,MeasurementExtractionResult,Point2DMm,UniversalPatternPieceMm} from './universalCadTypes';
import {normalizePolygonToOriginMm,polygonAreaSqMm,polygonPerimeterMm,resolveComponentFabric} from './parametricBlockEngine';

const pair=(codeSuffix:string,name:string,blockType:ComponentRecipeItem['blockType'],hemAllowanceMm=25):ComponentRecipeItem=>({
  codeSuffix,name,blockType,fabricRole:'Shell',cuttingQuantity:2,mirroredRule:'Pair_LR',seamAllowanceMm:10,hemAllowanceMm,notes:'Development estimate only.'
});
export const BARREL_COMPONENTS:ComponentRecipeItem[]=[
  pair('BFL','Barrel front leg main panel','Trouser'),pair('BBL','Barrel back leg main panel','Trouser'),
  pair('BSP','Shaped outer leg panel','Custom'),
  {...pair('BFW','Front folded waistband','Waistband',0),cuttingQuantity:1,mirroredRule:'Single'},
  {...pair('BBW','Back elastic waistband casing','Waistband',0),cuttingQuantity:1,mirroredRule:'Single'},
  pair('BPK','Front patch pocket','Pocket',20)
];
export function barrelDevelopmentTemplate(base:UniversalGarmentTemplate):UniversalGarmentTemplate{
  return {...base,name:'Panelled / Barrel Leg — Development',productFamily:'Heavy Woven',productionValidated:false,
    isFlatKnitYarnEngine:false,components:BARREL_COMPONENTS.map(c=>({...c}))};
}
export interface BarrelEstimateSize{size:string;panelLengthMm:number;topMm:number;midMm:number;bottomMm:number;midPositionMm:number;pocketWidthMm:number;pocketLengthMm:number;estimatedFields:string[]}
export interface BarrelDevelopmentEstimate{kind:'barrel-pant';assumptions:string[];sizes:BarrelEstimateSize[]}
type Slice={y:number;left:number;right:number};
const round=(n:number)=>Math.round(n*10)/10;
const rect=(w:number,h:number):Slice[]=>[{y:0,left:0,right:w},{y:h,left:0,right:w}];
const poly=(s:Slice[]):Point2DMm[]=>[...s.map(p=>({x:p.left,y:p.y})),...s.slice().reverse().map(p=>({x:p.right,y:p.y}))];
function interp(s:Array<[number,number]>,y:number){
  for(let i=1;i<s.length;i++){const [a,x]=s[i-1],[b,z]=s[i];if(y<=b)return x+(z-x)*Math.max(0,(y-a)/(b-a));}
  return s[s.length-1][1];
}
export function generateBarrelDevelopment({template,extraction:chart,fabrics,sizeRatios}:{
  template:UniversalGarmentTemplate;extraction:MeasurementExtractionResult;fabrics:FabricGroupSpec[];sizeRatios:Record<string,number>
}):{patternsBySize:Record<string,UniversalPatternPieceMm[]>;estimate:BarrelDevelopmentEstimate}{
  if(chart.measurementBasis!=='Finished Garment')throw new Error('Barrel development requires finished garment POMs, not body measurements.');
  const base=chart.baseSize;
  const read=(rx:RegExp,size:string)=>{
    const r=chart.rows.find(r=>rx.test(r.description)),v=r?.valuesBySize[size];
    if(!r||v==null||!Number.isFinite(v)||v<=0)return undefined;
    if(r.measurementBasis!=='Finished Garment')throw new Error('Use finished garment POMs for '+r.description);
    return v*(r.unit==='mm'?1:r.unit==='inches'?25.4:10);
  };
  const req=(rx:RegExp,size:string,label:string)=>{
    const v=read(rx,size);if(v===undefined)throw new Error('Enter '+label+' for size '+size+' before estimating a marker.');return v;
  };
  const waist=/\bwaist\b.*\brelaxed\b/i,ext=/\bwaist\b.*\bextended\b/i,hip=/\bhip\b/i,seat=/\bseat\b/i;
  const thigh=/^\s*(?:1\/2\s*|half\s*)?thigh\b/i,mt=/\bmid[ -]thigh\b/i,knee=/\bknee\b/i,hem=/\bleg opening\b|\bhem opening\b/i;
  const fr=/\bfront[ -]rise\b/i,br=/\bback[ -]rise\b/i,inside=/\binseam\b|\binside leg\b/i,wb=/\bwaistband height\b/i;
  const top=/^(?!.*\bmid(?:dle)?\b).*\b(?:leg|side)[ -]panel\b.*\btop\b/i,mid=/\b(?:leg|side)[ -]panel\b.*\bmid(?:dle)?\b/i,bot=/\b(?:leg|side)[ -]panel\b.*\bbottom\b/i;
  const pLen=/\bfront pocket length\b/i,pWid=/\bfront pocket width\b/i,pOpen=/\bfront pocket opening\b/i;
  const dims=(s:string)=>({w:req(waist,s,'relaxed half waist'),we:req(ext,s,'extended half waist'),hip:req(hip,s,'half hip'),thigh:req(thigh,s,'half thigh'),
    knee:req(knee,s,'half knee'),hem:req(hem,s,'half leg opening'),fr:req(fr,s,'front rise'),br:req(br,s,'back rise'),inside:req(inside,s,'inseam'),wb:req(wb,s,'waistband height')});
  const bd=dims(base),pTop=req(top,base,'panel top width'),pMid=req(mid,base,'panel mid width'),pHem=req(bot,base,'panel bottom width');
  const basePL=req(pLen,base,'pocket length'),basePW=req(pWid,base,'pocket top width'),basePO=req(pOpen,base,'pocket opening');
  const midRef=chart.rows.find(r=>mid.test(r.description))?.description.match(/(\d+(?:\.\d+)?)\s*(mm|cm|inch(?:es)?|in)\b\s*from\s*(?:the\s*)?top/i);
  const midPosition=midRef?Number(midRef[1])*(midRef[2].toLowerCase()==='mm'?1:midRef[2].toLowerCase()==='cm'?10:25.4):undefined;
  const assumptions=[
    'DEVELOPMENT ESTIMATE — NOT FOR CUTTING. Width-station polygons approximate area and marker utilization; sample fit and seam truing are not validated.',
    'Two mirrored front, back and shaped side panels. Panel share is subtracted from total leg circumference; upper split assumes fixed front waist and gathered back, with front/back rise ratio at the seat; lower legs use equal front/back shares.',
    'Side-panel length uses measured panel length, then outseam excluding waistband, otherwise inseam + 88% of front rise excluding waistband.',
    'Missing panel top, mid and bottom grades scale by extended waist, mid-thigh and hem widths. Missing pocket width/length scale by opening and inseam. Original chart TBCs remain unchanged.',
    'Mid position uses stated distance from top (otherwise 48% of panel length). Assumed hip/seat stations at 17/7 cm above crotch; mid-thigh/knee at 15/35 cm below crotch.',
    'Budget: 10 mm sides/top, 25 mm leg hem and 20 mm pocket turnback. Shrinkage applied, no stretch reduction. Seam budget is a horizontal allowance, not a true contour offset.',
    'One folded front band, one folded rear elastic casing, two shell patch pockets. Confirm pocket placement, construction, elastic length, interlining, lining, closures, loops and other trims. Add confirmed fabric parts; include elastic/trims in accessories costing.',
    'Verify fabric width, direction, price, shrinkage and wastage. Lengthwise grain assumed; exact seam shapes and grading require a sample.'
  ];
  if(template.components.some(c=>c.rectangle))assumptions.push('Extra rectangles use fixed cut dimensions for every size, entered including allowances.');
  const patternsBySize:Record<string,UniversalPatternPieceMm[]>={},sizes:BarrelEstimateSize[]=[];
  if(!chart.sizeColumns.includes(base)||!Object.values(sizeRatios).some(q=>q>0)||Object.entries(sizeRatios).some(([s,q])=>!Number.isInteger(q)||q<0||(q>0&&!chart.sizeColumns.includes(s))))throw new Error('Enter a valid positive size ratio.');
  const requested=chart.sizeColumns.filter(s=>s===base||(sizeRatios[s]||0)>0);
  for(const size of requested){
    const d=dims(size),estimatedFields:string[]=[];
    if(d.we<d.w||d.inside<=350||d.fr>=d.inside||d.br>=d.inside)throw new Error('Review waist, rise and inseam for '+size+'.');
    const value=(rx:RegExp,label:string,fallback:number)=>{const v=read(rx,size);if(v!==undefined)return v;estimatedFields.push(label);return fallback;};
    const midThigh=value(mt,'mid-thigh width',d.thigh+(d.knee-d.thigh)*150/350),baseMt=read(mt,base)??(bd.thigh+(bd.knee-bd.thigh)*150/350);
    const seatWidth=value(seat,'seat width',d.hip+(2*d.thigh-d.hip)*0.55);
    const pt=value(top,'panel top grade',pTop*d.we/bd.we),pm=value(mid,'panel mid grade',pMid*midThigh/baseMt),ph=value(bot,'panel bottom grade',pHem*d.hem/bd.hem);
    const frontRise=d.fr-(/incl(?:uding|\.)?\s*(?:waistband|wb)\b/i.test(chart.rows.find(r=>fr.test(r.description))?.description||'')?d.wb:0);
    const panelLen=read(/\b(?:leg|side)[ -]panel\b.*\blength\b/i,size),out=read(/\boutseam\b/i,size);
    const outExcl=/excl(?:uding|\.)?\s*(?:waistband|wb)\b/i.test(chart.rows.find(r=>/\boutseam\b/i.test(r.description))?.description||'');
    let L=panelLen??(out===undefined?undefined:out-(outExcl?0:d.wb));
    if(panelLen===undefined&&out!==undefined)estimatedFields.push('panel length inferred from outseam');
    if(L===undefined){L=d.inside+0.88*frontRise;estimatedFields.push('panel length / outseam');}
    const crotch=L-d.inside,midY=midPosition??L*0.48;
    if(midPosition===undefined)estimatedFields.push('mid-panel position');
    const op=value(pOpen,'pocket opening grade',basePO*d.we/bd.we),pw=value(pWid,'pocket width grade',basePW*op/basePO),pl=value(pLen,'pocket length grade',basePL*d.inside/bd.inside);
    if(crotch<=170||crotch>=500||midY<=0||midY>=L)throw new Error('Review panel length, rise and mid-panel location for '+size+'.');
    const total:Array<[number,number]>=[[0,d.we],[crotch-170,d.hip],[crotch-70,seatWidth],[crotch,2*d.thigh],[crotch+150,2*midThigh],[crotch+350,2*d.knee],[L,2*d.hem]];
    const panel:Array<[number,number]>=[[0,pt],[midY,pm],[L,ph]],ys=[...new Set([...total.map(s=>s[0]),midY])].sort((a,b)=>a-b);
    const front:Slice[]=[],back:Slice[]=[],side:Slice[]=[],frontBand=d.w,backBand=2*d.we-frontBand;
    for(const y of ys){
      const t=interp(total,y),p=interp(panel,y);if(p>=t-60||p<10)throw new Error('Side panel too wide for '+size+'. Check H/I/J.');
      const ratio0=(frontBand/2-pt/2)/(d.we-pt),riseShare=Math.max(.35,Math.min(.6,d.fr/(d.fr+d.br))),seatY=crotch-70,ratio=y>=crotch ? .5 : y<=seatY ? ratio0+(riseShare-ratio0)*y/seatY : riseShare+(.5-riseShare)*(y-seatY)/70;
      const f=(t-p)*ratio,b=t-p-f,center=12*Math.sin(Math.PI*y/L);
      if(f<25||b<25)throw new Error('Insufficient front/back width for '+size+'.');
      side.push({y,left:center-p/2,right:center+p/2});front.push({y,left:center-p/2-f,right:center-p/2});back.push({y,left:center+p/2,right:center+p/2+b});
    }
    sizes.push({size,panelLengthMm:round(L),topMm:round(pt),midMm:round(pm),bottomMm:round(ph),midPositionMm:round(midY),pocketWidthMm:round(pw),pocketLengthMm:round(pl),estimatedFields});
    const shapes:Record<string,Slice[]>={BFL:front,BBL:back,BSP:side,BFW:rect(d.wb*2,frontBand),BBW:rect(d.wb*2,backBand),BPK:[{y:0,left:0,right:pw},{y:pl*.82,left:-pw*.1,right:pw*1.1},{y:pl,left:0,right:pw}]};
    patternsBySize[size]=template.components.map((r,index)=>{
      const samples=shapes[r.codeSuffix]??(r.rectangle?rect(r.rectangle.widthMm,r.rectangle.lengthMm):undefined);if(!samples)throw new Error('Unsupported development component '+r.name);
      const f=resolveComponentFabric(fabrics,r);if(!f||f.priceUnit==='set'||f.constructionType!=='Open-Width')throw new Error('Assign open-width roll fabric to '+r.name+'.');
      const sx=1/(1-Math.abs(f.widthShrinkagePct)/100),sy=1/(1-Math.abs(f.lengthShrinkagePct)/100);
      if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<1||sx>1.5||sy<1||sy>1.5)throw new Error('Check shrinkage for '+f.fabrication+'.');
      const sa=r.seamAllowanceMm,h=r.hemAllowanceMm||sa,net=samples.map(s=>({y:s.y*sy,left:s.left*sx,right:s.right*sx})),last=net[net.length-1];
      const cut=[{...net[0],y:net[0].y-sa},...net,{...last,y:last.y+h}].filter((s,i,a)=>i===0||s.y!==a[i-1].y).map(s=>({...s,left:s.left-sa,right:s.right+sa}));
      const n=normalizePolygonToOriginMm(poly(cut)),stitch=poly(net).map(p=>({x:round(p.x+n.offsetX),y:round(p.y+n.offsetY)})),x=n.widthMm/2;
      const piece:UniversalPatternPieceMm={developmentOnly:true,id:'barrel-dev-'+size+'-'+r.codeSuffix+'-'+index,code:'BAR-'+size+'-'+r.codeSuffix,name:r.name,size,blockType:r.blockType,
        fabricGroupId:f.id,fabricRole:f.role,cuttingQuantity:r.cuttingQuantity,mirroredRule:r.mirroredRule,cuttingOutlineMm:n.points,stitchingLineMm:stitch,seamAllowanceMm:sa,hemAllowanceMm:r.hemAllowanceMm,
        grainline:{start:{x,y:n.heightMm*.15},end:{x,y:n.heightMm*.85},angleDeg:0,allow90Rotation:false},notches:[],foldLines:[],drillPoints:[],darts:[],internalLines:[],
        widthMm:n.widthMm,heightMm:n.heightMm,netAreaSqM:polygonAreaSqMm(stitch)/1e6,cuttingAreaSqM:polygonAreaSqMm(n.points)/1e6,perimeterMm:polygonPerimeterMm(n.points),
        shrinkageCompensationPct:{lengthPct:f.lengthShrinkagePct,widthPct:f.widthShrinkagePct},stretchCompensationPct:{lengthPct:0,widthPct:0},
        maturityStatus:'Estimated',sourceEngine:'Parametric-Math',notes:'DEVELOPMENT ONLY — NOT FOR CUTTING. '+r.notes};
      if(!Number.isFinite(piece.cuttingAreaSqM)||piece.cuttingAreaSqM<=0)throw new Error('Invalid development polygon '+r.name);return piece;
    });
  }
  return {patternsBySize,estimate:{kind:'barrel-pant',assumptions,sizes}};
}
