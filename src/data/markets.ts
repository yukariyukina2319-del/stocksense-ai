import type { CausalExplanation, NewsItem, Region } from "@/types";
import { findMockStock } from "./stocks";

/**
 * World market overview, industry trends and regional news.
 * ALL numbers are SIMULATED for learning, shaped to look like a typical week.
 */

export const REGION_META: Record<Region, { label: string; flag: string }> = {
  th: { label: "ไทย", flag: "🇹🇭" },
  asia: { label: "เอเชีย", flag: "🌏" },
  europe: { label: "ยุโรป", flag: "🇪🇺" },
  us: { label: "อเมริกา", flag: "🇺🇸" },
  global: { label: "ทั่วโลก", flag: "🌐" },
};

export interface MarketIndex {
  id: string;
  region: Exclude<Region, "global">;
  country: string;
  flag: string;
  index: string;
  level: number;
  d1: number;
  m1: number;
  ytd: number;
  /** one line: why it moved recently */
  why: string;
  /** fund/ETF in the app that follows this market */
  fund?: string;
}

export const MARKETS: MarketIndex[] = [
  { id: "set", region: "th", country: "ไทย", flag: "🇹🇭", index: "SET", level: 1312, d1: 0.6, m1: 2.8, ytd: -6.5, why: "นักท่องเที่ยวกลับมาและหุ้นธนาคารปันผลสูงหนุน แต่เศรษฐกิจยังโตช้า", fund: "TDEX" },
  { id: "spx", region: "us", country: "สหรัฐฯ", flag: "🇺🇸", index: "S&P 500", level: 6820, d1: 0.4, m1: 1.9, ytd: 15.8, why: "กำไรบริษัทเทคยังโต และตลาดคาดว่า Fed จะลดดอกเบี้ยต่อ", fund: "VOO" },
  { id: "ndx", region: "us", country: "สหรัฐฯ", flag: "🇺🇸", index: "Nasdaq 100", level: 25480, d1: 0.9, m1: 3.1, ytd: 21.4, why: "หุ้น AI และชิปนำตลาด", fund: "QQQ" },
  { id: "dji", region: "us", country: "สหรัฐฯ", flag: "🇺🇸", index: "Dow Jones", level: 47950, d1: -0.2, m1: 0.8, ytd: 11.2, why: "หุ้นอุตสาหกรรมและสุขภาพทรงตัว" },
  { id: "n225", region: "asia", country: "ญี่ปุ่น", flag: "🇯🇵", index: "Nikkei 225", level: 50120, d1: 1.2, m1: 4.6, ytd: 25.1, why: "เงินเยนอ่อนช่วยผู้ส่งออก และบริษัทญี่ปุ่นซื้อหุ้นคืนมากขึ้น", fund: "EWJ" },
  { id: "hsi", region: "asia", country: "ฮ่องกง", flag: "🇭🇰", index: "Hang Seng", level: 25200, d1: -1.4, m1: -3.2, ytd: 24.0, why: "ตัวเลขเศรษฐกิจจีนอ่อนแอ นักลงทุนขายทำกำไรหลังขึ้นมาแรงทั้งปี" },
  { id: "csi", region: "asia", country: "จีน", flag: "🇨🇳", index: "CSI 300", level: 4480, d1: -0.8, m1: -2.1, ytd: 13.5, why: "ภาคอสังหาฯ จีนยังไม่ฟื้น แม้รัฐบาลออกมาตรการกระตุ้น" },
  { id: "kospi", region: "asia", country: "เกาหลีใต้", flag: "🇰🇷", index: "KOSPI", level: 3980, d1: 1.6, m1: 5.4, ytd: 58.0, why: "ความต้องการชิปหน่วยความจำสำหรับ AI พุ่งสูง" },
  { id: "twse", region: "asia", country: "ไต้หวัน", flag: "🇹🇼", index: "TAIEX", level: 27400, d1: 1.1, m1: 3.9, ytd: 19.0, why: "TSMC รับออร์เดอร์ชิป AI เต็มกำลังผลิต" },
  { id: "nifty", region: "asia", country: "อินเดีย", flag: "🇮🇳", index: "Nifty 50", level: 25950, d1: -0.3, m1: 0.6, ytd: 9.8, why: "เศรษฐกิจโตดีแต่ราคาหุ้นแพงแล้ว ต่างชาติชะลอการซื้อ", fund: "INDA" },
  { id: "vn", region: "asia", country: "เวียดนาม", flag: "🇻🇳", index: "VN-Index", level: 1690, d1: 0.7, m1: 2.2, ytd: 32.0, why: "การส่งออกและการลงทุนจากต่างชาติเติบโต" },
  { id: "stoxx", region: "europe", country: "ยุโรป", flag: "🇪🇺", index: "STOXX 600", level: 575, d1: -0.5, m1: -1.2, ytd: 13.0, why: "เศรษฐกิจเยอรมนีชะลอ และหุ้นรถยนต์โดนกดดันจากรถไฟฟ้าจีน", fund: "VGK" },
  { id: "dax", region: "europe", country: "เยอรมนี", flag: "🇩🇪", index: "DAX", level: 24050, d1: -0.7, m1: -1.8, ytd: 20.5, why: "ภาคอุตสาหกรรมยังอ่อนแอ แต่หุ้นกลาโหมขึ้นต่อ" },
  { id: "ftse", region: "europe", country: "อังกฤษ", flag: "🇬🇧", index: "FTSE 100", level: 9720, d1: 0.2, m1: 0.9, ytd: 18.6, why: "หุ้นธนาคารและพลังงานปันผลสูงช่วยพยุง" },
  { id: "cac", region: "europe", country: "ฝรั่งเศส", flag: "🇫🇷", index: "CAC 40", level: 8010, d1: -0.4, m1: -0.9, ytd: 8.4, why: "ความไม่แน่นอนทางการเมืองและหุ้นสินค้าหรูชะลอ" },
];

export type Trend = "up" | "down";

export interface SectorTrend {
  id: string;
  name: string;
  trend: Trend;
  /** 1–3: how strong */
  strength: number;
  why: string;
  /** rule of thumb on timing for beginners */
  howToAct: string;
  examples: string[];
}

export const SECTORS: SectorTrend[] = [
  { id: "ai", name: "ชิปและ AI", trend: "up", strength: 3, why: "บริษัทใหญ่ทั่วโลกยังเพิ่มงบสร้างศูนย์ข้อมูล AI", howToAct: "ขาขึ้นแต่ราคาแพง ทยอยซื้อวันที่ตลาดย่อ ไม่ไล่ซื้อวันที่ขึ้นแรง และไม่ถือเกิน 35%", examples: ["NVDA", "TSM", "AVGO", "QQQ"] },
  { id: "power", name: "ไฟฟ้าและโรงไฟฟ้า", trend: "up", strength: 2, why: "ศูนย์ข้อมูล AI ใช้ไฟมาก ความต้องการไฟฟ้าทั่วโลกโต", howToAct: "รายได้มั่นคง ทยอยซื้อได้สม่ำเสมอ เหมาะคนชอบปันผล", examples: ["GULF", "NEE", "RATCH", "GPSC"] },
  { id: "cyber", name: "ความปลอดภัยไซเบอร์", trend: "up", strength: 2, why: "บริษัทและรัฐบาลต้องใช้จ่ายป้องกันการโจมตีมากขึ้นทุกปี", howToAct: "ราคาแกว่งแรง แบ่งซื้อเป็นงวดเล็ก ๆ", examples: ["CRWD", "PANW"] },
  { id: "health", name: "โรงพยาบาลไทย", trend: "up", strength: 1, why: "ชาวต่างชาติเข้ามารักษาตัวในไทยมากขึ้น (Medical Tourism)", howToAct: "ทยอยสะสมตอนราคาใกล้แนวรับ", examples: ["BDMS", "BH", "BCH"] },
  { id: "gold", name: "ทองคำ", trend: "up", strength: 2, why: "ธนาคารกลางหลายประเทศซื้อทองเก็บ และดอกเบี้ยมีแนวโน้มลดลง", howToAct: "ใช้เป็นตัวกันความเสี่ยงไม่เกิน 10–15% ของพอร์ต ไม่ควรไล่ซื้อตอนขึ้นแรง", examples: ["GLD", "IAU"] },
  { id: "tourism", name: "ท่องเที่ยวไทย", trend: "up", strength: 1, why: "จำนวนนักท่องเที่ยวต่างชาติฟื้นตัวช่วงไฮซีซั่น", howToAct: "เป็นหุ้นตามฤดูกาล มักขึ้นก่อนไฮซีซั่นและอ่อนตัวหลังจบ ขายทำกำไรบางส่วนเมื่อถึงแนวต้าน", examples: ["AOT", "MINT", "CENTEL", "ERW"] },
  { id: "ev", name: "รถยนต์ไฟฟ้า", trend: "down", strength: 2, why: "สงครามราคาในจีน ทำให้กำไรต่อคันลดลงทั้งอุตสาหกรรม", howToAct: "ยังไม่ต้องซื้อเพิ่ม ถ้าถืออยู่และราคาเด้งขึ้นแนวต้าน พิจารณาลดน้ำหนัก", examples: ["TSLA", "EA"] },
  { id: "petchem", name: "ปิโตรเคมี", trend: "down", strength: 3, why: "จีนผลิตเม็ดพลาสติกล้นตลาด ส่วนต่างราคาสินค้าต่ำมาก", howToAct: "รอสัญญาณฟื้นก่อน เช่น ส่วนต่างราคาสินค้าเริ่มกว้างขึ้น 2 ไตรมาสติด", examples: ["PTTGC", "IRPC", "IVL"] },
  { id: "thprop", name: "อสังหาฯ ที่อยู่อาศัยไทย", trend: "down", strength: 2, why: "ธนาคารเข้มงวดสินเชื่อบ้าน ยอดขายบ้านและคอนโดลดลง", howToAct: "ปันผลสูงแต่ราคาลงต่อเนื่อง อย่าซื้อเพราะปันผลอย่างเดียว", examples: ["LH", "AP", "SPALI", "SIRI"] },
  { id: "oil", name: "น้ำมันและโรงกลั่น", trend: "down", strength: 1, why: "อุปทานน้ำมันโลกล้น ราคาน้ำมันอ่อนตัว", howToAct: "ถ้าถืออยู่ให้ถือรับปันผลได้ แต่ยังไม่ต้องซื้อเพิ่ม", examples: ["PTTEP", "TOP", "XOM"] },
  { id: "euauto", name: "รถยนต์ยุโรป", trend: "down", strength: 2, why: "ยอดขายในจีนลดลงเพราะรถไฟฟ้าจีนราคาถูกกว่า", howToAct: "หลีกเลี่ยงก่อน ถ้าอยากลงทุนยุโรปใช้กองทุนรวมทั้งภูมิภาคแทน", examples: ["VGK"] },
];

// ───────────── regional news ─────────────
const NOW = Date.now();
const H = 60 * 60 * 1000;
function rn(id: string, region: Region, hoursAgo: number, headline: string, source: string, e: CausalExplanation, symbols: string[] = []): NewsItem {
  return { id, region, symbols, headline, source, publishedAt: NOW - hoursAgo * H, priceImpactPct: 0, explanation: e };
}

export const REGIONAL_NEWS: NewsItem[] = [
  rn("th-1", "th", 3, "กระทรวงการท่องเที่ยวเผย นักท่องเที่ยวต่างชาติเดือนนี้สูงสุดในรอบปี", "กรุงเทพธุรกิจ (จำลอง)", { whatHappened: "นักท่องเที่ยวต่างชาติเข้าไทยเดือนนี้มากที่สุดของปี โดยเฉพาะจากจีน อินเดีย และยุโรป", sentiment: "bullish", strength: 3, whyChain: ["ข่าว: นักท่องเที่ยวมากขึ้น", "โรงแรม สนามบิน ร้านค้า มีรายได้เพิ่ม", "นักลงทุนคาดกำไรกลุ่มท่องเที่ยวดีขึ้น", "หุ้นท่องเที่ยวและ SET ปรับขึ้น"], beginnerWatchout: "ท่องเที่ยวเป็นธุรกิจตามฤดูกาล ช่วงโลว์ซีซั่นตัวเลขมักลดลงอีก" }, ["AOT", "MINT"]),
  rn("th-2", "th", 20, "กนง. คงดอกเบี้ยนโยบาย ส่งสัญญาณพร้อมลดถ้าเศรษฐกิจชะลอ", "ประชาชาติธุรกิจ (จำลอง)", { whatHappened: "คณะกรรมการนโยบายการเงินของไทยคงอัตราดอกเบี้ยไว้ แต่บอกว่าพร้อมลดถ้าเศรษฐกิจอ่อนแอกว่าคาด", sentiment: "neutral", strength: 2, whyChain: ["ข่าว: ดอกเบี้ยยังไม่เปลี่ยน", "ธนาคารยังได้ส่วนต่างดอกเบี้ยเท่าเดิม", "แต่ถ้าลดในอนาคต พันธบัตรจะราคาขึ้น", "ตลาดตอบรับแบบกลาง ๆ"], beginnerWatchout: "ดอกเบี้ยลง = ราคาพันธบัตรขึ้น แต่ดอกเบี้ยเงินฝากจะลดลงด้วย" }),
  rn("th-3", "th", 44, "ยอดโอนบ้านไตรมาสล่าสุดลดลง ธนาคารเข้มปล่อยกู้", "ฐานเศรษฐกิจ (จำลอง)", { whatHappened: "ยอดโอนกรรมสิทธิ์ที่อยู่อาศัยลดลงต่อเนื่อง เพราะธนาคารปฏิเสธสินเชื่อมากขึ้น", sentiment: "bearish", strength: 3, whyChain: ["ข่าว: คนกู้ซื้อบ้านไม่ผ่านมากขึ้น", "ยอดขายของบริษัทอสังหาฯ ลดลง", "กำไรมีแนวโน้มลด", "หุ้นอสังหาฯ ถูกขาย"], beginnerWatchout: "ปันผลสูงอาจลดลงได้ถ้ากำไรลด อย่าดูแค่ตัวเลขปันผลย้อนหลัง" }, ["LH", "SPALI"]),
  rn("asia-1", "asia", 5, "หุ้นเกาหลีพุ่ง หลังผู้ผลิตชิปหน่วยความจำรายงานยอดขายทุบสถิติ", "Nikkei Asia (จำลอง)", { whatHappened: "บริษัทชิปหน่วยความจำรายใหญ่ของเกาหลีรายงานยอดขายสูงสุดเป็นประวัติการณ์ จากความต้องการชิปสำหรับ AI", sentiment: "bullish", strength: 4, whyChain: ["ข่าว: ยอดขายชิปหน่วยความจำทุบสถิติ", "AI ต้องใช้หน่วยความจำมหาศาล", "นักลงทุนต่างชาติซื้อหุ้นเกาหลีเพิ่ม", "ดัชนี KOSPI ขึ้นแรง"], beginnerWatchout: "อุตสาหกรรมชิปเป็นวัฏจักร ช่วงที่ขายดีมาก ๆ มักตามด้วยช่วงสินค้าล้นตลาด" }, ["MU"]),
  rn("asia-2", "asia", 9, "ตัวเลขยอดค้าปลีกจีนต่ำกว่าคาด หุ้นฮ่องกงร่วง", "SCMP (จำลอง)", { whatHappened: "ยอดค้าปลีกของจีนโตน้อยกว่าที่นักวิเคราะห์คาด แสดงว่าคนจีนยังไม่กล้าใช้เงิน", sentiment: "bearish", strength: 3, whyChain: ["ข่าว: คนจีนใช้จ่ายน้อยลง", "บริษัทจีนขายของได้น้อย", "นักลงทุนกังวลเศรษฐกิจจีน", "ดัชนี Hang Seng และ CSI 300 ร่วง"], beginnerWatchout: "จีนเป็นลูกค้ารายใหญ่ของไทย ข่าวเศรษฐกิจจีนจึงกระทบหุ้นส่งออกและท่องเที่ยวไทยด้วย" }),
  rn("asia-3", "asia", 30, "เงินเยนอ่อนค่าต่อ หนุนหุ้นส่งออกญี่ปุ่น", "Bloomberg (จำลอง)", { whatHappened: "เงินเยนอ่อนค่าลงเมื่อเทียบกับดอลลาร์ ทำให้บริษัทญี่ปุ่นที่ขายของต่างประเทศได้เงินเยนมากขึ้น", sentiment: "bullish", strength: 2, whyChain: ["ข่าว: เยนอ่อน", "ขายของต่างประเทศ 1 ดอลลาร์ แลกเป็นเยนได้มากขึ้น", "กำไรของผู้ส่งออกญี่ปุ่นเพิ่ม", "ดัชนี Nikkei ขึ้น"], beginnerWatchout: "ถ้าซื้อกองทุนหุ้นญี่ปุ่นโดยไม่ป้องกันค่าเงิน เยนอ่อนจะทำให้ผลตอบแทนในรูปเงินบาทลดลง" }, ["EWJ"]),
  rn("asia-4", "asia", 60, "อินเดียเศรษฐกิจโต 7% แต่ต่างชาติขายหุ้นเพราะราคาแพง", "Economic Times (จำลอง)", { whatHappened: "GDP อินเดียโตสูงสุดในกลุ่มประเทศใหญ่ แต่ P/E ตลาดสูงกว่าค่าเฉลี่ยมาก นักลงทุนต่างชาติจึงขายทำกำไร", sentiment: "neutral", strength: 2, whyChain: ["ข่าว: เศรษฐกิจดี แต่หุ้นแพง", "นักลงทุนบางส่วนขายทำกำไร", "บางส่วนรอซื้อเมื่อย่อ", "ดัชนีแกว่งตัวแคบ"], beginnerWatchout: "ประเทศที่เศรษฐกิจโตดี ไม่ได้แปลว่าหุ้นจะขึ้นเสมอ ถ้าราคาสะท้อนข่าวดีไปแล้ว" }, ["INDA"]),
  rn("eu-1", "europe", 6, "ธนาคารกลางยุโรปลดดอกเบี้ย 0.25% หวังพยุงเศรษฐกิจ", "Financial Times (จำลอง)", { whatHappened: "ECB ลดดอกเบี้ยลงอีก 0.25% เพราะเศรษฐกิจยุโรปโตช้าและเงินเฟ้อลดลงแล้ว", sentiment: "bullish", strength: 2, whyChain: ["ข่าว: ดอกเบี้ยยุโรปลดลง", "บริษัทกู้เงินถูกลง", "พันธบัตรยุโรปราคาขึ้น", "หุ้นยุโรปบางกลุ่มฟื้นตัว"], beginnerWatchout: "การลดดอกเบี้ยเพราะเศรษฐกิจแย่ อาจไม่ใช่ข่าวดีระยะยาวเสมอไป" }, ["VGK"]),
  rn("eu-2", "europe", 26, "ยอดขายรถยนต์ยุโรปในจีนลดลง หุ้นรถยนต์เยอรมนีร่วง", "Reuters (จำลอง)", { whatHappened: "ผู้ผลิตรถยนต์เยอรมนีรายงานยอดขายในจีนลดลงเป็นไตรมาสที่ 4 ติดต่อกัน", sentiment: "bearish", strength: 3, whyChain: ["ข่าว: รถยุโรปขายในจีนได้น้อยลง", "คนจีนหันไปซื้อรถไฟฟ้าแบรนด์จีนที่ถูกกว่า", "กำไรผู้ผลิตรถยุโรปลด", "ดัชนี DAX ถูกกดดัน"], beginnerWatchout: "อุตสาหกรรมที่โดนเปลี่ยนเทคโนโลยี (Disruption) อาจลงยาวหลายปี ราคาถูกไม่ได้แปลว่าคุ้ม" }),
  rn("eu-3", "europe", 50, "หุ้นกลาโหมยุโรปขึ้นต่อ หลังหลายประเทศเพิ่มงบทหาร", "Handelsblatt (จำลอง)", { whatHappened: "หลายประเทศในยุโรปประกาศเพิ่มงบประมาณกลาโหมในปีหน้า", sentiment: "bullish", strength: 2, whyChain: ["ข่าว: งบทหารเพิ่ม", "ผู้ผลิตอาวุธได้คำสั่งซื้อมากขึ้น", "กำไรอนาคตสูงขึ้น", "หุ้นกลาโหมขึ้น"], beginnerWatchout: "หุ้นที่ขึ้นเพราะเหตุการณ์ อาจลงเร็วเมื่อสถานการณ์คลี่คลาย" }),
  rn("us-1", "us", 4, "เงินเฟ้อสหรัฐฯ ชะลอลง ตลาดคาด Fed ลดดอกเบี้ยรอบหน้า", "CNBC (จำลอง)", { whatHappened: "ดัชนีราคาผู้บริโภคสหรัฐฯ เพิ่มขึ้นน้อยกว่าที่คาด", sentiment: "bullish", strength: 3, whyChain: ["ข่าว: เงินเฟ้อต่ำกว่าคาด", "Fed มีเหตุผลลดดอกเบี้ย", "ต้นทุนเงินถูกลง หุ้นเติบโตได้ประโยชน์", "S&P 500 และ Nasdaq ขึ้น"], beginnerWatchout: "ตลาดมักขึ้นไปล่วงหน้าก่อน Fed ลดจริง ถ้า Fed ไม่ลดตามคาด ตลาดอาจย่อตัวแรง" }, ["VOO", "QQQ"]),
  rn("us-2", "us", 28, "ผลตอบแทนพันธบัตรสหรัฐฯ 10 ปีลดลง ราคากองทุนพันธบัตรขึ้น", "WSJ (จำลอง)", { whatHappened: "อัตราผลตอบแทนพันธบัตรรัฐบาลสหรัฐฯ อายุ 10 ปีลดลงต่ำสุดในรอบ 3 เดือน", sentiment: "bullish", strength: 2, whyChain: ["ข่าว: Yield ลดลง", "พันธบัตรเก่าที่จ่ายดอกเบี้ยสูงกว่ามีค่ามากขึ้น", "ราคาพันธบัตรขึ้น", "กองทุน TLT, IEF, BND ราคาขึ้น"], beginnerWatchout: "พันธบัตรอายุยาว (เช่น TLT) ราคาแกว่งแรงกว่าอายุสั้นมาก" }, ["TLT", "BND"]),
  rn("gl-1", "global", 8, "ราคาทองคำทำสถิติใหม่ ธนาคารกลางทั่วโลกซื้อสะสม", "Kitco (จำลอง)", { whatHappened: "ราคาทองคำโลกขึ้นทำจุดสูงสุดใหม่ ธนาคารกลางหลายประเทศเพิ่มทองคำในทุนสำรอง", sentiment: "bullish", strength: 3, whyChain: ["ข่าว: ธนาคารกลางซื้อทองต่อเนื่อง", "ความต้องการทองสูงกว่าที่ผลิตได้", "ราคาทองขึ้น", "กองทุนทองคำ GLD ขึ้น"], beginnerWatchout: "ทองไม่มีดอกเบี้ยหรือปันผล ซื้อตอนทำจุดสูงสุดใหม่เสี่ยงได้ราคาแพง ควรทยอยซื้อ" }, ["GLD"]),
  rn("gl-2", "global", 36, "ราคาน้ำมันดิบลดลง โอเปกพลัสเพิ่มกำลังผลิต", "Reuters (จำลอง)", { whatHappened: "กลุ่มประเทศผู้ผลิตน้ำมันตกลงเพิ่มกำลังผลิต ขณะที่ความต้องการน้ำมันโลกโตช้า", sentiment: "bearish", strength: 2, whyChain: ["ข่าว: น้ำมันในตลาดมากขึ้น", "ราคาน้ำมันลดลง", "บริษัทพลังงานมีกำไรน้อยลง", "หุ้นน้ำมันทั่วโลกอ่อนตัว"], beginnerWatchout: "น้ำมันถูกเป็นข่าวดีกับสายการบินและคนใช้รถ แต่เป็นข่าวร้ายกับบริษัทน้ำมัน" }, ["PTTEP", "XOM"]),
  rn("gl-3", "global", 72, "IMF คาดเศรษฐกิจโลกปีหน้าโต 3% เตือนความเสี่ยงสงครามการค้า", "IMF (จำลอง)", { whatHappened: "IMF คงคาดการณ์เศรษฐกิจโลกโตราว 3% แต่เตือนว่ากำแพงภาษีระหว่างประเทศอาจทำให้โตช้าลง", sentiment: "neutral", strength: 2, whyChain: ["ข่าว: เศรษฐกิจโลกโตปานกลาง", "มีความเสี่ยงเรื่องภาษีการค้า", "นักลงทุนกระจายการลงทุนมากขึ้น", "ตลาดแกว่งในกรอบ"], beginnerWatchout: "ในช่วงที่ไม่แน่นอน การกระจายลงทุนหลายประเทศช่วยลดความเสี่ยงได้" }, ["VT"]),
];

export function regionOf(n: NewsItem): Region {
  if (n.region) return n.region;
  if (!n.symbols.length) return "global";
  return findMockStock(n.symbols[0])?.market === "TH" ? "th" : "us";
}

export function regionSummary(region?: Exclude<Region, "global">) {
  const list = region ? MARKETS.filter((m) => m.region === region) : MARKETS;
  const sorted = [...list].sort((a, b) => b.m1 - a.m1);
  return { list, best: sorted[0], worst: sorted[sorted.length - 1] };
}
