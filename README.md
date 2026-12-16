# StockSense AI 📈🤖

แอปมือถือ (iOS / Android) ภาษาไทย ที่ช่วย **มือใหม่ 100%** เข้าใจว่า "ข่าว" ทำให้ "ราคาหุ้น" ขยับอย่างไร
สร้างด้วย **Expo SDK 58 (React Native) + TypeScript + NativeWind (Tailwind CSS) + Expo Router**

> ⚠️ ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์

## เริ่มใช้งานใน 1 นาที

```bash
npm install
npx expo start
```

จากนั้นสแกน QR ด้วยแอป **Expo Go** บนมือถือ (หรือกด `a` = Android emulator, `i` = iOS simulator, `w` = เปิดในเบราว์เซอร์)
แอปเริ่มต้นด้วย **ข้อมูลจำลอง** จึงกดเล่นได้ครบทุกหน้าจอทันที ไม่ต้องตั้งค่าเซิร์ฟเวอร์

## ฟีเจอร์

| ฟีเจอร์ | อยู่ที่ไหน |
|---|---|
| สรุปข่าวเช้าแบบปัดการ์ด (Stories) “3 เรื่องต้องรู้วันนี้” + บอกภาพรวมดี/เสียต่อตลาด | `src/components/DailyBriefStories.tsx` |
| Watchlist + ป้ายอารมณ์หุ้น (กำลังขึ้นแรง / แกว่งตัวสูง / ซึมตัว ฯลฯ) | `src/components/StockRow.tsx`, `src/utils/mood.ts` |
| กราฟแตะลากดูราคาย้อนหลัง 1D/1W/1M/1Y + หมุดข่าว เขียว/แดง/เทา + Bottom Sheet | `src/components/PriceChart.tsx`, `src/components/BottomSheet.tsx` |
| การ์ด “ทำไมหุ้นถึงขยับ?” 4 บล็อก (เกิดอะไรขึ้น / ทิศทาง+ดาว / ลูกศรเหตุ→ผล / ข้อควรระวัง) | `src/components/CausalExplainerCard.tsx` |
| แจ้งเตือนอัจฉริยะ บอกสาเหตุทันที (หน้าจำลอง + ปุ่มทดลองส่ง) | `src/app/alerts.tsx` |
| โหมดมือใหม่: ศัพท์มีเส้นประ แตะแล้วเด้งคำอธิบาย + เปรียบเทียบชีวิตประจำวัน | `src/components/RichText.tsx`, `src/data/glossary.ts` |
| Dark / Light Mode, ปุ่มใหญ่ อ่านง่าย | `tailwind.config.js`, หน้า ตั้งค่า |
| หน้า Settings กรอก API Key (เก็บใน Keychain/Keystore) + ปุ่มทดสอบการเชื่อมต่อ | `src/app/settings.tsx` |

## โครงสร้างโปรเจกต์

```
src/
  app/                    # หน้าจอ (Expo Router)
    (tabs)/index.tsx      # หน้าหลัก
    (tabs)/explore.tsx    # ค้นหา
    (tabs)/news.tsx       # ฟีดข่าว
    (tabs)/learn.tsx      # โหมดมือใหม่
    stock/[symbol].tsx    # รายละเอียดหุ้น + กราฟ + หมุดข่าว
    alerts.tsx            # ตัวอย่างแจ้งเตือน
    settings.tsx          # ตั้งค่า + API Keys
  components/             # UI ที่ใช้ซ้ำ
  context/                # Settings, Glossary popup, useAsync
  data/                   # ข้อมูลจำลอง: หุ้น, ข่าว, ศัพท์, สรุปข่าวเช้า, แจ้งเตือน
  services/               # Service layer (แยกจาก UI)
    providers/finnhub.ts
    providers/alphaVantage.ts
    llm.ts                # Claude: อธิบายข่าว 4 บล็อก + สร้างสรุปข่าวเช้า
    mockRepository.ts     # ข้อมูลจำลอง (ออฟไลน์)
    liveRepository.ts     # ข้อมูลจริง + fallback เป็นข้อมูลจำลองเมื่อ API ล้ม
  utils/                  # สร้างกราฟจำลอง, จัดรูปแบบตัวเลข, อารมณ์หุ้น
```

### ข้อมูลจำลองผูกกับกราฟจริงอย่างไร
`src/utils/series.ts` สร้างกราฟแบบสุ่มที่ทำซ้ำได้ (seed ตามชื่อหุ้น) แล้ว **ใส่แรงกระโดดของราคา ณ เวลาที่ข่าวออก** ตามค่า `priceImpactPct` ของข่าวแต่ละชิ้นใน `src/data/news.ts` จากนั้นปรับให้ราคาปิดและ % เปลี่ยนแปลงแต่ละช่วงตรงกับ `src/data/stocks.ts` หมุดข่าวบนกราฟจึงอยู่ตรงจุดที่ราคาขยับจริงเสมอ
เพิ่มหุ้นหรือข่าวใหม่ได้โดยแก้ไฟล์ใน `src/data/` อย่างเดียว ใส่ `[[รหัสศัพท์|คำ]]` ในข้อความเพื่อให้คำนั้นแตะดูความหมายได้

## เชื่อม API จริง

1. เปิดแอป → ⚙️ ตั้งค่า → แหล่งข้อมูล → **API จริง**
2. เลือกผู้ให้บริการ **Finnhub** หรือ **Alpha Vantage** แล้วกรอก Key (สมัครฟรีได้ที่ [finnhub.io](https://finnhub.io/register) / [alphavantage.co](https://www.alphavantage.co/support/#api-key))
3. (ไม่บังคับ) กรอก **Claude API Key** จาก [platform.claude.com](https://platform.claude.com/settings/keys) เพื่อให้ AI สรุปข่าวจริงเป็น 4 บล็อกภาษาไทยและสร้าง “3 เรื่องต้องรู้วันนี้” ถ้าไม่ใส่ แอปจะใช้กฎอย่างง่ายแทน
4. กด **บันทึก** และ **ทดสอบ**

หมายเหตุ
- Finnhub แพ็กเกจฟรีได้ราคา/ข่าว/ค้นหา แต่กราฟย้อนหลังอาจต้องใช้แพ็กเกจเสียเงิน แอปจะใช้กราฟจำลองแทนเมื่อดึงไม่ได้
- Alpha Vantage แพ็กเกจฟรีจำกัดประมาณ 25 ครั้ง/วัน แอปมี cache ในหน่วยความจำ 5 นาที
- หุ้นไทยจะถูกส่งเป็น `SYMBOL.BK` (เช่น `PTT.BK`) ความครอบคลุมขึ้นกับผู้ให้บริการ
- โมเดลเริ่มต้นคือ `claude-opus-5-5` เปลี่ยนได้ในหน้า ตั้งค่า ใช้ Anthropic SDK (`@anthropic-ai/sdk`) พร้อม structured output และ server-side fallback

### ความปลอดภัยของ API Key
Key ถูกเก็บด้วย `expo-secure-store` (Keychain / Keystore) และเรียก API ตรงจากเครื่อง ซึ่งเหมาะกับการทดลองใช้ส่วนตัว
**ถ้าจะเผยแพร่แอปบน Store** ให้ย้ายการเรียก Finnhub/Alpha Vantage/Claude ไปไว้หลังเซิร์ฟเวอร์ของคุณเอง (เช่น Cloudflare Workers, Supabase Edge Functions หรือ Expo API Routes) แล้วให้ `liveRepository.ts` เรียกเซิร์ฟเวอร์นั้นแทน

### Push Notification จริง
หน้า แจ้งเตือน ตอนนี้เป็นหน้าจำลอง การส่งจริงต้องมีเซิร์ฟเวอร์ที่ติดตามราคา เมื่อราคาขยับเกินเกณฑ์ให้ดึงข่าวล่าสุด → ให้ Claude สรุปสาเหตุ 1 ประโยค → ส่งผ่าน Expo Push Service (`expo-notifications`) ซึ่งต้องใช้ development build

## คำสั่งที่ใช้บ่อย

```bash
npm run typecheck              # ตรวจ TypeScript
npx expo start --web           # พรีวิวบนเบราว์เซอร์
npx eas-cli@latest build -p android --profile preview   # สร้างไฟล์ APK ผ่าน EAS
```
