import { BuyerProductSlideData } from '../data/productSlidesData';
import { INITIAL_PRODUCT_SLIDES } from '../data/productSlidesData';

export interface ChatGptStyleInput {
  style_number?: string;
  styleNumber?: string;
  short_header?: string;
  style_title?: string;
  productName?: string;
  fabrication?: string;
  fit?: string;
  details?: string;
  size_range?: string;
  sizeRange?: string;
  department?: string;
  category?: string;
  colour_options?: { name: string; hex: string }[];
  colorOptions?: { name: string; hex: string }[];
  color_variants?: { name: string; hex: string }[];
  prompts?: {
    on_model?: string;
    flat_lay?: string;
    macro_detail_1?: string;
    macro_detail_2?: string;
  };
}

export interface ChatGptCollectionPayload {
  company_name?: string;
  season_code?: string;
  season_full?: string;
  collection_title?: string;
  three_word_tagline?: string[];
  consistent_model_identity?: string;
  mood_and_direction?: {
    key_trends?: string[];
    moodboard_prompts?: string[];
    colour_palette?: { name: string; hex: string }[];
  };
  styles?: ChatGptStyleInput[];
}

export class PresentationSynthesisService {
  /**
   * Attempts to parse raw user input as a ChatGPT JSON object or markdown codeblock.
   */
  public parseChatGptJson(rawText: string): ChatGptCollectionPayload | null {
    if (!rawText || typeof rawText !== 'string') return null;

    let cleaned = rawText.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    try {
      const parsed = JSON.parse(cleaned);
      if (parsed && (Array.isArray(parsed.styles) || Array.isArray(parsed.commercialStyles) || parsed.collection_title)) {
        return parsed;
      }
    } catch {
      // not direct JSON
    }

    const jsonMatch = rawText.match(/\{[\s\S]*"styles"[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && Array.isArray(parsed.styles)) return parsed;
      } catch {}
    }

    return null;
  }

  /**
   * Converts a ChatGPT structured JSON collection into 16:9 Buyer Product Slides
   */
  public convertPayloadToSlides(
    payload: ChatGptCollectionPayload,
    fallbackSeason: string = 'AW28',
    fallbackDepartment: string = 'Menswear'
  ): BuyerProductSlideData[] {
    const rawStyles: ChatGptStyleInput[] =
      payload.styles || (payload as any).commercialStyles || [];
    if (!Array.isArray(rawStyles) || rawStyles.length === 0) {
      return [];
    }

    const season = payload.season_code || fallbackSeason;

    return rawStyles.map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const baseSlide = INITIAL_PRODUCT_SLIDES[idx % INITIAL_PRODUCT_SLIDES.length];

      const name = item.style_title || item.productName || item.short_header || `Commercial Style ${num}`;
      const fab = item.fabrication || baseSlide.fabrication;
      const fit = item.fit || baseSlide.fit;
      const details = item.details || baseSlide.details;
      const sizes = item.size_range || item.sizeRange || baseSlide.sizeRange;

      const rawCols = item.colour_options || item.colorOptions || item.color_variants || [];
      const cols = rawCols.length > 0
        ? rawCols.slice(0, 4).map((c) => ({
            name: c.name || 'Colorway',
            hex: c.hex.startsWith('#') ? c.hex : `#${c.hex}`,
          }))
        : baseSlide.colorOptions;

      const isEyeletPeplum = name.toLowerCase().includes('eyelet peplum');

      const onModelPrompt = item.prompts?.on_model ||
        `Editorial fashion photography of a fashion model wearing ${name} in ${cols[0]?.name || 'neutral'}, ${fab}, standing against warm sunlit limestone wall, natural soft shadows, waist-up shot, 85mm lens`;
      const flatLayPrompt = item.prompts?.flat_lay ||
        `Commercial e-commerce flat-lay product photography of ${name} in ${cols[0]?.name || 'neutral'}, isolated on pure solid white background #FFFFFF, crisp studio lighting, no mannequin, no shadows`;
      const fabricPrompt = item.prompts?.macro_detail_1 ||
        `Extreme macro close-up photography of ${fab} textile weave and embroidery, soft natural daylight showing thread texture`;
      const hemPrompt = item.prompts?.macro_detail_2 ||
        `Extreme macro close-up photography of ${details} seam and hem construction detail, sharp textile texture`;

      const cleanModelPrompt = onModelPrompt.replace(/[^\w\s,.-]/g, ' ').trim();
      const cleanFlatPrompt = flatLayPrompt.replace(/[^\w\s,.-]/g, ' ').trim();
      const cleanFabricPrompt = fabricPrompt.replace(/[^\w\s,.-]/g, ' ').trim();
      const cleanHemPrompt = hemPrompt.replace(/[^\w\s,.-]/g, ' ').trim();

      const seed = 1000 + idx * 77;
      const modelPhotoUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanModelPrompt)}?width=768&height=1024&model=flux&nologo=true&seed=${seed}`;
      const productPhotoUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanFlatPrompt)}?width=800&height=800&model=flux&nologo=true&seed=${seed + 1}`;
      const detailFabricPhotoUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanFabricPrompt)}?width=600&height=600&model=flux&nologo=true&seed=${seed + 2}`;
      const detailHemPhotoUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanHemPrompt)}?width=600&height=600&model=flux&nologo=true&seed=${seed + 3}`;

      return {
        id: `slide-chatgpt-${season}-${num}-${Date.now()}`,
        styleCode: `STYLE ${num}`,
        badgeLabel: `Style ${num}`,
        styleNumber: item.style_number || `AGS-${season}-${num}`,
        productName: name,
        fabrication: fab,
        fit,
        details,
        sizeRange: sizes,
        season,
        department: item.department || fallbackDepartment,
        category: item.category || 'Apparel',
        modelPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/model.jpg' : modelPhotoUrl,
        productPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/product.jpg' : productPhotoUrl,
        detailFabricPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/detail_fabric.jpg' : detailFabricPhotoUrl,
        detailHemPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/detail_hem.jpg' : detailHemPhotoUrl,
        colorOptions: cols,
      };
    });
  }

  /**
   * Intelligently synthesizes commercial styles matching ANY custom buyer prompt
   * (e.g. "AW28 Mens Product presentation file", "SS28 Ladieswear tops collection", etc.)
   */
  public synthesizeCollectionFromPrompt(
    userPrompt: string,
    uiSeason: string = 'SS28',
    uiDepartment: string = 'Ladieswear',
    uiCategory: string = 'Tops & Blouses',
    targetCount: number = 10
  ): BuyerProductSlideData[] {
    const lower = (userPrompt || '').toLowerCase();

    // 1. Resolve Season
    let detectedSeason = uiSeason;
    if (lower.includes('aw28') || lower.includes('fw28') || lower.includes('aw 28') || lower.includes('fw 28') || lower.includes('autumn/winter 2028') || lower.includes('winter 2028') || lower.includes('winter 28')) {
      detectedSeason = 'AW28';
    } else if (lower.includes('ss28') || lower.includes('spring/summer 2028') || lower.includes('summer 2028') || lower.includes('summer 28')) {
      detectedSeason = 'SS28';
    } else if (lower.includes('aw27') || lower.includes('fw27')) {
      detectedSeason = 'AW27';
    } else if (lower.includes('ss27')) {
      detectedSeason = 'SS27';
    }

    const isWinter =
      detectedSeason.toUpperCase().includes('AW') ||
      detectedSeason.toUpperCase().includes('FW') ||
      lower.includes('winter') ||
      lower.includes('autumn') ||
      lower.includes('fall');

    // 2. Resolve Department
    let detectedDept: 'Menswear' | 'Ladieswear' | 'Both' = uiDepartment as any;
    const hasMen = lower.includes('men') || lower.includes('mens') || lower.includes("men's") || lower.includes('male') || lower.includes('gent');
    const hasLadies = lower.includes('ladies') || lower.includes('women') || lower.includes("women's") || lower.includes('womens') || lower.includes('female');

    if (hasMen && hasLadies) {
      detectedDept = 'Both';
    } else if (hasMen) {
      detectedDept = 'Menswear';
    } else if (hasLadies) {
      detectedDept = 'Ladieswear';
    } else {
      detectedDept = uiDepartment === 'Menswear' ? 'Menswear' : (uiDepartment === 'Both' ? 'Both' : 'Ladieswear');
    }

    // 3. Catalogues for each scenario
    // CATALOG A: MENSWEAR AUTUMN/WINTER (e.g. "AW28 Mens Product presentation file")
    const mensWinterCatalog = [
      {
        name: 'Milano-Rib Zip-Through Knit Overshirt',
        dept: 'Menswear',
        cat: 'Knitwear & Outerwear',
        fab: '100% Compact Cotton (380 GSM Heavy Milano Rib)',
        fit: 'Structured Boxy Fit',
        details: 'Two-Way Gunmetal Zipper, Point Collar, Patch Chest Pockets',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Sand Ecru', hex: '#E3DCCF' },
          { name: 'Dark Navy', hex: '#1C2534' },
          { name: 'Mineral Khaki', hex: '#585F4D' },
          { name: 'Espresso', hex: '#2F241C' },
        ],
      },
      {
        name: 'Extra-Fine Merino Wool Mock-Neck Sweater',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '100% Australian Merino Wool (12GG, 240 GSM)',
        fit: 'Contemporary Tailored Fit',
        details: '1x1 Ribbed Mock Collar, Fully Fashioned Raglan Armholes, Tubular Hem',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Charcoal Heather', hex: '#3B3E42' },
          { name: 'Dark Oatmeal', hex: '#C7BCAE' },
          { name: 'Pine Forest', hex: '#26382B' },
          { name: 'Midnight Navy', hex: '#151F2C' },
        ],
      },
      {
        name: 'Heavyweight Diagonal Loopback French Terry Hoodie',
        dept: 'Menswear',
        cat: 'Sweats & Hoodies',
        fab: '100% GOTS Organic Cotton Loopback (420 GSM Heavyweight)',
        fit: 'Relaxed Boxy Fit',
        details: 'Double-Layer Crossover Hood, Kangaroo Pocket with Bar Tacks, 2x2 Rib Trim',
        sizes: 'XS - 3XL',
        modelPhoto: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Washed Black', hex: '#242424' },
          { name: 'Heather Grey', hex: '#A3A6A8' },
          { name: 'Deep Olive', hex: '#3D4436' },
          { name: 'Camel Ember', hex: '#9E6A49' },
        ],
      },
      {
        name: 'Brushed Wool-Blend Flannel Overshirt',
        dept: 'Menswear',
        cat: 'Woven Shirts & Outerwear',
        fab: '70% Cotton, 30% Recycled Wool (280 GSM Brushed Twill)',
        fit: 'Relaxed Workwear Fit',
        details: 'Double Chest Flap Pockets, Real Corozo Nut Buttons, Curved Shirttail Hem',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Highland Plaid', hex: '#1C2735' },
          { name: 'Forest Melange', hex: '#2C3A30' },
          { name: 'Warm Taupe', hex: '#9C8C7C' },
          { name: 'Umber Rust', hex: '#804B37' },
        ],
      },
      {
        name: 'Thermal Insulated Quilted Puffer Jacket',
        dept: 'Menswear',
        cat: 'Outerwear',
        fab: 'Water-Repellent Matte Micro-Ripstop (140 GSM) + 200 GSM Recycled Polyfill',
        fit: 'Ergonomic Regular Fit',
        details: 'Stand Collar with Concealed Hood, Fleece-Lined Welt Pockets, Storm Cuffs',
        sizes: 'S - 3XL',
        modelPhoto: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Matte Raven Black', hex: '#1A1C1E' },
          { name: 'Slate Graphite', hex: '#3C434A' },
          { name: 'Burnt Cedar', hex: '#4C3329' },
          { name: 'Olive Drab', hex: '#474F3D' },
        ],
      },
      {
        name: 'Fisherman Rib Half-Zip Pullover',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '80% RWS Lambswool, 20% Polyamide (7GG Chunky Fisherman Tuck Rib)',
        fit: 'Relaxed Heritage Fit',
        details: 'Antique Brass YKK Half-Zip, High Funnel Collar, Reinforced Elbow Patches',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Ecru Donegal', hex: '#E4DFD5' },
          { name: 'Heather Navy', hex: '#1A2638' },
          { name: 'Moss Heather', hex: '#45513F' },
          { name: 'Spiced Amber', hex: '#A56337' },
        ],
      },
      {
        name: 'Thermal Waffle-Knit Long-Sleeve Henley',
        dept: 'Menswear',
        cat: 'T-Shirts & Jersey',
        fab: '100% Combed Cotton Heavy Honeycomb Waffle (280 GSM)',
        fit: 'Clean Tailored Fit',
        details: '3-Button Woven Chambray Placket, 1x1 Rib Cuffs, Flatlock Shoulder Seams',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1618886614638-80e3c15cd819?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Vintage White', hex: '#F2EFE7' },
          { name: 'Charcoal Heather', hex: '#35393E' },
          { name: 'Dark Indigo', hex: '#1C2C3F' },
          { name: 'Russet Clay', hex: '#8C5043' },
        ],
      },
      {
        name: 'Double-Faced Bonded Microfleece Track Jacket',
        dept: 'Menswear',
        cat: 'Outerwear & Sweats',
        fab: 'Anti-Pilling Technical Microfleece Bonded to Cotton Jersey (360 GSM)',
        fit: 'Athletic Modern Fit',
        details: 'Full Zip Front, Bonded Zipper Chest Pocket, Elastic Lycra Edge Binding',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Carbon Black', hex: '#202226' },
          { name: 'Heather Slate', hex: '#4B5159' },
          { name: 'Forest Spruce', hex: '#2C3B32' },
          { name: 'Sand Dune', hex: '#B5A999' },
        ],
      },
      {
        name: 'Tailored Wool-Touch City Trench Overcoat',
        dept: 'Menswear',
        cat: 'Outerwear',
        fab: '50% Recycled Wool, 50% Viscose Melton (460 GSM Heavyweight Felt)',
        fit: 'Structured Modern Tailored Fit',
        details: 'Notch Lapel, 3-Button Horn Front, Center Back Vent, Satin Bemberg Lining',
        sizes: '38R - 46R',
        modelPhoto: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Camel Melton', hex: '#9E7854' },
          { name: 'Midnight Navy', hex: '#141C2A' },
          { name: 'Charcoal Melange', hex: '#33363A' },
          { name: 'Deep Espresso', hex: '#2A211D' },
        ],
      },
      {
        name: 'Heavyweight Organic Cotton Long-Sleeve Mock-Tee',
        dept: 'Menswear',
        cat: 'T-Shirts & Jersey',
        fab: '100% GOTS Organic Cotton Heavy Single Jersey (260 GSM)',
        fit: 'Boxy Contemporary Fit',
        details: '1.5" Mock Rib Neckband, Ribbed Sleeve Cuffs, Blind Hem Stitch',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Chalk Ecru', hex: '#F3F1EB' },
          { name: 'Washed Black', hex: '#28292B' },
          { name: 'Forest Pine', hex: '#28372D' },
          { name: 'Dark Olive', hex: '#484F41' },
        ],
      },
    ];

    // CATALOG B: MENSWEAR SPRING/SUMMER (e.g. "SS28 Menswear")
    const mensSummerCatalog = [
      {
        name: 'Open-Knit Resort Camp-Collar Polo',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '100% BCI Combed Cotton (220 GSM, 12GG)',
        fit: 'Relaxed Casual Fit',
        details: 'Camp Collar, Open Pointelle Rib Knit, Dropped Shoulder, Corozo Buttons',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Dune Sand', hex: '#E2D5C3' },
          { name: 'Olive Sage', hex: '#6D7C5D' },
          { name: 'Slate Navy', hex: '#263345' },
          { name: 'Terracotta', hex: '#BA664F' },
        ],
      },
      {
        name: 'Relaxed Linen-Cotton Blend Camp Shirt',
        dept: 'Menswear',
        cat: 'Woven Shirts',
        fab: '55% European Flax Linen, 45% Cotton (160 GSM)',
        fit: 'Loose Resort Fit',
        details: 'Open Notched Collar, Real Corozo Nut Buttons, Side Slits',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Natural Flax', hex: '#E0D8CB' },
          { name: 'Sea Foam Blue', hex: '#9BB4B5' },
          { name: 'Dusty Terracotta', hex: '#C06B56' },
          { name: 'Soft Olive', hex: '#77815C' },
        ],
      },
      {
        name: 'Boxy Heavyweight Organic Cotton Tee',
        dept: 'Menswear',
        cat: 'T-Shirts & Jersey',
        fab: '100% GOTS Organic Cotton (240 GSM)',
        fit: 'Boxy Oversized Fit',
        details: '1x1 Bound Rib Neckband, Twin Needle Hem, Side Split Vents',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Chalk White', hex: '#FAFAFA' },
          { name: 'Washed Charcoal', hex: '#3B3D40' },
          { name: 'Muted Khaki', hex: '#5E6654' },
          { name: 'Ochre Dune', hex: '#C79D71' },
        ],
      },
      {
        name: 'Mercerised Cotton Johnny-Collar Knit Polo',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '100% Double-Mercerised Cotton 60/2 (190 GSM)',
        fit: 'Contemporary Regular Fit',
        details: 'Buttonless Johnny Collar, Milano-Rib Stand, Clean Blind Hem',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Pearl Ecru', hex: '#F2EDE4' },
          { name: 'Midnight Navy', hex: '#192231' },
          { name: 'Rich Olive', hex: '#525B44' },
          { name: 'Cocoa Brown', hex: '#4E3A2C' },
        ],
      },
      {
        name: 'French Terry Relaxed Raglan Sweatshirt',
        dept: 'Menswear',
        cat: 'Knitwear & Sweats',
        fab: '100% Combed Cotton Loopback (340 GSM)',
        fit: 'Ergonomic Relaxed Fit',
        details: 'Raglan Sleeve, Ribbed V-Insert at Neck, Flatlock Seams',
        sizes: 'S - 3XL',
        modelPhoto: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Oatmeal Melange', hex: '#DCD6CB' },
          { name: 'Marine Navy', hex: '#1E2B3E' },
          { name: 'Washed Black', hex: '#2A2A2A' },
          { name: 'Forest Evergreen', hex: '#34493D' },
        ],
      },
      {
        name: 'Thermal Waffle-Knit Raglan Henley',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '100% Combed Cotton Waffle (260 GSM)',
        fit: 'Fitted Active Fit',
        details: '3-Button Chambray Placket, Overlock Stitching, 1x1 Cuffs',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1618886614638-80e3c15cd819?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Bone Ecru', hex: '#EFEBE4' },
          { name: 'Heather Charcoal', hex: '#44494E' },
          { name: 'Deep Indigo', hex: '#23364C' },
          { name: 'Washed Clay', hex: '#A26556' },
        ],
      },
      {
        name: 'Lightweight Cotton-Seersucker Resort Shirt',
        dept: 'Menswear',
        cat: 'Woven Shirts',
        fab: '100% BCI Cotton Micro-Seersucker (130 GSM)',
        fit: 'Relaxed Square Hem Fit',
        details: 'Convertible Collar, Mother of Pearl Buttons, Clean French Placket',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Sky Seersucker', hex: '#94B4D6' },
          { name: 'Chalk White', hex: '#FFFFFF' },
          { name: 'Sage Stripe', hex: '#8BA593' },
          { name: 'Navy Micro', hex: '#1C293A' },
        ],
      },
      {
        name: 'Pima Cotton Clean Crewneck Tee',
        dept: 'Menswear',
        cat: 'T-Shirts & Jersey',
        fab: '100% Peruvian Long-Staple Pima Cotton (180 GSM)',
        fit: 'Tailored Clean Fit',
        details: 'Self-Fabric Bound Collar, Micro Blind Hem, Enzyme Soft Polished',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Optical White', hex: '#FEFEFE' },
          { name: 'Deep Slate', hex: '#2B323B' },
          { name: 'Sand Taupe', hex: '#B8A692' },
          { name: 'Bordeaux', hex: '#582833' },
        ],
      },
      {
        name: 'Textured Cotton-Linen Knit Crew Pullover',
        dept: 'Menswear',
        cat: 'Knitwear',
        fab: '60% Cotton, 40% Linen Slub (14GG Fine Summer Knit, 210 GSM)',
        fit: 'Regular Clean Fit',
        details: 'Fine Rib Neck and Cuffs, Fashioning Marks on Raglan Armholes',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Oatmeal Natural', hex: '#E5DEC9' },
          { name: 'Vintage Denim', hex: '#4B6382' },
          { name: 'Dusty Olive', hex: '#5B6955' },
          { name: 'Adobe Clay', hex: '#B26F5D' },
        ],
      },
      {
        name: 'Milano-Rib Zip-Through Knit Overshirt',
        dept: 'Menswear',
        cat: 'Outerwear & Knit',
        fab: '100% Compact Cotton (380 GSM Heavy Milano Rib)',
        fit: 'Structured Boxy Fit',
        details: 'Two-Way Gunmetal Zipper, Point Collar, Patch Chest Pockets',
        sizes: 'S - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Sand Ecru', hex: '#E3DCCF' },
          { name: 'Dark Navy', hex: '#1C2534' },
          { name: 'Mineral Khaki', hex: '#585F4D' },
          { name: 'Espresso', hex: '#2F241C' },
        ],
      },
    ];

    // CATALOG C: LADIESWEAR SPRING/SUMMER
    const ladiesSummerCatalog = [
      {
        name: 'Eyelet Peplum Top',
        dept: 'Ladieswear',
        cat: 'Tops & Blouses',
        fab: '100% Cotton Eyelet (150 GSM)',
        fit: 'Regular Fit',
        details: 'V-Neck, Puff Sleeve, Peplum Hem, Eyelet Floral Embroidery',
        sizes: 'XS - XXL',
        modelPhoto: '/assets/presentation/style1/model.jpg',
        productPhoto: '/assets/presentation/style1/product.jpg',
        fabricPhoto: '/assets/presentation/style1/detail_fabric.jpg',
        hemPhoto: '/assets/presentation/style1/detail_hem.jpg',
        colors: [
          { name: 'Ivory Ecru', hex: '#F7F6F2' },
          { name: 'Sage Green', hex: '#97A78E' },
          { name: 'Cornflower Blue', hex: '#8BA4D0' },
          { name: 'Blush Rose', hex: '#D1999E' },
        ],
      },
      {
        name: 'Textured Cable-Stitch Short-Sleeve Cardigan',
        dept: 'Ladieswear',
        cat: 'Knitwear',
        fab: '85% Combed Cotton, 15% Linen (280 GSM, 12GG)',
        fit: 'Relaxed Tailored Fit',
        details: 'Button-Front Closure, Retro Micro-Cable Stitch, Ribbed Hem',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Buttermilk', hex: '#F7EEDC' },
          { name: 'Vintage Navy', hex: '#212E40' },
          { name: 'Moss Heather', hex: '#6F7C63' },
          { name: 'Soft Camel', hex: '#B89472' },
        ],
      },
      {
        name: 'Linen-Blend Asymmetric Draped Top',
        dept: 'Ladieswear',
        cat: 'Tops & Blouses',
        fab: '55% European Flax Linen, 45% Cotton (170 GSM)',
        fit: 'Relaxed Sculptural Fit',
        details: 'Asymmetric Boatneck, Side Ruching Detail, Clean French Seams',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Pure Chalk', hex: '#FCFAF7' },
          { name: 'Pale Sage', hex: '#A3B49E' },
          { name: 'Warm Clay', hex: '#C48A73' },
          { name: 'Charcoal', hex: '#323639' },
        ],
      },
      {
        name: 'Fine-Gauge Cotton-Silk Blend Knit Tee',
        dept: 'Ladieswear',
        cat: 'Fine Knitwear',
        fab: '70% Combed Cotton, 30% Mulberry Silk (160 GSM, 16GG)',
        fit: 'Tailored Clean Fit',
        details: 'Micro-Rib Crewneck, Fully Fashioned Armhole Narrowing',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Cloud White', hex: '#FCFAF6' },
          { name: 'Silver Grey', hex: '#C2C7CB' },
          { name: 'Slate Navy', hex: '#2C3E50' },
          { name: 'Pale Pistachio', hex: '#CAD7B1' },
        ],
      },
      {
        name: 'Crisp Poplin Tiered Smock Blouse',
        dept: 'Ladieswear',
        cat: 'Tops & Blouses',
        fab: '100% Compact Organic Cotton Poplin (120 GSM)',
        fit: 'Voluminous Tiered Fit',
        details: 'Band Collar, Delicate Shirring, Covered Button Placket, Raglan Sleeve',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Crisp White', hex: '#FFFFFF' },
          { name: 'Sky Stripe Blue', hex: '#97B3CE' },
          { name: 'Sunset Peach', hex: '#E6A590' },
          { name: 'Olive Khaki', hex: '#5E6654' },
        ],
      },
      {
        name: 'Organic Cotton Ribbed Sweetheart Top',
        dept: 'Ladieswear',
        cat: 'Jersey & Knits',
        fab: '95% Organic Cotton, 5% Elastane 2x2 Rib (230 GSM)',
        fit: 'Slim Fitted Silhouette',
        details: 'Sculpted Sweetheart Neckline, Twin-Needle Cap Sleeves, Blind Hem',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Chalk White', hex: '#FDFBF7' },
          { name: 'Earthy Terracotta', hex: '#C2725A' },
          { name: 'Espresso Bean', hex: '#342621' },
          { name: 'Pistachio Frost', hex: '#C1CDB5' },
        ],
      },
      {
        name: 'Washed European Flax Linen Resort Shirt',
        dept: 'Ladieswear',
        cat: 'Woven Shirts',
        fab: '100% Normandy Flax Linen (165 GSM Pre-Washed)',
        fit: 'Relaxed Boyfriend Fit',
        details: 'Camp Notched Collar, Real Shell Buttons, Chest Patch Pocket, Back Box Pleat',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Natural Oatmeal', hex: '#E6DECE' },
          { name: 'French Riviera Blue', hex: '#7D98B3' },
          { name: 'Dusty Olive', hex: '#67755D' },
          { name: 'Tuscan Sun', hex: '#D6A865' },
        ],
      },
      {
        name: 'Pointelle Open-Knit Sleeveless Vest',
        dept: 'Ladieswear',
        cat: 'Knitwear',
        fab: '100% Pima Cotton (12GG Delicate Open Crochet Knit, 190 GSM)',
        fit: 'Slightly Cropped Boxy Fit',
        details: 'Scalloped Rib V-Neck, Open Lace Floral Stitch, Tubular Armholes',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Vanilla Cream', hex: '#F9F4E8' },
          { name: 'Soft Denim Blue', hex: '#899EBA' },
          { name: 'Matcha Green', hex: '#94A684' },
          { name: 'Warm Hazelnut', hex: '#B28F70' },
        ],
      },
      {
        name: 'Lyocell Tencel Fluid Wrap Blouse',
        dept: 'Ladieswear',
        cat: 'Tops & Blouses',
        fab: '100% Lenzing Tencel Lyocell Twill (145 GSM Silky Drape)',
        fit: 'Fluid Wrap Silhouette',
        details: 'Self-Tie Waist Sash, Dropped Shoulders, Flowing Wide Kimono Sleeves',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Midnight Eclipse', hex: '#1E2530' },
          { name: 'Champagne Sand', hex: '#E8DFC9' },
          { name: 'Mulberry Plum', hex: '#583645' },
          { name: 'Eucalyptus', hex: '#859E92' },
        ],
      },
      {
        name: 'Tiered Linen-Cotton Maxi Sun Blouse',
        dept: 'Ladieswear',
        cat: 'Tops & Blouses',
        fab: '50% Linen, 50% Organic Cotton Slub Weave (160 GSM)',
        fit: 'Airy Flounce Fit',
        details: 'Gathered Yoke, Micro Ruffle Stand Collar, Elastic Smocked Wrists',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Pure White', hex: '#FFFFFF' },
          { name: 'Aegean Blue', hex: '#6384A6' },
          { name: 'Rosewater', hex: '#D8ABA6' },
          { name: 'Olive Grove', hex: '#57664B' },
        ],
      },
    ];

    // CATALOG D: LADIESWEAR AUTUMN/WINTER
    const ladiesWinterCatalog = [
      {
        name: 'Wool-Cashmere Relaxed Turtleneck Sweater',
        dept: 'Ladieswear',
        cat: 'Knitwear',
        fab: '90% Merino Wool, 10% Cashmere (7GG Chunky Knit, 340 GSM)',
        fit: 'Oversized Cocoon Fit',
        details: 'Foldover Ribbed Turtleneck, Dropped Shoulder, Side Vent Slits',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Oatmeal Heather', hex: '#D8D1C5' },
          { name: 'Rich Charcoal', hex: '#2F3235' },
          { name: 'Camel Warmth', hex: '#B08865' },
          { name: 'Burgundy Wine', hex: '#541D29' },
        ],
      },
      {
        name: 'Structured Bouclé Short Jacket with Crest Buttons',
        dept: 'Ladieswear',
        cat: 'Outerwear & Tailoring',
        fab: 'Wool-Cotton Textured Bouclé (420 GSM Heavyweight Tweed)',
        fit: 'Boxy Cropped Tailored Fit',
        details: 'Round Collarless Neckline, Antiqued Gold Crest Buttons, 4 Patch Pockets',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Ivory Bouclé', hex: '#F4EFE6' },
          { name: 'Midnight Navy', hex: '#161F2E' },
          { name: 'Black Onyx', hex: '#1B1C1E' },
          { name: 'Forest Melange', hex: '#2A3C31' },
        ],
      },
      {
        name: 'Punto-Milano Tailored Zip Jacket',
        dept: 'Ladieswear',
        cat: 'Outerwear',
        fab: 'Compact Rayon-Nylon Punto Milano (380 GSM Heavy Ponte)',
        fit: 'Sculpted Clean Fit',
        details: 'Stand Collar, Two-Way Metal Zipper, Princess Seams with Inseam Pockets',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Dark Navy', hex: '#1B2433' },
          { name: 'Ecru Taupe', hex: '#D1C7BA' },
          { name: 'Deep Espresso', hex: '#2E221B' },
          { name: 'Mineral Green', hex: '#4B5B52' },
        ],
      },
      {
        name: 'Organic Cotton Heavy Loopback Hoodie',
        dept: 'Ladieswear',
        cat: 'Sweats & Loungewear',
        fab: '100% GOTS Organic Cotton Loopback (400 GSM)',
        fit: 'Relaxed Drop-Shoulder Fit',
        details: 'Self-Fabric Double Lined Hood, Raglan Armholes, Flatlock Stitching',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Cloud Melange', hex: '#DCD9D3' },
          { name: 'Washed Charcoal', hex: '#373A3E' },
          { name: 'Matcha Sage', hex: '#879681' },
          { name: 'Muted Rosewood', hex: '#9E6D6B' },
        ],
      },
      {
        name: 'Quilted Lightweight Down-Touch Puffer Jacket',
        dept: 'Ladieswear',
        cat: 'Outerwear',
        fab: 'Matte Recycled Nylon Shell (120 GSM) with Recycled Micro-Down (180 GSM)',
        fit: 'Clean Boxy Fit',
        details: 'Concealed Snap Placket, Fleece-Lined Welt Pockets, Drawcord Hem',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Matte Pearl', hex: '#ECE8DF' },
          { name: 'Ink Navy', hex: '#1A212E' },
          { name: 'Olive Spruce', hex: '#3E493D' },
          { name: 'Dark Cinnamon', hex: '#724335' },
        ],
      },
      {
        name: 'Alpaca-Blend Fluffy Chunky Cardigan',
        dept: 'Ladieswear',
        cat: 'Knitwear',
        fab: '45% Baby Alpaca, 35% Wool, 20% Polyamide (5GG Loft Knit, 380 GSM)',
        fit: 'Relaxed V-Neck Slouch Fit',
        details: 'Deep V-Neck, Oversized Real Horn Buttons, Wide Ribbed Cuffs and Hem',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Butter Ecru', hex: '#F5EED9' },
          { name: 'Muted Pistachio', hex: '#A3B49E' },
          { name: 'Heather Charcoal', hex: '#3B3E42' },
          { name: 'Toffee Warm', hex: '#997352' },
        ],
      },
      {
        name: 'Silk-Wool Fine Gauge Long-Sleeve Crewneck',
        dept: 'Ladieswear',
        cat: 'Fine Knitwear',
        fab: '70% Australian Merino, 30% Mulberry Silk (16GG, 175 GSM)',
        fit: 'Tailored Clean Fit',
        details: 'Tubular Micro-Rib Crewneck, Fully Fashioned Shoulder Saddle',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Milk White', hex: '#FAF8F4' },
          { name: 'Dark Navy', hex: '#17212F' },
          { name: 'Slate Graphite', hex: '#3D454E' },
          { name: 'Terracotta Rust', hex: '#A85A48' },
        ],
      },
      {
        name: 'Heavy Cotton Corduroy Relaxed Overshirt',
        dept: 'Ladieswear',
        cat: 'Woven Shirts & Outerwear',
        fab: '100% Cotton 8-Wale Heavy Wale Corduroy (320 GSM)',
        fit: 'Oversized Boyfriend Fit',
        details: 'Point Collar, Two Oversized Flap Pockets, Tortoiseshell Buttons',
        sizes: 'XS - XXL',
        modelPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Warm Camel Cord', hex: '#B78C5E' },
          { name: 'Forest Green', hex: '#2C3E33' },
          { name: 'Washed Black', hex: '#26282B' },
          { name: 'Dusty Berry', hex: '#6A3746' },
        ],
      },
      {
        name: 'Double-Faced Wool Blend Robe Wrap Coat',
        dept: 'Ladieswear',
        cat: 'Outerwear',
        fab: '80% Recycled Wool, 20% Cashmere Blend Double-Faced (480 GSM)',
        fit: 'Flowing Relaxed Wrap Fit',
        details: 'Shawl Collar, Hand-Finished Seams, Matching Self-Tie Belt, Patch Pockets',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Highland Oat', hex: '#DED7C8' },
          { name: 'Midnight Charcoal', hex: '#22252A' },
          { name: 'Camel Classic', hex: '#9E7754' },
          { name: 'Deep Spruce', hex: '#25382E' },
        ],
      },
      {
        name: 'Compact Thermal Ribbed Mock-Neck Long-Sleeve',
        dept: 'Ladieswear',
        cat: 'Jersey & Knits',
        fab: '95% Organic Cotton, 5% Spandex Heavy 2x2 Rib (280 GSM)',
        fit: 'Clean Sculptural Fit',
        details: 'Clean Double-Layer Mock Neck, Extended Thumbhole Cuffs, Twin Needle Hem',
        sizes: 'XS - XL',
        modelPhoto: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        productPhoto: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
        fabricPhoto: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=600&q=80',
        hemPhoto: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
        colors: [
          { name: 'Ecru Chalk', hex: '#FAF7EE' },
          { name: 'Obsidian Black', hex: '#1C1D1F' },
          { name: 'Earthy Clay', hex: '#A86450' },
          { name: 'Sage Pine', hex: '#586754' },
        ],
      },
    ];

    // SELECT THE RIGHT CATALOG BASED ON USER PROMPT AND INPUTS
    let selectedSource: any[] = [];

    if (detectedDept === 'Menswear') {
      selectedSource = isWinter ? mensWinterCatalog : mensSummerCatalog;
    } else if (detectedDept === 'Ladieswear') {
      selectedSource = isWinter ? ladiesWinterCatalog : ladiesSummerCatalog;
    } else {
      // Both genders: Alternate
      const mensList = isWinter ? mensWinterCatalog : mensSummerCatalog;
      const ladiesList = isWinter ? ladiesWinterCatalog : ladiesSummerCatalog;
      selectedSource = [];
      for (let i = 0; i < 5; i++) {
        selectedSource.push(ladiesList[i % ladiesList.length]);
        selectedSource.push(mensList[i % mensList.length]);
      }
    }

    // Build the final product slides
    return selectedSource.slice(0, targetCount).map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const isEyeletPeplum = item.name.toLowerCase().includes('eyelet peplum');

      return {
        id: `slide-custom-${detectedSeason}-${num}-${Date.now()}`,
        styleCode: `STYLE ${num}`,
        badgeLabel: `Style ${num}`,
        styleNumber: `AGS-${detectedSeason}-${num}`,
        productName: item.name,
        fabrication: item.fab,
        fit: item.fit,
        details: item.details,
        sizeRange: item.sizes,
        season: detectedSeason,
        department: item.dept,
        category: item.cat,
        modelPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/model.jpg' : item.modelPhoto,
        productPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/product.jpg' : item.productPhoto,
        detailFabricPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/detail_fabric.jpg' : item.fabricPhoto,
        detailHemPhotoUrl: isEyeletPeplum ? '/assets/presentation/style1/detail_hem.jpg' : item.hemPhoto,
        colorOptions: item.colors,
      };
    });
  }
}

export const presentationSynthesisService = new PresentationSynthesisService();
