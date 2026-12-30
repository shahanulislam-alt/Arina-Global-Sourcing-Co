import test from 'node:test';
import assert from 'node:assert/strict';
import { nestMarkerForFabricGroupMm } from '../src/services/cad/polygonMarkerEngine.ts';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';

const fabric = {
  ...findTemplateById('trouser_chino').defaultFabrics[0],
  nominalWidthInches: 60, usableWidthInches: 58,
  cuttingClearanceMm: 5, endLossAllowanceMm: 25,
};
const piece = (code,w,h,grainStart,grainEnd) => {
  const outline = [{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
  return {
    id:code,code,name:code,size:'M',fabricGroupId:fabric.id,
    cuttingQuantity:2,mirroredRule:'Pair_LR',
    widthMm:w,heightMm:h,cuttingOutlineMm:outline,stitchingLineMm:outline,
    grainline:{start:grainStart,end:grainEnd,angleDeg:0,allow90Rotation:false},
    cuttingAreaSqM:w*h/1e6,perimeterMm:2*(w+h),
  };
};

test('marker aligns vertical and horizontal mirrored grainlines with the fabric length', () => {
  const vertical=piece('LONG',250,1600,{x:125,y:50},{x:125,y:1550});
  const horizontal=piece('BAND',600,100,{x:25,y:50},{x:575,y:50});
  for (const napDirection of ['One-Way (0 Only)','None (Two-Way 0/180)']) {
    const marker=nestMarkerForFabricGroupMm({
      fabric:{...fabric,napDirection},
      gradedPatternsBySize:{M:[vertical,horizontal]},sizeRatios:{M:2},
    });
    assert.equal(marker.completeGarmentsInMarker,2);
    assert.equal(marker.totalPiecesPlaced,8);
    assert.equal(marker.quantityVerifiedExact,true);
    assert.equal(marker.overlapVerifiedZero,true);
    assert.equal(marker.unplacedPieces.length,0);
    assert.ok(marker.markerLengthMm>=1600);
    for (const placed of marker.placedPieces) {
      const {start,end}=placed.grainlineMm;
      assert.ok(Math.abs(end.y-start.y)<0.05, 'grainline must run along marker X, not across the fabric');
      assert.ok(Math.abs(end.x-start.x)>0);
      if(napDirection==='One-Way (0 Only)') assert.ok(end.x>start.x,'all one-way grains must point in the same direction');
      assert.ok(placed.yMm+placed.heightMm<=marker.effectiveSpreadWidthMm+0.5);
    }
  }
});
