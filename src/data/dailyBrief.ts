import type { DailyBrief, SmartAlert } from "@/types";

const thaiDate = new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

export const MOCK_DAILY_BRIEF: DailyBrief = {
  dateLabel: thaiDate,
  overall: "bullish",
  overallText: "ภาพรวมวันนี้ค่อนข้างบวก 🙂 ข่าวดอกเบี้ยช่วยหนุนตลาด แต่หุ้นรถไฟฟ้ายังโดนกดดัน",
  cards: [
    {
      id: "brief-1",
      emoji: "🏦",
      title: "Fed ส่งสัญญาณลดดอกเบี้ยต่อ",
      summary:
        "ธนาคารกลางสหรัฐฯ บอกว่าเงินเฟ้อเริ่มคุมได้ ปีหน้าอาจลดดอกเบี้ยอีก เงินกู้ถูกลง บริษัทต่าง ๆ มีต้นทุนลดลง",
      effect: "bullish",
      effectText: "ดีต่อตลาดหุ้นโดยรวม โดยเฉพาะหุ้นเทคโนโลยี",
      relatedSymbols: ["NVDA", "AAPL"],
    },
    {
      id: "brief-2",
      emoji: "🚗",
      title: "Tesla ลดราคารถในจีน",
      summary:
        "Tesla หั่นราคารถหลายรุ่นในจีนสูงสุด 8% เพื่อสู้คู่แข่ง นักลงทุนกังวลว่ากำไรต่อคันจะลดลง",
      effect: "bearish",
      effectText: "เสียต่อหุ้น TSLA และกลุ่มรถยนต์ไฟฟ้า",
      relatedSymbols: ["TSLA"],
    },
    {
      id: "brief-3",
      emoji: "✈️",
      title: "นักท่องเที่ยวไฮซีซันทำสถิติ",
      summary:
        "ผู้โดยสารสนามบินสุวรรณภูมิสูงสุดเป็นประวัติการณ์ บวกกับรัฐขยายฟรีวีซ่า ธุรกิจท่องเที่ยวไทยคึกคัก",
      effect: "bullish",
      effectText: "ดีต่อหุ้นท่องเที่ยวไทย เช่น AOT",
      relatedSymbols: ["AOT"],
    },
  ],
};

export const MOCK_ALERTS: SmartAlert[] = [
  {
    id: "al-1",
    symbol: "TSLA",
    changePct: -4.2,
    message:
      "หุ้น TSLA ปรับตัวลง -4.2% เนื่องจากมีข่าวประกาศลดราคารถยนต์ในจีน ทำให้นักลงทุนกังวลเรื่องกำไรต่อคัน",
    minutesAgo: 12,
    newsId: "tsla-1",
  },
  {
    id: "al-2",
    symbol: "DELTA",
    changePct: 5.8,
    message:
      "หุ้น DELTA พุ่งขึ้น +5.8% หลังมีรายงานว่าได้ออร์เดอร์ระบบจ่ายไฟสำหรับศูนย์ข้อมูล AI เพิ่ม นักลงทุนคาดยอดขายโตแรง",
    minutesAgo: 35,
    newsId: "delta-1",
  },
  {
    id: "al-3",
    symbol: "NVDA",
    changePct: 3.6,
    message:
      "หุ้น NVDA ปรับตัวขึ้น +3.6% เพราะบริษัทเทคยักษ์ใหญ่ประกาศเพิ่มงบสร้างศูนย์ข้อมูล AI ปีหน้า ซึ่งต้องใช้ชิปของ NVIDIA",
    minutesAgo: 58,
    newsId: "nvda-1",
  },
  {
    id: "al-4",
    symbol: "AOT",
    changePct: 2.1,
    message:
      "หุ้น AOT ขยับขึ้น +2.1% จากข่าวผู้โดยสารสุวรรณภูมิทำสถิติใหม่ช่วงไฮซีซัน รายได้สนามบินมีแนวโน้มเพิ่ม",
    minutesAgo: 95,
    newsId: "aot-1",
  },
  {
    id: "al-5",
    symbol: "PTT",
    changePct: -0.3,
    message:
      "หุ้น PTT ทรงตัว -0.3% แม้ราคาน้ำมันโลกอ่อนตัว เพราะธุรกิจปิโตรเคมีในเครือได้ประโยชน์จากต้นทุนที่ถูกลง ผลรวมจึงไม่แรง",
    minutesAgo: 140,
    newsId: "ptt-1",
  },
];
