/* 글로벌 인연 — 🔮 2027 신년운세·사주팔자 바로가기 링크(메인·화상대화실·궁합보기) 6개 언어 사전
   compat-i18n.js 다음, i18n.js 앞에서 로드됩니다. (i18n.js가 로드 시점에 GCC_EXTRA_DICT를 병합) */
(function () {
  "use strict";
  var D = window.GCC_EXTRA_DICT = window.GCC_EXTRA_DICT || {};
  ["ko", "en", "vi", "zh", "ja", "th"].forEach(function (c) { if (!D[c]) D[c] = {}; });
  function put(code, obj) { Object.keys(obj).forEach(function (k) { D[code][k] = obj[k]; }); }

  put("ko", {
    "nav.saju": "🔮 2027 신년운세",
    "hero.cta5": "🔮 2027 신년운세·사주",
    "saju.corner.h2": "재미 코너 — 2027 정미년 신년운세·사주팔자",
    "saju.corner.lead": "생년월일(양력·음력)과 태어난 시진만 넣으면 24절기 절입 시각과 60갑자로 4주 8자·오행·십신을 계산하고 2027 정미년 운세를 풀어 드립니다. 무료 맛보기는 바로 보이고, 상세 리포트·월운·대운은 5,000원(무통장 입금)으로 열립니다. 카드결제는 오픈 준비 중입니다.",
    "saju.corner.t1": "무료 맛보기",
    "saju.corner.d1": "4주 8자 원국 · 오행 분포 · 십신 요약 · 2027 한 줄 총평",
    "saju.corner.t2": "상세 리포트 5,000원",
    "saju.corner.d2": "2027 재물·직업·사업·건강·인연운, 1~12월 월운, 대운, 보완 오행·행운 가이드",
    "saju.corner.t3": "정밀 만세력",
    "saju.corner.d3": "24절기 절입 시각(한국천문연구원 공표값 대조) · 음력 1900~2050 자동 변환",
    "saju.corner.cta": "🔮 2027 신년운세·사주 보기",
    "saju.corner.cta2": "🔮 2027 신년운세·사주 (재미)",
    "saju.corner.legal": "전통 만세력·명리학(24절기·60갑자·오행·십신) 계산식을 바탕으로 한 문화·재미 참고용 콘텐츠입니다. 의학적·재무적·법적 판단의 근거가 될 수 없습니다.",
    "saju.video.cta": "🔮 2027 신년운세",
    "saju.video.note": "통화를 끊지 않고 새 탭에서 열립니다. 저장된 프로필에 생년월일이 있으면 자동으로 채워집니다.",
    "saju.footer.link": "🔮 2027 신년운세·사주"
  });

  put("en", {
    "nav.saju": "🔮 2027 Fortune",
    "hero.cta5": "🔮 2027 Fortune · Saju",
    "saju.corner.h2": "Fun corner — 2027 Jeongmi New Year Fortune · Saju",
    "saju.corner.lead": "Enter your birth date (solar or lunar) and birth hour. We calculate the Four Pillars from the exact 24 solar terms and the 60-cycle, with Five Elements, Ten Gods and your 2027 fortune. Free preview now, detailed report with monthly readings and luck cycles for ₩5,000.",
    "saju.corner.t1": "Free preview",
    "saju.corner.d1": "Four Pillars chart · Five Elements · Ten Gods · 2027 one-line reading",
    "saju.corner.t2": "Detailed report ₩5,000",
    "saju.corner.d2": "2027 wealth, career, business, health, relationships, 12 monthly readings, luck cycles, lucky guide",
    "saju.corner.t3": "Exact calendar",
    "saju.corner.d3": "Exact 24 solar-term times (checked against KASI) · lunar 1900–2050 conversion",
    "saju.corner.cta": "🔮 See my 2027 fortune · Saju",
    "saju.corner.cta2": "🔮 2027 Fortune (fun)",
    "saju.corner.legal": "Cultural, entertainment content based on the traditional calendar and Myeongri (24 solar terms, 60-cycle, Five Elements, Ten Gods). It cannot be a basis for medical, financial, or legal decisions.",
    "saju.video.cta": "🔮 2027 Fortune",
    "saju.video.note": "Opens in a new tab without ending the call. Prefilled from your saved profile if it has a birth date.",
    "saju.footer.link": "🔮 2027 Fortune · Saju"
  });

  put("vi", {
    "nav.saju": "🔮 Tử vi 2027",
    "hero.cta5": "🔮 Tử vi 2027 · Tứ trụ",
    "saju.corner.h2": "Góc vui — Tử vi Tết 2027 Đinh Mùi · Tứ trụ",
    "saju.corner.lead": "Nhập ngày sinh (dương lịch/âm lịch) và giờ sinh để tính Tứ trụ theo 24 tiết khí chính xác và 60 hoa giáp, kèm Ngũ hành, Thập thần và vận hạn năm 2027. Xem miễn phí trước, báo cáo chi tiết 5.000₩.",
    "saju.corner.t1": "Xem miễn phí",
    "saju.corner.d1": "Lá số Tứ trụ · Ngũ hành · Thập thần · Tóm tắt 2027",
    "saju.corner.t2": "Báo cáo chi tiết 5.000₩",
    "saju.corner.d2": "Tài lộc, sự nghiệp, kinh doanh, sức khỏe, tình duyên 2027, 12 tháng, đại vận, gợi ý may mắn",
    "saju.corner.t3": "Lịch chính xác",
    "saju.corner.d3": "Thời khắc 24 tiết khí chính xác · đổi âm–dương 1900–2050",
    "saju.corner.cta": "🔮 Xem tử vi 2027 · Tứ trụ",
    "saju.corner.cta2": "🔮 Tử vi 2027 (vui)",
    "saju.corner.legal": "Nội dung văn hóa, giải trí dựa trên lịch truyền thống và mệnh lý (24 tiết khí, 60 hoa giáp, ngũ hành, thập thần). Không thể là căn cứ cho quyết định y tế, tài chính hay pháp lý.",
    "saju.video.cta": "🔮 Tử vi 2027",
    "saju.video.note": "Mở trong tab mới mà không ngắt cuộc gọi. Tự điền từ hồ sơ đã lưu nếu có ngày sinh.",
    "saju.footer.link": "🔮 Tử vi 2027 · Tứ trụ"
  });

  put("zh", {
    "nav.saju": "🔮 2027年运势",
    "hero.cta5": "🔮 2027年运势·八字",
    "saju.corner.h2": "趣味角落 — 2027 丁未年新年运势·四柱八字",
    "saju.corner.lead": "只需输入出生日期（阳历/阴历）和时辰，即可按24节气交接时刻与六十甲子推算四柱八字、五行、十神及2027丁未年运势。免费预览，详细报告·月运·大运5,000韩元。",
    "saju.corner.t1": "免费预览",
    "saju.corner.d1": "四柱八字命盘 · 五行分布 · 十神摘要 · 2027一句话总评",
    "saju.corner.t2": "详细报告5,000韩元",
    "saju.corner.d2": "2027财运·事业·健康·缘分、1~12月月运、大运、补益五行开运指南",
    "saju.corner.t3": "精准万年历",
    "saju.corner.d3": "24节气交接时刻（对照韩国天文研究院） · 阴历1900~2050自动换算",
    "saju.corner.cta": "🔮 查看2027年运势·八字",
    "saju.corner.cta2": "🔮 2027年运势（趣味）",
    "saju.corner.legal": "本内容基于传统万年历与命理学（24节气、六十甲子、五行、十神）计算，仅供文化与娱乐参考，不能作为医疗、财务或法律判断的依据。",
    "saju.video.cta": "🔮 2027年运势",
    "saju.video.note": "在新标签页打开，不会中断通话。若已保存的个人资料含生日会自动填入。",
    "saju.footer.link": "🔮 2027年运势·八字"
  });

  put("ja", {
    "nav.saju": "🔮 2027新年運勢",
    "hero.cta5": "🔮 2027新年運勢・四柱推命",
    "saju.corner.h2": "お楽しみコーナー — 2027 丁未年 新年運勢・四柱推命",
    "saju.corner.lead": "生年月日（新暦・旧暦）と出生時刻を入れると、24節気の節入り時刻と六十干支から四柱八字・五行・十神、2027丁未年の運勢を算出します。無料プレビュー、詳細レポート・月運・大運は5,000ウォンです。",
    "saju.corner.t1": "無料プレビュー",
    "saju.corner.d1": "四柱八字の命式 · 五行の分布 · 十神のまとめ · 2027一言総評",
    "saju.corner.t2": "詳細レポート 5,000ウォン",
    "saju.corner.d2": "2027年の金運・仕事・健康・ご縁、1~12月の月運、大運、開運ガイド",
    "saju.corner.t3": "精密な万年暦",
    "saju.corner.d3": "24節気の節入り時刻（韓国天文研究院の公表値と照合） · 旧暦1900~2050自動変換",
    "saju.corner.cta": "🔮 2027新年運勢・四柱推命を見る",
    "saju.corner.cta2": "🔮 2027新年運勢（お楽しみ）",
    "saju.corner.legal": "伝統的な万年暦・命理学（24節気・六十干支・五行・十神）の計算式に基づく文化・娯楽の参考コンテンツです。医学的・財務的・法的判断の根拠にはなりません。",
    "saju.video.cta": "🔮 2027新年運勢",
    "saju.video.note": "通話を切らずに新しいタブで開きます。保存されたプロフィールに生年月日があれば自動で入力されます。",
    "saju.footer.link": "🔮 2027新年運勢・四柱推命"
  });

  put("th", {
    "nav.saju": "🔮 ดวงปี 2027",
    "hero.cta5": "🔮 ดวงปี 2027 · ซาจู",
    "saju.corner.h2": "มุมสนุก — ดวงปีใหม่ 2027 ปีติงเวย · สี่เสาแปดอักษร",
    "saju.corner.lead": "กรอกวันเกิด (สุริยคติ/จันทรคติ) และชั่วโมงเกิด ระบบจะคำนวณสี่เสาแปดอักษรตามเวลาเข้า 24 ฤดูกาลและวัฏจักร 60 พร้อมห้าธาตุ สิบเทพ และดวงปี 2027 ดูฟรี รายงานละเอียด 5,000 วอน",
    "saju.corner.t1": "ดูฟรี",
    "saju.corner.d1": "ผังสี่เสาแปดอักษร · ห้าธาตุ · สรุปสิบเทพ · สรุปปี 2027",
    "saju.corner.t2": "รายงานละเอียด 5,000 วอน",
    "saju.corner.d2": "ดวงการเงิน อาชีพ สุขภาพ ความรักปี 2027 ดวง 12 เดือน ดาวจรใหญ่ คำแนะนำนำโชค",
    "saju.corner.t3": "ปฏิทินแม่นยำ",
    "saju.corner.d3": "เวลาเข้า 24 ฤดูกาลแม่นยำ · แปลงจันทรคติ 1900–2050",
    "saju.corner.cta": "🔮 ดูดวงปี 2027 · ซาจู",
    "saju.corner.cta2": "🔮 ดวงปี 2027 (สนุก)",
    "saju.corner.legal": "เนื้อหาเพื่อวัฒนธรรมและความบันเทิงจากปฏิทินและโหราศาสตร์โบราณ (24 ฤดูกาล วัฏจักร 60 ห้าธาตุ สิบเทพ) ไม่สามารถใช้เป็นฐานของการตัดสินใจทางการแพทย์ การเงิน หรือกฎหมายได้",
    "saju.video.cta": "🔮 ดวงปี 2027",
    "saju.video.note": "เปิดในแท็บใหม่โดยไม่ตัดสายโทร ถ้าโปรไฟล์ที่บันทึกมีวันเกิดจะกรอกให้อัตโนมัติ",
    "saju.footer.link": "🔮 ดวงปี 2027 · ซาจู"
  });
})();
