/**
 * Demo seed data. Every merchant, person and phone number here is FICTIONAL.
 * buildSeed(now) is pure and deterministic for a given `now`.
 */
import type { Allergen, AppData, Buyer, Category, Listing, Merchant, Order, ReviewTag, Storage } from './types';
import { DEFAULT_SETTINGS } from './types';
import { snap } from './orders';
import { priceAfterDiscount } from './pricing';
import { DAY, HOUR, MIN, atTime, mulberry32, round2 } from './util';

interface Tpl {
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  emoji: string;
  originalPrice: number;
  storage: Storage;
  allergens: Allergen[];
  kg: number;
  category?: Category;
}

const M = (
  id: string,
  name: string,
  nameAr: string,
  category: Category,
  description: string,
  descriptionAr: string,
  area: string,
  areaAr: string,
  distanceKm: number,
  logoEmoji: string,
  brandColor: string,
  phoneSuffix: string,
  status: Merchant['verification']['status'] = 'verified',
): Merchant => ({
  id,
  name,
  nameAr,
  category,
  description,
  descriptionAr,
  area,
  areaAr,
  distanceKm,
  address: `${area}, near campus`,
  addressAr: `${areaAr}، قرب الجامعة`,
  phone: `050 000 ${phoneSuffix}`,
  logoEmoji,
  brandColor,
  verification: {
    status,
    licenseNo: `DEMO-${id.toUpperCase().slice(2, 6)}-${phoneSuffix}`,
    lastInspection: '',
    checklist: { coldChain: true, labelling: true, handlerTraining: true, cleanPremises: status === 'verified' },
  },
  joinedAt: '',
});

export const SEED_MERCHANTS: Merchant[] = [
  M('m_crumb', 'Crumb & Co. Bakery', 'مخبز كرمب آند كو', 'bakery',
    'Neighbourhood bakery baking croissants, loaves and buns from 5 am.',
    'مخبز الحي، يخبز الكرواسون والخبز والكعك من الخامسة فجرًا.',
    'North Gate strip', 'شارع البوابة الشمالية', 0.6, '🥐', '#E2A04A', '0001'),
  M('m_qahwa', 'Qahwa Corner', 'ركن القهوة', 'cafe',
    'Specialty coffee bar with sandwiches and pastries for the study crowd.',
    'مقهى مختص يقدّم السندويشات والمعجنات لطلاب المذاكرة.',
    'Library Road', 'طريق المكتبة', 0.4, '☕', '#8A5A3B', '0002'),
  M('m_golden', 'Golden Loaf', 'الرغيف الذهبي', 'bakery',
    'Family bakery known for sourdough, samoli and date rolls.',
    'مخبز عائلي معروف بخبز العجين المخمّر والصامولي ولفائف التمر.',
    'Palm Street', 'شارع النخيل', 1.2, '🍞', '#C98A2B', '0003'),
  M('m_saj', 'Saj & Zaatar', 'صاج وزعتر', 'bakery',
    'Fresh manakish, fatayer and saj wraps off the griddle all day.',
    'مناقيش وفطائر ولفائف صاج طازجة طوال اليوم.',
    'Al Rawabi', 'الروابي', 0.9, '🫓', '#6E8B3D', '0004'),
  M('m_bowl', 'Daily Bowl', 'الوعاء اليومي', 'healthy',
    'Salads, grain bowls and cold-pressed juice made each morning.',
    'سلطات وأطباق حبوب وعصائر معصورة على البارد تُحضّر كل صباح.',
    'Sports Complex Road', 'طريق المجمع الرياضي', 1.6, '🥗', '#3E9C6B', '0005'),
  M('m_kabsa', 'Kabsa House', 'بيت الكبسة', 'meals',
    'Home-style rice dishes, grills and stews cooked fresh for lunch and dinner.',
    'أطباق أرز منزلية ومشويات ومرق تُطهى طازجة للغداء والعشاء.',
    'Al Rawabi', 'الروابي', 2.1, '🍛', '#B5532C', '0006'),
  M('m_sweet', 'Sweet Dates Patisserie', 'حلويات التمر الحلو', 'desserts',
    'Cakes, kunafa and date-based sweets, finished by hand.',
    'كيك وكنافة وحلويات بالتمر، تُزيَّن يدويًا.',
    'North Gate strip', 'شارع البوابة الشمالية', 1.0, '🍰', '#C2577A', '0007'),
  M('m_bean', 'Bean Lab', 'بين لاب', 'cafe',
    'New café opposite the engineering building: iced drinks and bakes.',
    'مقهى جديد مقابل مبنى الهندسة: مشروبات مثلجة ومخبوزات.',
    'Engineering Gate', 'بوابة الهندسة', 0.3, '🧋', '#4A6FA5', '0008', 'pending'),
];

const CATALOG: Record<string, Tpl[]> = {
  m_crumb: [
    { title: 'Butter croissant box (4)', titleAr: 'علبة كرواسون بالزبدة (٤)', description: "Four of today's all-butter croissants. Best warmed for 3 minutes.", descriptionAr: 'أربع قطع من كرواسون اليوم بالزبدة. الأفضل تسخينها ٣ دقائق.', emoji: '🥐', originalPrice: 24, storage: 'ambient', allergens: ['gluten', 'dairy', 'eggs'], kg: 0.32 },
    { title: 'Cinnamon bun pair', titleAr: 'زوج كعك القرفة', description: 'Two soft cinnamon buns with cream-cheese glaze.', descriptionAr: 'قطعتان من كعك القرفة الطري مع صوص الجبن الكريمي.', emoji: '🥯', originalPrice: 18, storage: 'ambient', allergens: ['gluten', 'dairy', 'eggs'], kg: 0.24 },
    { title: 'Bakery mix bag', titleAr: 'كيس تشكيلة المخبز', description: 'You choose this bag, not a surprise: 2 croissants, 1 pain au chocolat, 1 muffin.', descriptionAr: 'ليست مفاجأة: ٢ كرواسون، ١ بان أو شوكولا، ١ مافن.', emoji: '🧁', originalPrice: 30, storage: 'ambient', allergens: ['gluten', 'dairy', 'eggs', 'nuts'], kg: 0.4 },
  ],
  m_qahwa: [
    { title: 'Halloumi sandwich + iced latte', titleAr: 'ساندويتش حلومي + لاتيه مثلج', description: 'Grilled halloumi on ciabatta with a 12 oz iced latte.', descriptionAr: 'حلومي مشوي في خبز تشاباتا مع لاتيه مثلج ١٢ أونصة.', emoji: '🥪', originalPrice: 34, storage: 'chilled', allergens: ['gluten', 'dairy'], kg: 0.45, category: 'cafe' },
    { title: 'Banana bread slices (3)', titleAr: 'شرائح خبز الموز (٣)', description: 'Three thick slices of house banana bread with walnuts.', descriptionAr: 'ثلاث شرائح سميكة من خبز الموز المنزلي بالجوز.', emoji: '🍌', originalPrice: 21, storage: 'ambient', allergens: ['gluten', 'eggs', 'nuts'], kg: 0.3 },
  ],
  m_golden: [
    { title: 'Sourdough loaf', titleAr: 'رغيف عجين مخمّر', description: "One 750 g country sourdough from this morning's bake.", descriptionAr: 'رغيف ريفي ٧٥٠ غ من خبزة الصباح.', emoji: '🍞', originalPrice: 22, storage: 'ambient', allergens: ['gluten'], kg: 0.75 },
    { title: 'Samoli bag (6)', titleAr: 'كيس صامولي (٦)', description: 'Six soft samoli rolls, perfect for sandwiches.', descriptionAr: 'ستة أرغفة صامولي طرية، مثالية للسندويشات.', emoji: '🥖', originalPrice: 9, storage: 'ambient', allergens: ['gluten', 'sesame'], kg: 0.5 },
    { title: 'Date rolls tray', titleAr: 'صينية لفائف التمر', description: 'Eight date-filled rolls with sesame.', descriptionAr: 'ثماني لفائف محشوة بالتمر مع السمسم.', emoji: '🌴', originalPrice: 26, storage: 'ambient', allergens: ['gluten', 'sesame', 'dairy'], kg: 0.45, category: 'desserts' },
  ],
  m_saj: [
    { title: 'Zaatar & cheese manakish (2)', titleAr: 'منقوشة زعتر وجبنة (٢)', description: 'One zaatar, one akkawi cheese. Reheat in a pan.', descriptionAr: 'واحدة زعتر وواحدة جبنة عكاوي. تُسخَّن في المقلاة.', emoji: '🫓', originalPrice: 16, storage: 'hot', allergens: ['gluten', 'dairy', 'sesame'], kg: 0.4 },
    { title: 'Spinach fatayer box (6)', titleAr: 'علبة فطائر سبانخ (٦)', description: 'Six spinach and sumac fatayer.', descriptionAr: 'ست فطائر سبانخ بالسماق.', emoji: '🥟', originalPrice: 18, storage: 'ambient', allergens: ['gluten'], kg: 0.36, category: 'meals' },
  ],
  m_bowl: [
    { title: 'Chicken quinoa bowl', titleAr: 'طبق كينوا بالدجاج', description: 'Grilled chicken, quinoa, roasted veg and tahini dressing.', descriptionAr: 'دجاج مشوي وكينوا وخضار محمصة وصوص طحينة.', emoji: '🥗', originalPrice: 35, storage: 'chilled', allergens: ['sesame'], kg: 0.45 },
    { title: 'Cold-pressed juice duo', titleAr: 'عصيران معصوران على البارد', description: 'Two 300 ml juices: green and orange-carrot.', descriptionAr: 'عصيران ٣٠٠ مل: أخضر وبرتقال وجزر.', emoji: '🧃', originalPrice: 28, storage: 'chilled', allergens: [], kg: 0.6, category: 'grocery' },
    { title: 'Falafel salad box', titleAr: 'علبة سلطة فلافل', description: 'Falafel, greens, pickles and hummus.', descriptionAr: 'فلافل وخضار ومخللات وحمص.', emoji: '🧆', originalPrice: 27, storage: 'chilled', allergens: ['sesame', 'gluten'], kg: 0.42 },
  ],
  m_kabsa: [
    { title: 'Chicken kabsa plate', titleAr: 'صحن كبسة دجاج', description: 'Half chicken on spiced rice with daqoos sauce.', descriptionAr: 'نصف دجاجة على أرز متبّل مع دقوس.', emoji: '🍛', originalPrice: 32, storage: 'hot', allergens: [], kg: 0.7 },
    { title: 'Fish sayadieh portion', titleAr: 'صيادية سمك', description: 'Hamour fillet on caramelised-onion rice.', descriptionAr: 'فيليه هامور على أرز بالبصل المكرمل.', emoji: '🐟', originalPrice: 38, storage: 'hot', allergens: ['fish'], kg: 0.6 },
  ],
  m_sweet: [
    { title: 'Kunafa slice duo', titleAr: 'قطعتا كنافة', description: 'Two slices of cheese kunafa with syrup on the side.', descriptionAr: 'قطعتان من كنافة الجبن مع القطر جانبًا.', emoji: '🍯', originalPrice: 24, storage: 'ambient', allergens: ['gluten', 'dairy', 'nuts'], kg: 0.3 },
    { title: 'Date cake (whole, small)', titleAr: 'كيكة تمر صغيرة كاملة', description: 'Small whole date cake with toffee sauce, serves 4.', descriptionAr: 'كيكة تمر صغيرة كاملة مع صوص التوفي، تكفي ٤.', emoji: '🍰', originalPrice: 45, storage: 'chilled', allergens: ['gluten', 'dairy', 'eggs'], kg: 0.6 },
  ],
  m_bean: [
    { title: 'Iced spanish latte + cookie', titleAr: 'سبانش لاتيه مثلج + كوكيز', description: 'Iced spanish latte and a chocolate-chip cookie.', descriptionAr: 'سبانش لاتيه مثلج مع كوكيز بالشوكولاتة.', emoji: '🧋', originalPrice: 26, storage: 'chilled', allergens: ['dairy', 'gluten', 'eggs'], kg: 0.4 },
  ],
};

/** Today's listings: [merchantId, catalog index, start hh:mm, end hh:mm, discount, qty, qtyLeftOverride?, featured?] */
type Plan = [string, number, string, string, number, number, number?, boolean?];
const TODAY: Plan[] = [
  ['m_crumb', 0, '18:00', '19:30', 0.4, 6, undefined, true],
  ['m_crumb', 2, '20:30', '21:30', 0.5, 4],
  ['m_qahwa', 0, '17:45', '18:45', 0.35, 3],
  ['m_qahwa', 1, '21:00', '22:00', 0.4, 5],
  ['m_golden', 0, '19:00', '20:30', 0.45, 5],
  ['m_golden', 1, '19:00', '20:30', 0.3, 8],
  ['m_golden', 2, '21:30', '22:30', 0.5, 3],
  ['m_saj', 0, '18:15', '19:15', 0.3, 6],
  ['m_saj', 1, '22:00', '23:00', 0.55, 4],
  ['m_bowl', 0, '18:30', '20:00', 0.4, 4],
  ['m_bowl', 1, '18:30', '20:00', 0.3, 4, 0],
  ['m_bowl', 2, '20:00', '21:00', 0.45, 3],
  ['m_kabsa', 0, '21:30', '23:00', 0.4, 6],
  ['m_kabsa', 1, '21:30', '23:00', 0.35, 3],
  ['m_sweet', 0, '19:30', '21:00', 0.4, 5],
  ['m_sweet', 1, '20:00', '22:00', 0.6, 2],
  ['m_crumb', 1, '18:00', '19:30', 0.35, 4],
  ['m_bean', 0, '18:00', '19:00', 0.3, 5],
];

const BUYER_NAMES = ['Noura', 'Abdullah', 'Lama', 'Omar', 'Reem', 'Fahad', 'Hessa', 'Yousef', 'Dana', 'Khalid', 'Jana', 'Turki'];
export const SARA_ID = 'b_sara';

function hm(base: Date, s: string): Date {
  const [h, m] = s.split(':').map(Number);
  return atTime(base, h, m);
}

function makeListing(id: string, merchantId: string, t: Tpl, start: Date, end: Date, discount: number, qty: number, createdAt: Date, merchantCat: Category): Listing {
  return {
    id,
    merchantId,
    title: t.title,
    titleAr: t.titleAr,
    description: t.description,
    descriptionAr: t.descriptionAr,
    category: t.category ?? merchantCat,
    emoji: t.emoji,
    originalPrice: t.originalPrice,
    price: priceAfterDiscount(t.originalPrice, discount),
    quantityTotal: qty,
    quantityLeft: qty,
    pickupStart: start.toISOString(),
    pickupEnd: end.toISOString(),
    bestBefore: new Date(end.getTime() + (t.storage === 'chilled' ? 12 : t.storage === 'hot' ? 3 : 20) * HOUR).toISOString(),
    storage: t.storage,
    allergens: t.allergens,
    estWeightKg: t.kg,
    status: 'active',
    createdAt: createdAt.toISOString(),
  };
}

const TAGSETS: ReviewTag[][] = [['fresh', 'great_value'], ['as_described', 'easy_pickup'], ['fresh', 'friendly'], ['great_value'], ['easy_pickup', 'friendly', 'fresh']];
const COMMENTS = ['Still warm when I picked it up.', 'Exactly what the listing showed.', 'Quick pickup, friendly staff.', '', 'Great value for a student budget.'];

export function buildSeed(now: Date): AppData {
  const rnd = mulberry32(20261205);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const merchants: Merchant[] = SEED_MERCHANTS.map((m, i) => ({
    ...m,
    verification: {
      ...m.verification,
      lastInspection: new Date(now.getTime() - (20 + i * 9) * DAY).toISOString(),
      reviewedAt: m.verification.status === 'verified' ? new Date(now.getTime() - (40 + i) * DAY).toISOString() : undefined,
    },
    joinedAt: new Date(now.getTime() - (m.verification.status === 'pending' ? 1 : 45 + i * 3) * DAY).toISOString(),
  }));
  const catOf = (id: string) => merchants.find((m) => m.id === id)!.category;

  const buyers: Buyer[] = [
    { id: SARA_ID, name: 'Maryam', email: 'maryam@student.example', favorites: ['m_crumb', 'm_bowl'], createdAt: new Date(now.getTime() - 20 * DAY).toISOString() },
    ...BUYER_NAMES.map((name, i) => ({ id: `b_${i}`, name, favorites: [], synthetic: true, createdAt: new Date(now.getTime() - (10 + i) * DAY).toISOString() })),
  ];
  const synth = buyers.filter((b) => b.synthetic);

  const listings: Listing[] = [];
  const orders: Order[] = [];
  let codeN = 1100;
  const nextCode = () => String((codeN += 137) % 9000 + 1000);

  /* ---- History: last 7 days ---- */
  let saraCount = 0;
  for (let d = 7; d >= 1; d--) {
    const day = new Date(now.getTime() - d * DAY);
    for (const m of merchants) {
      if (m.verification.status !== 'verified') continue;
      const tpls = CATALOG[m.id];
      const n = 1 + Math.floor(rnd() * 2);
      for (let k = 0; k < n; k++) {
        const ti = Math.floor(rnd() * tpls.length);
        const startH = 18 + Math.floor(rnd() * 4);
        const start = atTime(day, startH, rnd() < 0.5 ? 0 : 30);
        const end = new Date(start.getTime() + (60 + Math.floor(rnd() * 3) * 30) * MIN);
        const qty = 3 + Math.floor(rnd() * 5);
        const disc = pick([0.3, 0.35, 0.4, 0.45, 0.5]);
        const l = makeListing(`l_h${d}_${m.id}_${k}`, m.id, tpls[ti], start, end, disc, qty, new Date(start.getTime() - 3 * HOUR), m.category);
        // Sell most of it.
        let left = qty;
        let first = true;
        while (left > 0 && (first || rnd() < 0.82)) {
          first = false;
          const q = Math.min(left, 1 + Math.floor(rnd() * 2));
          left -= q;
          const useSara = saraCount < 3 && d <= 6 && (m.id === 'm_crumb' || m.id === 'm_bowl' || m.id === 'm_saj') && rnd() < 0.5;
          const buyer = useSara ? buyers[0] : pick(synth);
          if (useSara) saraCount++;
          const created = new Date(start.getTime() - (30 + Math.floor(rnd() * 90)) * MIN);
          const noShow = !useSara && rnd() < 0.08;
          const at = new Date(start.getTime() + Math.floor(rnd() * 50) * MIN);
          const total = round2(l.price * q);
          const o: Order = {
            id: `o_h${d}_${m.id}_${k}_${left}`,
            code: nextCode(),
            buyerId: buyer.id,
            listingId: l.id,
            merchantId: m.id,
            quantity: q,
            unitPrice: l.price,
            unitOriginalPrice: l.originalPrice,
            total,
            commissionRate: DEFAULT_SETTINGS.commissionRate,
            paymentMethod: rnd() < 0.6 ? 'pay_at_pickup' : 'demo_card',
            status: noShow ? 'no_show' : 'collected',
            createdAt: created.toISOString(),
            readyAt: noShow ? undefined : new Date(start.getTime() - 5 * MIN).toISOString(),
            collectedAt: noShow ? undefined : at.toISOString(),
            snapshot: snap(l),
          };
          if (!noShow && (useSara || rnd() < 0.55)) {
            const i = Math.floor(rnd() * TAGSETS.length);
            o.review = {
              stars: (rnd() < 0.7 ? 5 : rnd() < 0.8 ? 4 : 3) as 3 | 4 | 5,
              tags: TAGSETS[i],
              comment: COMMENTS[i] || undefined,
              at: new Date(at.getTime() + 2 * HOUR).toISOString(),
            };
          }
          orders.push(o);
        }
        l.quantityLeft = left;
        listings.push(l);
      }
    }
  }

  /* ---- Today ---- */
  TODAY.forEach(([mid, ti, s, e, disc, qty, leftOverride, featured], i) => {
    const t = CATALOG[mid][ti];
    const start = hm(now, s);
    const end = hm(now, e);
    const l = makeListing(`l_t${i}`, mid, t, start, end, disc, qty, new Date(now.getTime() - (2 + i % 3) * HOUR), catOf(mid));
    if (featured) l.featuredUntil = end.toISOString();
    if (leftOverride !== undefined) l.quantityLeft = leftOverride;
    listings.push(l);
  });

  // Some of today's stock already reserved by synthetic buyers (fills the merchant queue).
  const reserveToday = (listingId: string, buyerIdx: number, q: number, ready = false) => {
    const l = listings.find((x) => x.id === listingId)!;
    const o: Order = {
      id: `o_today_${listingId}_${buyerIdx}`,
      code: nextCode(),
      buyerId: synth[buyerIdx].id,
      listingId,
      merchantId: l.merchantId,
      quantity: q,
      unitPrice: l.price,
      unitOriginalPrice: l.originalPrice,
      total: round2(l.price * q),
      commissionRate: DEFAULT_SETTINGS.commissionRate,
      paymentMethod: buyerIdx % 2 ? 'demo_card' : 'pay_at_pickup',
      status: ready ? 'ready' : 'reserved',
      createdAt: new Date(now.getTime() - (20 + buyerIdx * 7) * MIN).toISOString(),
      readyAt: ready ? new Date(now.getTime() - 5 * MIN).toISOString() : undefined,
      snapshot: snap(l),
    };
    if (l.quantityLeft >= q) l.quantityLeft -= q; // sold-out listing already at 0
    orders.push(o);
  };
  reserveToday('l_t0', 0, 2);
  reserveToday('l_t0', 3, 1, true);
  reserveToday('l_t16', 5, 1);
  reserveToday('l_t10', 1, 2);
  reserveToday('l_t10', 2, 2);
  reserveToday('l_t2', 4, 1);
  reserveToday('l_t9', 6, 1);

  const fees = listings
    .filter((l) => l.featuredUntil)
    .map((l) => ({ id: `f_${l.id}`, merchantId: l.merchantId, listingId: l.id, amount: DEFAULT_SETTINGS.featuredFeePerDay, at: l.createdAt }));
  // Featured history: a couple of past featured days.
  fees.push({ id: 'f_h1', merchantId: 'm_sweet', listingId: 'l_hist', amount: DEFAULT_SETTINGS.featuredFeePerDay, at: new Date(now.getTime() - 3 * DAY).toISOString() });
  fees.push({ id: 'f_h2', merchantId: 'm_golden', listingId: 'l_hist', amount: DEFAULT_SETTINGS.featuredFeePerDay, at: new Date(now.getTime() - 5 * DAY).toISOString() });

  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    merchants,
    listings,
    orders,
    buyers,
    notifications: [
      { id: 'n_welcome', to: { role: 'buyer', id: SARA_ID }, kind: 'new_listing_favorite', params: { merchant: 'Crumb & Co. Bakery', merchantAr: 'مخبز كرمب آند كو' }, link: '/offer/l_t0', at: new Date(now.getTime() - 2 * HOUR).toISOString(), read: false },
      { id: 'n_pending', to: { role: 'admin', id: 'admin' }, kind: 'merchant_pending', params: { merchant: 'Bean Lab', merchantAr: 'بين لاب' }, link: '/admin/merchants', at: new Date(now.getTime() - 22 * HOUR).toISOString(), read: false },
    ],
    fees,
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** The virtual time a fresh demo starts at: 17:30 today. */
export function demoStartTime(real: Date): Date {
  return atTime(real, 17, 30);
}
