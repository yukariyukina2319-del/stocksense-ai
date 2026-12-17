import type { StockProfile } from "@/types";

/**
 * 200 more well-known, large and easy-to-trade instruments so the app covers a whole portfolio.
 * Prices, yields and moves are APPROXIMATE / SIMULATED for learning. They are a starting list
 * to study, not recommendations.
 */

export type UniverseClass = "thaiEquity" | "globalEquity" | "bond" | "gold";

const SECTOR_ABOUT: Record<string, string> = {
  "เทคโนโลยี": "บริษัทเทคโนโลยีขนาดใหญ่ รายได้มาจากซอฟต์แวร์ คลาวด์ หรืออุปกรณ์ที่คนใช้ทุกวัน",
  "ชิปและ AI": "ผลิตหรือออกแบบชิปที่ใช้ในคอมพิวเตอร์ มือถือ และระบบ AI",
  "อินเทอร์เน็ต": "แพลตฟอร์มออนไลน์ รายได้จากโฆษณา ค่าสมาชิก หรือค่าธรรมเนียม",
  "ไซเบอร์ซีเคียวริตี้": "ขายระบบป้องกันการโจมตีทางไซเบอร์ให้บริษัทและรัฐบาล",
  "ธนาคาร": "รับฝากเงินและปล่อยกู้ กำไรขึ้นกับดอกเบี้ยและหนี้เสีย",
  "การเงิน": "บริการการเงิน เช่น บัตรเครดิต ชำระเงิน สินเชื่อ หรือบริหารเงินลงทุน",
  "สุขภาพ": "ยา อุปกรณ์การแพทย์ หรือโรงพยาบาล ความต้องการค่อนข้างมั่นคงแม้เศรษฐกิจไม่ดี",
  "สินค้าอุปโภคบริโภค": "ขายของที่คนใช้ทุกวัน ยอดขายมั่นคง มักจ่ายปันผลสม่ำเสมอ",
  "ค้าปลีก": "ร้านค้าและห้าง ยอดขายขึ้นกับกำลังซื้อของผู้บริโภค",
  "พลังงาน": "น้ำมัน ก๊าซ หรือโรงกลั่น กำไรขยับตามราคาน้ำมันโลก",
  "ไฟฟ้า/สาธารณูปโภค": "ผลิตและขายไฟฟ้า รายได้ค่อนข้างแน่นอนจากสัญญาระยะยาว",
  "อุตสาหกรรม": "เครื่องจักร การบิน ขนส่ง หรือก่อสร้าง ขึ้นลงตามวัฏจักรเศรษฐกิจ",
  "สื่อสาร": "เครือข่ายมือถือและอินเทอร์เน็ต รายได้รายเดือนสม่ำเสมอ",
  "บันเทิง": "ภาพยนตร์ สตรีมมิง เพลง หรือสวนสนุก",
  "อสังหาริมทรัพย์": "พัฒนาบ้าน คอนโด นิคมอุตสาหกรรม หรือให้เช่าพื้นที่",
  "ท่องเที่ยว": "โรงแรม สายการบิน หรือแพลตฟอร์มจองที่พัก ขึ้นกับจำนวนนักท่องเที่ยว",
  "อาหาร": "ผลิตอาหารและเครื่องดื่ม ส่งขายทั้งในและต่างประเทศ",
  "ปิโตรเคมี/วัสดุ": "ผลิตเม็ดพลาสติก ปูนซีเมนต์ บรรจุภัณฑ์ ขึ้นลงตามวัฏจักร",
  "ขนส่ง": "รถไฟฟ้า ทางด่วน หรือโลจิสติกส์",
  "ประกัน": "รับประกันชีวิตหรือวินาศภัย กำไรขึ้นกับการลงทุนและการเคลมประกัน",
  "อิเล็กทรอนิกส์": "ผลิตชิ้นส่วนอิเล็กทรอนิกส์ส่งออก เช่น แผงวงจรในรถยนต์",
  "ETF หุ้น": "กองทุนที่ซื้อขายเหมือนหุ้น ถือหุ้นหลายร้อยตัวในตัวเดียว กระจายความเสี่ยงอัตโนมัติ",
  "ETF ตราสารหนี้": "กองทุนที่ซื้อขายเหมือนหุ้น ถือพันธบัตร/หุ้นกู้จำนวนมาก ได้ดอกเบี้ยเป็นเงินปันผล",
  "ETF ทองคำ": "กองทุนที่ราคาวิ่งตามราคาทองคำโลก ไม่ต้องเก็บทองจริง",
};

// symbol | English name | Thai name | sector | price | P/E | dividend % | daily volatility | emoji
const US = `MSFT|Microsoft|ไมโครซอฟท์|เทคโนโลยี|478|35|0.7|1.4|🪟
GOOGL|Alphabet (Google)|อัลฟาเบท (กูเกิล)|อินเทอร์เน็ต|238|24|0.4|1.7|🔎
AMZN|Amazon|อเมซอน|อินเทอร์เน็ต|226|36|0|1.8|📦
META|Meta Platforms|เมตา (เฟซบุ๊ก)|อินเทอร์เน็ต|712|27|0.3|2.1|👥
AVGO|Broadcom|บรอดคอม|ชิปและ AI|338|38|0.7|2.4|🔌
BRK.B|Berkshire Hathaway|เบิร์กเชียร์ ฮาธาเวย์|การเงิน|492|22|0|0.9|🏦
JPM|JPMorgan Chase|เจพีมอร์แกน|ธนาคาร|298|15|1.9|1.3|🏛️
V|Visa|วีซ่า|การเงิน|346|31|0.7|1.1|💳
MA|Mastercard|มาสเตอร์การ์ด|การเงิน|572|36|0.5|1.1|💳
LLY|Eli Lilly|อีไล ลิลลี่|สุขภาพ|812|52|0.7|2|💊
UNH|UnitedHealth|ยูไนเต็ดเฮลท์|สุขภาพ|318|14|2.7|2|🩺
JNJ|Johnson & Johnson|จอห์นสันแอนด์จอห์นสัน|สุขภาพ|182|17|2.8|0.9|🩹
PG|Procter & Gamble|พีแอนด์จี|สินค้าอุปโภคบริโภค|158|24|2.6|0.9|🧴
KO|Coca-Cola|โคคา-โคล่า|สินค้าอุปโภคบริโภค|70|24|2.9|0.8|🥤
PEP|PepsiCo|เป๊ปซี่โค|สินค้าอุปโภคบริโภค|146|21|3.8|1|🥤
WMT|Walmart|วอลมาร์ท|ค้าปลีก|104|38|0.9|1.1|🛒
COST|Costco|คอสต์โก|ค้าปลีก|945|52|0.5|1.2|🛒
HD|Home Depot|โฮมดีโป|ค้าปลีก|384|26|2.4|1.3|🔨
MCD|McDonald's|แมคโดนัลด์|ค้าปลีก|304|26|2.4|0.9|🍔
NKE|Nike|ไนกี้|สินค้าอุปโภคบริโภค|68|30|2.3|2|👟
DIS|Walt Disney|วอลต์ ดิสนีย์|บันเทิง|116|19|0.9|1.6|🏰
NFLX|Netflix|เน็ตฟลิกซ์|บันเทิง|112|42|0|2.2|🎬
ADBE|Adobe|อะโดบี|เทคโนโลยี|362|21|0|1.9|🎨
CRM|Salesforce|เซลส์ฟอร์ซ|เทคโนโลยี|258|25|0.6|1.9|☁️
ORCL|Oracle|ออราเคิล|เทคโนโลยี|224|38|0.9|2.6|🗄️
AMD|Advanced Micro Devices|เอเอ็มดี|ชิปและ AI|218|44|0|3|🔲
INTC|Intel|อินเทล|ชิปและ AI|38|0|0|3|🔲
QCOM|Qualcomm|ควอลคอมม์|ชิปและ AI|172|17|2|2|📶
TXN|Texas Instruments|เท็กซัส อินสทรูเมนท์ส|ชิปและ AI|186|34|2.9|1.6|🔲
MU|Micron Technology|ไมครอน|ชิปและ AI|196|18|0.2|3|💾
ASML|ASML Holding|เอเอสเอ็มแอล|ชิปและ AI|1010|36|0.7|2.2|🔬
TSM|Taiwan Semiconductor|ทีเอสเอ็มซี|ชิปและ AI|298|25|1.1|2.1|🏭
IBM|IBM|ไอบีเอ็ม|เทคโนโลยี|302|27|2.2|1.4|🖥️
CSCO|Cisco Systems|ซิสโก้|เทคโนโลยี|76|28|2.2|1.2|🌐
PYPL|PayPal|เพย์พาล|การเงิน|64|13|0.8|2.2|💸
SBUX|Starbucks|สตาร์บัคส์|ค้าปลีก|88|33|2.8|1.7|☕
XOM|Exxon Mobil|เอ็กซอนโมบิล|พลังงาน|116|16|3.5|1.3|🛢️
CVX|Chevron|เชฟรอน|พลังงาน|158|18|4.3|1.4|🛢️
PFE|Pfizer|ไฟเซอร์|สุขภาพ|26|9|6.6|1.4|💊
MRK|Merck & Co.|เมอร์ค|สุขภาพ|98|12|3.3|1.4|💊
ABBV|AbbVie|แอบวี|สุขภาพ|226|18|2.9|1.4|💊
TMO|Thermo Fisher|เทอร์โม ฟิชเชอร์|สุขภาพ|588|28|0.3|1.5|🧪
ABT|Abbott Laboratories|แอบบอต|สุขภาพ|132|17|1.8|1.1|🩺
BAC|Bank of America|แบงก์ออฟอเมริกา|ธนาคาร|52|14|2.1|1.5|🏛️
WFC|Wells Fargo|เวลส์ฟาร์โก|ธนาคาร|86|14|2|1.5|🏛️
GS|Goldman Sachs|โกลด์แมน แซคส์|การเงิน|792|16|1.6|1.7|📈
MS|Morgan Stanley|มอร์แกน สแตนลีย์|การเงิน|158|17|2.5|1.6|📈
AXP|American Express|อเมริกัน เอ็กซ์เพรส|การเงิน|358|23|0.9|1.5|💳
BLK|BlackRock|แบล็คร็อก|การเงิน|1095|26|1.9|1.4|📊
SCHW|Charles Schwab|ชาร์ลส์ ชวาบ|การเงิน|96|21|1.1|1.6|📊
CAT|Caterpillar|แคเทอร์พิลลาร์|อุตสาหกรรม|548|26|1.1|1.7|🚜
DE|Deere & Co.|เดียร์|อุตสาหกรรม|488|24|1.3|1.5|🚜
BA|Boeing|โบอิ้ง|อุตสาหกรรม|214|0|0|2|✈️
GE|GE Aerospace|จีอี แอโรสเปซ|อุตสาหกรรม|298|42|0.5|1.8|✈️
HON|Honeywell|ฮันนีเวลล์|อุตสาหกรรม|208|23|2.2|1.2|⚙️
UPS|United Parcel Service|ยูพีเอส|ขนส่ง|98|14|6.6|1.6|🚚
LMT|Lockheed Martin|ล็อกฮีด มาร์ติน|อุตสาหกรรม|468|20|2.9|1.2|🛡️
RTX|RTX Corp.|อาร์ทีเอ็กซ์|อุตสาหกรรม|172|33|1.6|1.3|🛡️
T|AT&T|เอทีแอนด์ที|สื่อสาร|26|15|4.3|1.1|📞
VZ|Verizon|เวอไรซอน|สื่อสาร|42|10|6.5|1|📞
TMUS|T-Mobile US|ทีโมบาย|สื่อสาร|232|22|1.5|1.3|📱
CMCSA|Comcast|คอมแคสต์|สื่อสาร|30|6|4.4|1.6|📺
PLTR|Palantir|พาลันเทียร์|เทคโนโลยี|176|0|0|3.8|🛰️
UBER|Uber Technologies|อูเบอร์|อินเทอร์เน็ต|92|16|0|2.3|🚗
ABNB|Airbnb|แอร์บีเอ็นบี|ท่องเที่ยว|132|31|0|2.2|🏡
SHOP|Shopify|ช้อปปิฟาย|อินเทอร์เน็ต|158|0|0|3|🛍️
SNOW|Snowflake|สโนว์เฟลก|เทคโนโลยี|224|0|0|3|❄️
NOW|ServiceNow|เซอร์วิสนาว|เทคโนโลยี|172|0|0|2|⚙️
INTU|Intuit|อินทูอิต|เทคโนโลยี|668|45|0.7|1.8|🧾
AMAT|Applied Materials|แอพพลายด์ แมทีเรียลส์|ชิปและ AI|238|25|0.8|2.5|🔬
LRCX|Lam Research|แลม รีเสิร์ช|ชิปและ AI|152|33|0.6|2.6|🔬
PANW|Palo Alto Networks|พาโล อัลโต เน็ตเวิร์กส|ไซเบอร์ซีเคียวริตี้|196|0|0|2|🛡️
CRWD|CrowdStrike|คราวด์สไตรก์|ไซเบอร์ซีเคียวริตี้|498|0|0|2.6|🦅
COIN|Coinbase|คอยน์เบส|การเงิน|268|30|0|4.2|🪙
SPOT|Spotify|สปอติฟาย|บันเทิง|642|70|0|2.4|🎧
BKNG|Booking Holdings|บุ๊กกิ้ง โฮลดิงส์|ท่องเที่ยว|5280|32|0.7|1.6|🏨
MDT|Medtronic|เมดโทรนิก|สุขภาพ|98|27|2.9|1.1|🫀
ISRG|Intuitive Surgical|อินทูอิทีฟ เซอร์จิคอล|สุขภาพ|548|70|0|1.8|🤖
NEE|NextEra Energy|เน็กซ์เอรา เอเนอร์ยี|ไฟฟ้า/สาธารณูปโภค|82|26|2.8|1.4|🌬️
O|Realty Income|เรียลตี้ อินคัม|อสังหาริมทรัพย์|58|52|5.5|1.1|🏢`;

const TH = `ADVANC|Advanced Info Service|แอดวานซ์ อินโฟร์ เซอร์วิส (AIS)|สื่อสาร|318|22|3.6|1|📱
TRUE|True Corporation|ทรู คอร์ปอเรชั่น|สื่อสาร|11.8|0|0|2|📱
GULF|Gulf Development|กัลฟ์ ดีเวลลอปเมนท์|ไฟฟ้า/สาธารณูปโภค|52.5|32|1.6|1.6|⚡
CPALL|CP ALL|ซีพี ออลล์ (7-Eleven)|ค้าปลีก|46.5|16|2.8|1.4|🏪
CPAXT|CP Axtra|ซีพี แอ็กซ์ตร้า (แม็คโคร/โลตัส)|ค้าปลีก|22.4|20|2.7|1.6|🛒
CPN|Central Pattana|เซ็นทรัลพัฒนา|อสังหาริมทรัพย์|56.5|15|3|1.3|🏬
CRC|Central Retail|เซ็นทรัล รีเทล|ค้าปลีก|20.8|17|2.4|1.7|🛍️
BDMS|Bangkok Dusit Medical|กรุงเทพดุสิตเวชการ|สุขภาพ|21.5|20|3.3|1.2|🏥
BH|Bumrungrad Hospital|โรงพยาบาลบำรุงราษฎร์|สุขภาพ|168|17|3.9|1.4|🏥
BCH|Bangkok Chain Hospital|บางกอก เชน ฮอสปิทอล|สุขภาพ|13.2|20|3.5|1.5|🏥
CHG|Chularat Hospital|โรงพยาบาลจุฬารัตน์|สุขภาพ|2.04|18|3.4|1.6|🏥
SCB|SCB X|เอสซีบี เอกซ์|ธนาคาร|128|10|8|1.1|🏦
KBANK|Kasikornbank|กสิกรไทย|ธนาคาร|162|8|6.6|1.2|🏦
BBL|Bangkok Bank|กรุงเทพ|ธนาคาร|146|6|5.8|1.1|🏦
KTB|Krungthai Bank|กรุงไทย|ธนาคาร|23.6|8|6.5|1.3|🏦
TTB|TMBThanachart Bank|ทีเอ็มบีธนชาต|ธนาคาร|1.98|9|7|1.2|🏦
TISCO|TISCO Financial|ทิสโก้ไฟแนนเชียลกรุ๊ป|ธนาคาร|98|11|7.9|0.9|🏦
KKP|Kiatnakin Phatra Bank|เกียรตินาคินภัทร|ธนาคาร|54|10|6.5|1.4|🏦
KTC|Krungthai Card|บัตรกรุงไทย|การเงิน|44|15|3.6|1.6|💳
MTC|Muangthai Capital|เมืองไทย แคปปิตอล|การเงิน|46|16|1|2|🏍️
SAWAD|Srisawad Corp.|ศรีสวัสดิ์ คอร์ปอเรชั่น|การเงิน|29|9|3.5|2.3|🏍️
TIDLOR|Ngern Tid Lor|เงินติดล้อ|การเงิน|17.6|11|2.6|1.8|🚗
TLI|Thai Life Insurance|ไทยประกันชีวิต|ประกัน|10.4|11|4.8|1.3|🛡️
BLA|Bangkok Life Assurance|กรุงเทพประกันชีวิต|ประกัน|20.5|10|4.3|1.6|🛡️
TQM|TQM Alpha|ทีคิวเอ็ม อัลฟา|ประกัน|17.5|12|6|2|🛡️
PTTEP|PTT Exploration & Production|ปตท.สำรวจและผลิตปิโตรเลียม|พลังงาน|118|6|7.5|1.5|🛢️
PTTGC|PTT Global Chemical|พีทีที โกลบอล เคมิคอล|ปิโตรเคมี/วัสดุ|24.2|0|2|2.4|🧪
TOP|Thai Oil|ไทยออยล์|พลังงาน|34|8|4.5|2.2|🛢️
IRPC|IRPC|ไออาร์พีซี|ปิโตรเคมี/วัสดุ|1.18|0|0|2.6|🧪
BCP|Bangchak Corp.|บางจาก คอร์ปอเรชั่น|พลังงาน|34.5|7|4.6|2|⛽
OR|PTT Oil and Retail|ปตท. น้ำมันและการค้าปลีก (PTT Station/Amazon)|ค้าปลีก|13.8|16|4.4|1.4|⛽
SPRC|Star Petroleum Refining|สตาร์ ปิโตรเลียม รีไฟน์นิ่ง|พลังงาน|5.9|9|5|2.3|🛢️
SCC|Siam Cement|ปูนซิเมนต์ไทย|ปิโตรเคมี/วัสดุ|196|28|2.3|1.6|🧱
SCGP|SCG Packaging|เอสซีจี แพคเกจจิ้ง|ปิโตรเคมี/วัสดุ|19.8|25|3|1.8|📦
IVL|Indorama Ventures|อินโดรามา เวนเจอร์ส|ปิโตรเคมี/วัสดุ|21.6|0|2.3|2.3|🧵
BANPU|Banpu|บ้านปู|พลังงาน|5.1|10|6|2.3|⛏️
EGCO|Electricity Generating|ผลิตไฟฟ้า|ไฟฟ้า/สาธารณูปโภค|108|9|6|1.2|⚡
RATCH|Ratch Group|ราช กรุ๊ป|ไฟฟ้า/สาธารณูปโภค|28.5|9|5.6|1.1|⚡
GPSC|Global Power Synergy|โกลบอล เพาเวอร์ ซินเนอร์ยี่|ไฟฟ้า/สาธารณูปโภค|38|20|2.6|2|⚡
BGRIM|B.Grimm Power|บี.กริม เพาเวอร์|ไฟฟ้า/สาธารณูปโภค|16.2|40|2.2|2.2|⚡
EA|Energy Absolute|พลังงานบริสุทธิ์|ไฟฟ้า/สาธารณูปโภค|3.2|0|0|4|🔋
GUNKUL|Gunkul Engineering|กันกุลเอ็นจิเนียริ่ง|ไฟฟ้า/สาธารณูปโภค|2.18|14|4|2|🌞
CK|CH. Karnchang|ช.การช่าง|อุตสาหกรรม|17.2|18|2.3|1.8|🏗️
STECON|STECON Group|สเตคอน กรุ๊ป|อุตสาหกรรม|7.2|20|2|2.2|🏗️
LH|Land and Houses|แลนด์แอนด์เฮ้าส์|อสังหาริมทรัพย์|4.2|9|7|1.6|🏠
AP|AP (Thailand)|เอพี (ไทยแลนด์)|อสังหาริมทรัพย์|8.1|5|8|1.6|🏠
SPALI|Supalai|ศุภาลัย|อสังหาริมทรัพย์|17.3|6|7.5|1.4|🏠
SIRI|Sansiri|แสนสิริ|อสังหาริมทรัพย์|1.48|5|9|2|🏠
WHA|WHA Corporation|ดับบลิวเอชเอ คอร์ปอเรชั่น|อสังหาริมทรัพย์|4.3|12|5.4|1.9|🏭
AMATA|Amata Corporation|อมตะ คอร์ปอเรชั่น|อสังหาริมทรัพย์|19.8|9|4.5|2|🏭
MINT|Minor International|ไมเนอร์ อินเตอร์เนชั่นแนล|ท่องเที่ยว|25.5|18|2.2|1.8|🏨
CENTEL|Central Plaza Hotel|โรงแรมเซ็นทรัลพลาซา|ท่องเที่ยว|32|25|1.6|1.9|🏨
ERW|The Erawan Group|ดิ เอราวัณ กรุ๊ป|ท่องเที่ยว|2.9|15|3|2.4|🏨
AAV|Asia Aviation|เอเชีย เอวิเอชั่น (ไทยแอร์เอเชีย)|ท่องเที่ยว|1.92|10|0|2.8|✈️
BEM|Bangkok Expressway and Metro|ทางด่วนและรถไฟฟ้ากรุงเทพ|ขนส่ง|6.6|25|2.6|1.3|🚇
BTS|BTS Group|บีทีเอส กรุ๊ป โฮลดิ้งส์|ขนส่ง|4.1|0|3.5|2.2|🚝
TU|Thai Union Group|ไทยยูเนี่ยน กรุ๊ป|อาหาร|12.6|12|5|1.5|🐟
CPF|Charoen Pokphand Foods|เจริญโภคภัณฑ์อาหาร|อาหาร|23.4|9|4.3|1.5|🍗
CBG|Carabao Group|คาราบาวกรุ๊ป|อาหาร|64|20|3|1.9|🥤
OSP|Osotspa|โอสถสภา|อาหาร|18.7|20|4.5|1.4|🥤
ICHI|Ichitan Group|อิชิตัน กรุ๊ป|อาหาร|13.4|11|7.6|1.4|🍵
SAPPE|Sappe|เซ็ปเป้|อาหาร|46|14|5.6|1.9|🥤
M|MK Restaurant Group|เอ็มเค เรสโตรองต์ กรุ๊ป|อาหาร|17.4|17|5.7|1|🍲
HMPRO|Home Product Center|โฮม โปรดักส์ เซ็นเตอร์ (HomePro)|ค้าปลีก|8.4|17|5.5|1.4|🔨
GLOBAL|Siam Global House|สยามโกลบอลเฮ้าส์|ค้าปลีก|5.9|20|2.5|1.7|🔨
COM7|Com7|คอมเซเว่น (BaNANA)|ค้าปลีก|22.5|14|4.5|1.9|📱
BJC|Berli Jucker|เบอร์ลี่ ยุคเกอร์|ค้าปลีก|19.4|17|4.3|1.4|🧃
KCE|KCE Electronics|เคซีอี อีเลคโทรนิคส์|อิเล็กทรอนิกส์|22.8|14|4.3|2.4|🔌
HANA|Hana Microelectronics|ฮานา ไมโครอิเล็คโทรนิคส|อิเล็กทรอนิกส์|19.6|25|2.5|2.6|🔌
JMT|JMT Network Services|เจเอ็มที เน็ทเวอร์ค เซอร์วิสเซ็ส|การเงิน|10.2|10|5.8|2.6|📑`;

// ETFs (traded like stocks, so they get a chart and work in the stock list)
const ETF = `VOO|Vanguard S&P 500 ETF|กองทุนดัชนี S&P 500 (แวนการ์ด)|ETF หุ้น|628|0|1.2|1|globalEquity|🇺🇸
VTI|Vanguard Total Stock Market ETF|กองทุนหุ้นอเมริกาทั้งตลาด|ETF หุ้น|338|0|1.2|1|globalEquity|🇺🇸
QQQ|Invesco QQQ (Nasdaq-100)|กองทุนดัชนี Nasdaq-100|ETF หุ้น|612|0|0.5|1.3|globalEquity|💻
VT|Vanguard Total World Stock ETF|กองทุนหุ้นทั้งโลก|ETF หุ้น|138|0|1.8|0.9|globalEquity|🌍
VXUS|Vanguard Total International Stock|กองทุนหุ้นนอกอเมริกา|ETF หุ้น|72|0|3|0.9|globalEquity|🌏
SCHD|Schwab US Dividend Equity ETF|กองทุนหุ้นปันผลอเมริกา|ETF หุ้น|28.5|0|3.7|0.8|globalEquity|💵
VYM|Vanguard High Dividend Yield ETF|กองทุนหุ้นปันผลสูงอเมริกา|ETF หุ้น|142|0|2.7|0.8|globalEquity|💵
VNQ|Vanguard Real Estate ETF|กองทุนอสังหาฯ/REIT อเมริกา|ETF หุ้น|92|0|3.9|1.1|globalEquity|🏢
VIG|Vanguard Dividend Appreciation ETF|กองทุนหุ้นปันผลเติบโตอเมริกา|ETF หุ้น|212|0|1.7|0.8|globalEquity|💵
VGK|Vanguard FTSE Europe ETF|กองทุนหุ้นยุโรป|ETF หุ้น|78|0|3|1|globalEquity|🇪🇺
EWJ|iShares MSCI Japan ETF|กองทุนหุ้นญี่ปุ่น|ETF หุ้น|78|0|2|1|globalEquity|🇯🇵
EEM|iShares MSCI Emerging Markets ETF|กองทุนหุ้นประเทศเกิดใหม่|ETF หุ้น|52|0|2.2|1.2|globalEquity|🌏
INDA|iShares MSCI India ETF|กองทุนหุ้นอินเดีย|ETF หุ้น|54|0|0.5|1.1|globalEquity|🇮🇳
TDEX|ThaiDEX SET50 ETF|กองทุนดัชนี SET50 (ไทย)|ETF หุ้น|9.2|0|3.3|1|thaiEquity|🇹🇭
BND|Vanguard Total Bond Market ETF|กองทุนตราสารหนี้อเมริกาทั้งตลาด|ETF ตราสารหนี้|74.5|0|3.8|0.3|bond|📜
AGG|iShares Core US Aggregate Bond|กองทุนตราสารหนี้อเมริการวม|ETF ตราสารหนี้|100.5|0|3.8|0.3|bond|📜
TLT|iShares 20+ Year Treasury Bond|พันธบัตรรัฐบาลสหรัฐฯ 20 ปีขึ้นไป|ETF ตราสารหนี้|89|0|4.4|0.9|bond|📜
IEF|iShares 7-10 Year Treasury Bond|พันธบัตรรัฐบาลสหรัฐฯ 7–10 ปี|ETF ตราสารหนี้|96|0|3.8|0.4|bond|📜
SHY|iShares 1-3 Year Treasury Bond|พันธบัตรรัฐบาลสหรัฐฯ 1–3 ปี|ETF ตราสารหนี้|82.9|0|3.9|0.1|bond|📜
SGOV|iShares 0-3 Month Treasury Bond|ตั๋วเงินคลังสหรัฐฯ 0–3 เดือน|ETF ตราสารหนี้|100.6|0|4|0.02|bond|📜
LQD|iShares Investment Grade Corporate Bond|หุ้นกู้บริษัทอเมริกา เกรดลงทุน|ETF ตราสารหนี้|110|0|4.5|0.5|bond|📜
VCIT|Vanguard Intermediate-Term Corporate Bond|หุ้นกู้บริษัทอเมริการะยะกลาง|ETF ตราสารหนี้|83|0|4.4|0.4|bond|📜
HYG|iShares High Yield Corporate Bond|หุ้นกู้ผลตอบแทนสูง (เสี่ยงกว่า)|ETF ตราสารหนี้|80.5|0|5.8|0.4|bond|📜
TIP|iShares TIPS Bond|พันธบัตรสหรัฐฯ ชดเชยเงินเฟ้อ|ETF ตราสารหนี้|111|0|3|0.3|bond|📜
BNDX|Vanguard Total International Bond|ตราสารหนี้นอกอเมริกา (ป้องกันค่าเงิน)|ETF ตราสารหนี้|49.5|0|4.1|0.2|bond|📜
EMB|iShares JP Morgan EM Bond|พันธบัตรประเทศเกิดใหม่|ETF ตราสารหนี้|95|0|5.3|0.5|bond|📜
MUB|iShares National Muni Bond|พันธบัตรท้องถิ่นสหรัฐฯ|ETF ตราสารหนี้|106|0|3.1|0.3|bond|📜
GLD|SPDR Gold Shares|กองทุนทองคำ SPDR|ETF ทองคำ|392|0|0|1|gold|🥇
IAU|iShares Gold Trust|กองทุนทองคำ iShares|ETF ทองคำ|80|0|0|1|gold|🥇`;

// Foreign companies bought through the US market (ADR): priced in USD, easy to buy from a Thai broker's US account
// symbol | name | Thai name | sector | price | P/E | div % | vol | emoji | country
const FOREIGN = `TM|Toyota Motor|โตโยต้า|อุตสาหกรรม|198|9|2.6|1.3|🚗|ญี่ปุ่น
SONY|Sony Group|โซนี่|บันเทิง|27.5|20|0.5|1.6|🎮|ญี่ปุ่น
MUFG|Mitsubishi UFJ Financial|มิตซูบิชิ ยูเอฟเจ|ธนาคาร|15.2|12|2.8|1.6|🏦|ญี่ปุ่น
SMFG|Sumitomo Mitsui Financial|ซูมิโตโม มิตซุย|ธนาคาร|17.8|11|3|1.6|🏦|ญี่ปุ่น
HMC|Honda Motor|ฮอนด้า|อุตสาหกรรม|31|8|4|1.4|🏍️|ญี่ปุ่น
IX|ORIX|ออริกซ์|การเงิน|24.5|10|3.4|1.3|💼|ญี่ปุ่น
TAK|Takeda Pharmaceutical|ทาเคดะ|สุขภาพ|14.6|30|4.5|1.2|💊|ญี่ปุ่น
NMR|Nomura Holdings|โนมูระ|การเงิน|7.4|9|3.5|1.8|📈|ญี่ปุ่น
MFG|Mizuho Financial|มิซูโฮ|ธนาคาร|6.8|11|3|1.6|🏦|ญี่ปุ่น
BABA|Alibaba Group|อาลีบาบา|อินเทอร์เน็ต|152|17|0.9|3|🛒|จีน
JD|JD.com|เจดีดอทคอม|อินเทอร์เน็ต|34|9|2.9|2.8|📦|จีน
PDD|PDD Holdings (Temu)|พีดีดี (เทมู)|อินเทอร์เน็ต|118|11|0|3.2|🛍️|จีน
BIDU|Baidu|ไป่ตู้|อินเทอร์เน็ต|118|12|0|2.9|🔎|จีน
NTES|NetEase|เน็ตอีส|บันเทิง|132|17|2|2.3|🎮|จีน
TCOM|Trip.com|ทริปดอทคอม|ท่องเที่ยว|68|20|0.4|2.5|✈️|จีน
YUMC|Yum China|ยัม ไชน่า (KFC จีน)|ค้าปลีก|46|18|2.1|1.9|🍗|จีน
NIO|NIO Inc.|นีโอ|รถยนต์ไฟฟ้า|6.2|0|0|4.5|🔋|จีน
LI|Li Auto|หลี่ ออโต้|รถยนต์ไฟฟ้า|22|20|0|3.8|🔋|จีน
BILI|Bilibili|บิลิบิลิ|บันเทิง|26|0|0|3.6|📺|จีน
NVO|Novo Nordisk|โนโว นอร์ดิสก์|สุขภาพ|52|14|3|2.4|💉|เดนมาร์ก
SAP|SAP SE|แซป|เทคโนโลยี|268|40|0.9|1.6|🗄️|เยอรมนี
SHEL|Shell|เชลล์|พลังงาน|72|12|4|1.3|🐚|อังกฤษ
AZN|AstraZeneca|แอสตร้าเซนเนก้า|สุขภาพ|84|18|2|1.2|💊|อังกฤษ
UL|Unilever|ยูนิลีเวอร์|สินค้าอุปโภคบริโภค|62|20|3.3|0.9|🧴|อังกฤษ
HSBC|HSBC Holdings|เอชเอสบีซี|ธนาคาร|68|9|5.3|1.3|🏦|อังกฤษ
TTE|TotalEnergies|โททาลเอนเนอร์ยีส์|พลังงาน|62|9|5.5|1.3|🛢️|ฝรั่งเศส
INFY|Infosys|อินโฟซิส|เทคโนโลยี|18.5|23|2.8|1.5|💻|อินเดีย
HDB|HDFC Bank|เอชดีเอฟซี แบงก์|ธนาคาร|36|20|1|1.3|🏦|อินเดีย
SE|Sea Limited (Shopee)|ซี ลิมิเต็ด (ช้อปปี้/การีนา)|อินเทอร์เน็ต|138|45|0|3|🛍️|สิงคโปร์
GRAB|Grab Holdings|แกร็บ|อินเทอร์เน็ต|5.4|0|0|3|🛵|สิงคโปร์
MELI|MercadoLibre|เมร์กาโดลิเบร|อินเทอร์เน็ต|2150|50|0|2.4|🛒|อาร์เจนตินา
NU|Nu Holdings|นูแบงก์|ธนาคาร|16.5|22|0|3|💜|บราซิล
BHP|BHP Group|บีเอชพี|ปิโตรเคมี/วัสดุ|56|12|5|1.6|⛏️|ออสเตรเลีย
RIO|Rio Tinto|ริโอ ทินโต|ปิโตรเคมี/วัสดุ|68|10|6|1.6|⛏️|ออสเตรเลีย`;

const COUNTRY: Record<string, string> = { TSM: "ไต้หวัน", ASML: "เนเธอร์แลนด์", SPOT: "สวีเดน", SHOP: "แคนาดา" };

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}
const r1 = (n: number) => Math.round(n * 10) / 10;

function build(row: string, market: "US" | "TH", hasClass: boolean): { stock: StockProfile; cls: UniverseClass } {
  const f = row.split("|");
  const [symbol, name, nameTh, sector] = f;
  const price = Number(f[4]);
  const pe = Number(f[5]) || null;
  const div = Number(f[6]) || null;
  const vol = Number(f[7]);
  const cls = (hasClass ? f[8] : market === "TH" ? "thaiEquity" : "globalEquity") as UniverseClass;
  const emoji = f[hasClass ? 9 : 8];
  const a = hash(symbol), b = hash(symbol + "w"), c = hash(symbol + "m"), d = hash(symbol + "y");
  const changes = {
    "1D": r1((a - 0.45) * vol * 2),
    "1W": r1((b - 0.45) * vol * 4),
    "1M": r1((c - 0.4) * vol * 7),
    "1Y": r1((d - 0.3) * vol * 30),
  };
  // bond funds earn roughly their interest over a year, plus a little price change
  if (sector === "ETF ตราสารหนี้") changes["1Y"] = r1((div ?? 3) + (d - 0.5) * vol * 6);
  const lo = 0.9 + hash(symbol + "s") * 0.07; // where price sits between support and resistance varies by stock
  return {
    cls,
    stock: {
      symbol,
      name,
      nameTh,
      market: symbol === "TDEX" ? "TH" : market,
      currency: symbol === "TDEX" || market === "TH" ? "THB" : "USD",
      sector,
      logoEmoji: emoji,
      about: SECTOR_ABOUT[sector] ?? sector,
      price,
      changes,
      marketCap: "—",
      pe,
      eps: pe ? Number((price / pe).toFixed(2)) : null,
      dividendYield: div,
      support: Number((price * lo).toFixed(2)),
      resistance: Number((price * (lo + 0.13)).toFixed(2)),
      volatility: vol,
    },
  };
}

function buildForeign(row: string) {
  const f = row.split("|");
  const b = build(f.slice(0, 9).join("|"), "US", false);
  b.stock.country = f[9];
  return b;
}

/** Gold and currencies: priced, so they get a chart and can be held */
const SPECIAL: { stock: StockProfile; cls: UniverseClass | "cash" }[] = [
  special("GOLD96", "Thai gold bar 96.5%", "ทองคำแท่ง 96.5% (บาทละ)", "ทองคำ", "THB", 66000, 0.9, "🥇", "gold", "ราคาขายทองคำแท่งไทยต่อน้ำหนัก 1 บาท (15.244 กรัม) ขึ้นลงตามทองโลกและค่าเงินบาท"),
  special("XAU", "Gold spot (USD/oz)", "ทองคำโลก (ดอลลาร์/ออนซ์)", "ทองคำ", "USD", 4250, 1, "🪙", "gold", "ราคาทองคำโลกเป็นดอลลาร์ต่อออนซ์ ถ้าเงินบาทแข็ง ทองไทยอาจขึ้นน้อยกว่าทองโลก"),
  special("USDTHB", "US Dollar / Thai Baht", "ดอลลาร์ / บาท (1 ดอลลาร์)", "ค่าเงิน", "THB", 32.8, 0.35, "💵", "cash", "1 ดอลลาร์แลกได้กี่บาท ถ้าตัวเลขขึ้น = บาทอ่อน ของนำเข้าและหุ้นอเมริกาแพงขึ้นในรูปบาท"),
  special("JPYTHB", "Japanese Yen / Thai Baht", "เยน / บาท (100 เยน)", "ค่าเงิน", "THB", 21.15, 0.45, "💴", "cash", "100 เยนแลกได้กี่บาท ถ้าตัวเลขลง = เยนอ่อน ไปเที่ยวญี่ปุ่นถูกลง"),
];

function special(symbol: string, name: string, nameTh: string, sector: string, currency: "USD" | "THB", price: number, vol: number, emoji: string, cls: UniverseClass | "cash", about: string) {
  const b = build(`${symbol}|${name}|${nameTh}|${sector}|${price}|0|0|${vol}|${emoji}`, currency === "THB" ? "TH" : "US", false);
  b.stock.about = about;
  b.stock.currency = currency;
  if (symbol === "GOLD96") b.stock.changes["1Y"] = 38.5;
  if (symbol === "XAU") b.stock.changes["1Y"] = 41.2;
  return { stock: b.stock, cls };
}

const BUILT = [
  ...US.split("\n").map((r) => build(r, "US", false)),
  ...TH.split("\n").map((r) => build(r, "TH", false)),
  ...ETF.split("\n").map((r) => build(r, "US", true)),
  ...FOREIGN.split("\n").map(buildForeign),
];
for (const b of BUILT) {
  if (COUNTRY[b.stock.symbol]) b.stock.country = COUNTRY[b.stock.symbol];
  // gold funds follow the gold price
  if (b.stock.symbol === "GLD" || b.stock.symbol === "IAU") b.stock.changes = { ...b.stock.changes, "1M": 3.1, "1Y": 39.6 };
}

export const UNIVERSE_STOCKS: StockProfile[] = [...BUILT.map((b) => b.stock), ...SPECIAL.map((b) => b.stock)];
const CLASS_OF = new Map<string, UniverseClass | "cash">([...BUILT.map((b) => [b.stock.symbol, b.cls] as const), ...SPECIAL.map((b) => [b.stock.symbol, b.cls] as const)]);
/** asset class for any symbol (ETFs of bonds/gold are not "stocks" in the allocation) */
export function classOfSymbol(symbol: string, market: "US" | "TH"): UniverseClass | "cash" {
  return CLASS_OF.get(symbol) ?? (market === "TH" ? "thaiEquity" : "globalEquity");
}

/** Thai bonds and funds bought through a bank or fund app. No live price: entered by value. */
export interface BondInfo {
  id: string;
  cls: "bond" | "cash" | "gold";
  name: string;
  kind: string;
  yieldPct: string;
  term: string;
  risk: "ต่ำมาก" | "ต่ำ" | "กลาง";
  howToBuy: string;
}

export const THAI_BONDS: BondInfo[] = [
  { id: "thgb1", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 1 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~1.3%", term: "1 ปี", risk: "ต่ำมาก", howToBuy: "ผ่านธนาคารหรือโบรกเกอร์ หรือกองทุนพันธบัตรระยะสั้น" },
  { id: "thgb2", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 2 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~1.4%", term: "2 ปี", risk: "ต่ำมาก", howToBuy: "ผ่านธนาคารหรือโบรกเกอร์" },
  { id: "thgb5", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 5 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~1.6%", term: "5 ปี", risk: "ต่ำมาก", howToBuy: "ผ่านธนาคารหรือโบรกเกอร์" },
  { id: "thgb10", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 10 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~1.9%", term: "10 ปี", risk: "ต่ำ", howToBuy: "ผ่านโบรกเกอร์ หรือกองทุนตราสารหนี้ระยะยาว (ราคาขึ้นลงตามดอกเบี้ย)" },
  { id: "thgb20", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 20 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~2.3%", term: "20 ปี", risk: "ต่ำ", howToBuy: "ผ่านโบรกเกอร์ ถ้าขายก่อนครบอายุ ราคาอาจขาดทุนได้" },
  { id: "thgb30", cls: "bond", name: "พันธบัตรรัฐบาลไทย อายุ 30 ปี", kind: "พันธบัตรรัฐบาล", yieldPct: "~2.5%", term: "30 ปี", risk: "กลาง", howToBuy: "ผ่านโบรกเกอร์ ราคาผันผวนตามดอกเบี้ยมาก" },
  { id: "savbond", cls: "bond", name: "พันธบัตรออมทรัพย์ (ขายเป็นรุ่น)", kind: "พันธบัตรรัฐบาลสำหรับรายย่อย", yieldPct: "~2–3%", term: "3–10 ปี", risk: "ต่ำมาก", howToBuy: "ซื้อผ่านแอปธนาคารหรือแอปเป๋าตังตอนเปิดขายแต่ละรุ่น" },
  { id: "bot", cls: "bond", name: "พันธบัตรธนาคารแห่งประเทศไทย ระยะสั้น", kind: "พันธบัตร ธปท.", yieldPct: "~1.3%", term: "3 เดือน–2 ปี", risk: "ต่ำมาก", howToBuy: "ผ่านธนาคาร หรือกองทุนตลาดเงิน" },
  { id: "deb-ptt", cls: "bond", name: "หุ้นกู้ ปตท. (PTT)", kind: "หุ้นกู้รัฐวิสาหกิจ", yieldPct: "~2.5–3.5%", term: "3–10 ปี", risk: "ต่ำ", howToBuy: "จองซื้อตอนออกใหม่ผ่านธนาคารผู้จัดจำหน่าย หรือซื้อต่อในตลาดรอง" },
  { id: "deb-cpall", cls: "bond", name: "หุ้นกู้ ซีพี ออลล์ (CPALL)", kind: "หุ้นกู้เอกชน", yieldPct: "~3–4%", term: "3–10 ปี", risk: "ต่ำ", howToBuy: "จองซื้อผ่านธนาคารผู้จัดจำหน่าย ตรวจเครดิตเรทติ้งก่อนซื้อ" },
  { id: "deb-scc", cls: "bond", name: "หุ้นกู้ ปูนซิเมนต์ไทย (SCC)", kind: "หุ้นกู้เอกชน", yieldPct: "~3–3.5%", term: "3–4 ปี", risk: "ต่ำ", howToBuy: "จองซื้อผ่านธนาคารตอนเปิดขาย (มักขายรายย่อยปีละ 1–2 ครั้ง)" },
  { id: "deb-gulf", cls: "bond", name: "หุ้นกู้ กัลฟ์ (GULF)", kind: "หุ้นกู้เอกชน", yieldPct: "~3–4%", term: "3–10 ปี", risk: "ต่ำ", howToBuy: "จองซื้อผ่านธนาคารผู้จัดจำหน่าย" },
  { id: "deb-cpf", cls: "bond", name: "หุ้นกู้ เจริญโภคภัณฑ์อาหาร (CPF)", kind: "หุ้นกู้เอกชน", yieldPct: "~3–4.5%", term: "3–12 ปี", risk: "ต่ำ", howToBuy: "จองซื้อผ่านธนาคารผู้จัดจำหน่าย" },
  { id: "deb-true", cls: "bond", name: "หุ้นกู้ ทรู (TRUE)", kind: "หุ้นกู้เอกชน", yieldPct: "~4–5%", term: "2–5 ปี", risk: "กลาง", howToBuy: "ดอกเบี้ยสูงกว่าเพราะหนี้สูงกว่า อ่านหนังสือชี้ชวนก่อน" },
  { id: "deb-cpn", cls: "bond", name: "หุ้นกู้ เซ็นทรัลพัฒนา (CPN)", kind: "หุ้นกู้เอกชน", yieldPct: "~2.8–3.5%", term: "3–7 ปี", risk: "ต่ำ", howToBuy: "จองซื้อผ่านธนาคารผู้จัดจำหน่าย" },
  { id: "deb-bts", cls: "bond", name: "หุ้นกู้ บีทีเอส กรุ๊ป (BTS)", kind: "หุ้นกู้เอกชน", yieldPct: "~4–5%", term: "2–5 ปี", risk: "กลาง", howToBuy: "ดอกเบี้ยสูงกว่าเพราะความเสี่ยงสูงกว่า ตรวจเครดิตเรทติ้งก่อน" },
  { id: "mmf", cls: "cash", name: "กองทุนรวมตลาดเงิน", kind: "กองทุนรวม", yieldPct: "~1.3–1.8%", term: "ถอนได้ใน 1–2 วัน", risk: "ต่ำมาก", howToBuy: "ผ่านแอปธนาคารหรือแอปกองทุน เหมาะพักเงินสำรอง" },
  { id: "stfund", cls: "bond", name: "กองทุนตราสารหนี้ระยะสั้น", kind: "กองทุนรวม", yieldPct: "~1.5–2.2%", term: "ไม่กำหนด", risk: "ต่ำ", howToBuy: "ผ่านแอปธนาคารหรือแอปกองทุน ซื้อขั้นต่ำหลักร้อยบาท" },
  { id: "gfund", cls: "bond", name: "กองทุนตราสารหนี้ต่างประเทศ", kind: "กองทุนรวม", yieldPct: "~3–5%", term: "ไม่กำหนด", risk: "กลาง", howToBuy: "ผ่านแอปกองทุน ดูว่าป้องกันความเสี่ยงค่าเงินหรือไม่" },
  { id: "goldfund", cls: "gold", name: "กองทุนรวมทองคำ", kind: "กองทุนรวม", yieldPct: "ไม่มีดอกเบี้ย", term: "ไม่กำหนด", risk: "กลาง", howToBuy: "ผ่านแอปกองทุน ราคาวิ่งตามทองโลก" },
  { id: "goldbar", cls: "gold", name: "ทองคำแท่ง 96.5% / ออมทอง", kind: "ทองคำ", yieldPct: "ไม่มีดอกเบี้ย", term: "ไม่กำหนด", risk: "กลาง", howToBuy: "ร้านทองหรือแอปออมทอง ระวังส่วนต่างราคาซื้อ-ขาย" },
];

export const UNIVERSE_COUNT = UNIVERSE_STOCKS.length + THAI_BONDS.length;
