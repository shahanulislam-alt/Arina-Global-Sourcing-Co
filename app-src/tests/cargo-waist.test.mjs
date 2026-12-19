import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {extractMeasurementChartFile} from '../src/services/cad/measurementExtractor.ts';
import {findTemplateById} from '../src/services/cad/productTaxonomy.ts';

test('cargo XLSX with nominal inch sizes preserves all graded measurements in cm',async()=>{
  const grid=[["CG–01    /    MEN’S STRAIGHT CARGO     •     OLIVE COTTON TWILL     /     SAMPLE SPEC 01"],["Finished garment in cm after wash   •   Lay flat, fasten and smooth without stretching. Check both sides. W labels are nominal inches."],["W32 is the base. Grade is the change per two waist sizes (2 inches). Apply ± tolerance to each listed measure. Confirm fit and shrinkage before bulk cutting."],["ID","Point of measure","± cm","Grade","W28","W30","W32","W34","W36","W38","How to measure"],["P01","Half waist",0.7,2.5,36.5,39,41.5,44,46.5,49,"Align waistband edges and measure straight across top, button closed."],["P02","Half hip",1,2.5,48,50.5,53,55.5,58,60.5,"Measure across 20 cm below top edge, excluding cargo pockets."],["P03","Front rise",0.5,0.7,26.6,27.3,28,28.7,29.4,30.1,"Follow centre front seam from crotch join to waistband top."],["P04","Back rise",0.7,1,37,38,39,40,41,42,"Follow centre back seam from crotch join to waistband top."],["P05","Half thigh",0.7,1.25,30.5,31.75,33,34.25,35.5,36.75,"Across one leg 2.5 cm below crotch, perpendicular to grain."],["P06","Half knee",0.5,0.6,21.8,22.4,23,23.6,24.2,24.8,"Across one leg 35 cm down inseam, perpendicular to grain."],["P07","Half opening",0.5,0.5,19,19.5,20,20.5,21,21.5,"Across one leg at bottom edge."],["P08","Inseam",1,0,81,81,81,81,81,81,"Follow inside seam from crotch join to hem."],["P09","Outseam",1,0.7,105.6,106.3,107,107.7,108.4,109.1,"Follow side seam from waistband top to hem."],["P10","Waistband height",0.2,0,4,4,4,4,4,4,"Top edge to joining seam at side."],["P11","Loop width",0.1,0,1.2,1.2,1.2,1.2,1.2,1.2,"Measure finished folded strip across centre."],["P12","Loop clearance",0.2,0,4.5,4.5,4.5,4.5,4.5,4.5,"Inside distance between securing bar tacks."],["P13","Fly length",0.5,0.5,15,15.5,16,16.5,17,17.5,"Waistband joining seam to bottom fly tack."],["P14","Fly width",0.2,0,3.5,3.5,3.5,3.5,3.5,3.5,"Centre front fold to straight fly topstitch."],["P15","Front opening",0.5,0.3,16.4,16.7,17,17.3,17.6,17.9,"Along slant between reinforcement tacks."],["P16","Front pocket inset",0.3,0.2,5.6,5.8,6,6.2,6.4,6.6,"Side seam to upper opening at waistband join."],["P17","Front bag depth",0.5,0.5,26,26.5,27,27.5,28,28.5,"Waistband joining seam to deepest point inside."],["P18","Cargo flap position",0.5,0.5,30,30.5,31,31.5,32,32.5,"Waistband top to flap attachment along side seam."],["P19","Cargo width",0.3,0.5,18,18.5,19,19.5,20,20.5,"Across pocket mouth with pleat folded flat."],["P20","Cargo height",0.3,0.5,19,19.5,20,20.5,21,21.5,"Mouth to bottom edge at centre."],["P21","Cargo pleat intake",0.3,0,6,6,6,6,6,6,"Unfolded panel width less folded width before attachment."],["P22","Cargo flap width",0.3,0.5,18.6,19.1,19.6,20.1,20.6,21.1,"Across top of flap, centred over pocket."],["P23","Cargo flap depth",0.2,0,6,6,6,6,6,6,"Attachment seam to bottom edge at centre."],["P24","Cargo mouth drop",0.2,0,1,1,1,1,1,1,"Flap attachment to pocket mouth, measured vertically."],["P25","Back flap drop",0.3,0.2,4.6,4.8,5,5.2,5.4,5.6,"Waistband joining seam to flap top at inner corner."],["P26","Back pocket offset",0.3,0.3,3.4,3.7,4,4.3,4.6,4.9,"Centre back seam to inner mouth corner, horizontally."],["P27","Back pocket width",0.3,0.4,14.7,15.1,15.5,15.9,16.3,16.7,"Across upper edge of patch."],["P28","Back pocket depth",0.3,0.4,15.2,15.6,16,16.4,16.8,17.2,"Mouth to bottom at centre, excluding flap."],["P29","Back flap width",0.3,0.4,15.2,15.6,16,16.4,16.8,17.2,"Across attachment seam, centred over patch."],["P30","Back flap depth",0.2,0,5,5,5,5,5,5,"Attachment seam to lower edge at centre."],["P31","Back mouth drop",0.2,0,1,1,1,1,1,1,"Flap attachment to patch mouth vertically."],["P32","Hem turn-up",0.2,0,3,3,3,3,3,3,"Inside leg, bottom fold to upper folded edge."]];
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(grid),'Finished measurements');
  const bytes=XLSX.write(book,{type:'array',bookType:'xlsx'});
  const chart=await extractMeasurementChartFile({name:'Cargo_Pant_Spec.xlsx',arrayBuffer:async()=>bytes},findTemplateById('trouser_chino').criticalMeasurements);
  assert.deepEqual(chart.sizeColumns,grid[3].slice(4,10));
  assert.equal(chart.baseSize,'W32');
  assert.equal(chart.detectedUnit,'cm');
  assert.equal(chart.rows.length,32);
  assert.deepEqual(chart.missingCriticalParams,[]);
  chart.rows.forEach((r,i)=>{
    const source=grid[i+4];
    assert.equal(r.code,source[0]);
    assert.equal(r.description,source[1]);
    assert.equal(r.tolerancePlus,source[2]);
    assert.equal(r.unit,'cm');
    assert.deepEqual(chart.sizeColumns.map(size=>r.valuesBySize[size]),source.slice(4,10));
  });
});
