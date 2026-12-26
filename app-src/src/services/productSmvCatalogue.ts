import { UNIVERSAL_GARMENT_TEMPLATES } from './cad/productTaxonomy';
import { calculateSmvCm, type SmvCmResult } from './smvCmCosting';

// Indicative total garment standard minutes, keyed to the CAD template ID.
// These are planning benchmarks, not measured IE operation bulletins.
export const CAD_SMV: Readonly<Record<string, number>> = {
  tshirt_basic: 8.5,
  polo_pique: 18.2,
  sweatshirt_crew: 13.5,
  hoodie_pullover: 20,
  joggers_fleece: 16,
  woven_shirt: 26,
  trouser_chino: 29.5,
  denim_5pocket: 30,
  dress_aline: 38,
  ladies_blouse: 23,
  kids_tee: 7.5,
  baby_romper: 12,
  outerwear_parka: 56,
  tailoring_blazer: 68,
  activewear_legging: 11,
  sweater_flatknit: 24,
  cargo_pant: 35,
  cargo_shorts: 31,
  bermuda: 20,
  wide_leg: 32,
  work_pant: 38,
  ls_tee: 11,
  tank: 7.5,
  oversized: 9.5,
  vneck: 9.5,
  ls_polo: 20.5,
  crop: 8.5,
  short_shirt: 22,
  tunic: 28,
  maxi: 42,
  shift: 30,
  skirt: 20,
  jean_short: 26,
  relaxed_jeans: 30,
  denim_skirt: 24,
  overshirt: 34,
  gilet: 36,
  shell_jacket: 43,
  coat: 74,
  suit_pants: 36,
  bike: 12,
  capri: 10,
  run: 8.5,
  team_top: 11,
  training: 12.5,
  track: 18,
  board: 16,
  rash: 15,
  jammer: 11,
  boxer: 7,
  trunk: 10,
  undershirt: 7.5,
  cami: 9.5,
  slip: 18,
  pj_top: 18,
  pj_bottom: 12,
  nightie: 17,
  kid_long: 9.5,
  kid_tank: 7,
  kids_jog: 14,
  kids_short: 11,
  baby_long: 16,
  baby_tee: 7.5,
  baby_vest: 6.5,
  sweater_relaxed: 25,
  sweater_crop: 23,
  contrast_tee: 10,
  contrast_polo: 20,
  contrast_hood: 23,
};
export interface ProductSmv { id: string; name: string; family: string; smv: number | null }
const extraFashion: ProductSmv[] = [
  {id:'fashion:Kids romper',name:'Kids romper',family:'Kidswear',smv:16},
  {
    "id": "fashion:Padded jacket",
    "name": "Padded jacket",
    "smv": 50,
    "family": "Outerwear"
  },
  {
    "id": "fashion:Woven-collar polo",
    "name": "Woven-collar polo",
    "smv": 23,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Long-sleeve woven-collar polo",
    "name": "Long-sleeve woven-collar polo",
    "smv": 25.5,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Rugby shirt",
    "name": "Rugby shirt",
    "smv": 24,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Zip hoodie",
    "name": "Zip hoodie",
    "smv": 26,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Knit dress",
    "name": "Knit dress",
    "smv": 22,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Knit shorts",
    "name": "Knit shorts",
    "smv": 12.5,
    "family": "Circular Knit"
  },
  {
    "id": "fashion:Sports bra",
    "name": "Sports bra",
    "smv": 17.5,
    "family": "Lingerie"
  },
  {
    "id": "fashion:Briefs",
    "name": "Briefs",
    "smv": 8,
    "family": "Underwear"
  },
  {
    "id": "fashion:Bra",
    "name": "Bra",
    "smv": 30,
    "family": "Lingerie"
  },
  {
    "id": "fashion:Pyjama set",
    "name": "Pyjama set",
    "smv": 30,
    "family": "Sleepwear"
  },
  {
    "id": "fashion:Denim jacket",
    "name": "Denim jacket",
    "smv": 47,
    "family": "Denim"
  },
  {
    "id": "fashion:Bomber jacket",
    "name": "Bomber jacket",
    "smv": 40,
    "family": "Outerwear"
  },
  {
    "id": "fashion:Softshell jacket",
    "name": "Softshell jacket",
    "smv": 43,
    "family": "Outerwear"
  },
  {
    "id": "fashion:Rain jacket",
    "name": "Rain jacket",
    "smv": 49,
    "family": "Outerwear"
  },
  {
    "id": "fashion:Trench coat",
    "name": "Trench coat",
    "smv": 74,
    "family": "Outerwear"
  },
  {
    "id": "fashion:Waistcoat",
    "name": "Waistcoat",
    "smv": 32,
    "family": "Tailoring"
  },
  {
    "id": "fashion:Swimsuit",
    "name": "Swimsuit",
    "smv": 22,
    "family": "Swimwear"
  }
];
export const PRODUCT_SMV_CATALOGUE: ProductSmv[] = [
  ...UNIVERSAL_GARMENT_TEMPLATES.map(t => ({id:t.id,name:t.name,family:t.productFamily,smv:CAD_SMV[t.id] ?? null})),
  ...extraFashion,
];
export interface ProductCmResult extends SmvCmResult { productId: string; productName: string }
export function calculateProductCm(product: ProductSmv, cpm: number, efficiencyPct: number, quantity: number): ProductCmResult | null {
  if (product.smv === null) return null;
  const result = calculateSmvCm(product.smv, {basis:'available',cpm,efficiencyPct}, quantity);
  return result ? {...result,productId:product.id,productName:product.name} : null;
}
