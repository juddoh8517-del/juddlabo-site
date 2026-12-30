// Korean is written in the page. English and Japanese replace it before anything animates.
const T = {
  en: {
    'menu': 'Menu', 'nav.process': 'Process', 'nav.work': 'What we do', 'nav.founder': 'Founder', 'nav.roll': 'Camera roll',
    'roll.h': 'On the lab desk lately', 'roll.hm': 'Drag the photos around 👆', 'roll.ht': 'Swipe sideways 👉',
    'r1': 'We’re open', 'r2': 'One of these isn’t a cherry', 'r3': 'Every sample gets a number first', 'r4': 'Every sample ships with a note', 'r5': 'Edges blurred on purpose', 'r6': 'Wide, right up under the eyes', 'r7': 'Glass-like shine', 'r8': 'Melt, pour, set',
    'ct.dm': 'Email feels like a lot? A DM on Instagram works too 💌', 'nav.careers': 'Careers', 'nav.notice': 'Notices', 'nav.ask': 'Contact',
    'hero.sub': 'From raw pigment to finished product,<br>we take care of every step of colour cosmetics.',
    's1': 'Raw', 's2': 'Weigh', 's3': 'Make', 's4': 'Fill', 's5': 'Check', 's6': 'Pack', 's7': 'Ready',
    'c2': 'Every formula is set by the scale, not by feel.',
    'c3': 'We mix, then lift a little out to check the shade.',
    'c4': 'The same beaker becomes a lipstick; the gloss goes into its bottle.',
    'c5': 'Colour and condition are checked once more before anything ships.', 'c6': 'Packing runs on our production partner\'s line, and we check it.', 'c7': 'Delivered as finished goods, in its container and carton.',
    'work.h': 'Brands only need<br>to talk to Judd Labo',
    'w1.h': 'Development', 'w1.p': 'We propose textures and shades, match colours and make samples. Quotes within two working days.',
    'w2.h': 'Quality', 'w2.p': 'Pre-production approval, in-line checks and final inspection, sent with a photo report.',
    'w3.h': 'Supply', 'w3.p': 'Supplied as finished goods, from component and carton to label, on FOB terms. Freight and import clearance are arranged on your side, and we provide the supporting documents.',
    'work.note': 'Made with production partners we choose and manage ourselves.', 'work.time': 'From brief to first shipment usually takes three to six months, depending on the item and volume.',
    'f.name': 'Judd Oh',
    'f.p': 'I have been in cosmetics sales since 2011. On the manufacturing (ODM) side, I brought colour cosmetics to market with global brands. Judd Labo turns that experience into one job: choosing the right factory and making it build to the brand’s standard.',
    't.q': '“Every time I walked into a store and saw a finished product on the shelf, the first thing I thought of was the people who had worked through that hard process with me.”',
    't.cite': 'Judd Oh, from a letter to clients', 't.p': 'The joy of watching good products reach the world together.<br>Judd Labo exists to keep doing that, side by side with brands.',
    't.k': 'May 2026: three promises made to 1,000 brand managers',
    't1.h': 'Formula over form', 't1.p': 'Products that only copy a trending shape never get reordered. We design the formula for the brand and its market first.',
    't2.h': 'Data over words', 't2.p': 'We measure, down to the temperature in transit, and prove quality with real data.',
    't3.h': 'From complaint to what’s next', 't3.p': 'The next hit begins by fixing what bothers people about today’s best sellers.',
    'ct.p': 'Tell us what you want to make.<br>We reply within two working days of receiving your brief.', 'ct.btn': 'Send an email',
    'i.co': 'Company', 'i.addr': 'Address', 'i.addrv': '608, 398 Seocho-daero, Seocho-gu, Seoul', 'i.mail': 'Email', 'i.ig': 'Instagram',
  },
  ja: {
    'menu': 'メニュー', 'nav.process': '工程', 'nav.work': '事業内容', 'nav.founder': '代表', 'nav.roll': 'カメラロール',
    'roll.h': '最近のラボのデスク', 'roll.hm': '写真をドラッグしてみて 👆', 'roll.ht': '横にスワイプ 👉',
    'r1': 'オープンしました', 'r2': 'ひとつだけ、さくらんぼじゃない', 'r3': 'サンプルにはまず番号を', 'r4': 'サンプルには、いつもメモを', 'r5': '輪郭はわざとぼかして', 'r6': '頬は広く、目の下まで', 'r7': 'ガラスのようなツヤ', 'r8': '溶かして、注いで、固める',
    'ct.dm': 'メールが面倒ならインスタのDMでもどうぞ 💌', 'nav.careers': '採用', 'nav.notice': '公告', 'nav.ask': 'お問い合わせ',
    'hero.sub': '原料から完成品まで、<br>色彩化粧品のすべての工程を担います。',
    's1': '原料', 's2': '秤量', 's3': '製造', 's4': '充填', 's5': '検品', 's6': '包装', 's7': '完成',
    'c2': '処方は感覚ではなく、はかりで合わせます。',
    'c3': '色が決まるまで混ぜ、少しすくって確かめます。',
    'c4': '同じビーカーからリップスティックへ。グロスはボトルに充填します。',
    'c5': '出荷の前に、色と状態をもう一度確かめます。', 'c6': '包装は生産パートナーのラインで行い、Judd Laboが確認します。', 'c7': '容器と化粧箱までそろえた完成品としてお届けします。',
    'work.h': 'ブランドのご相談は、<br>Judd Laboひとつで',
    'w1.h': '開発', 'w1.p': 'テクスチャーと色をご提案し、調色とサンプルを仕上げます。お見積りは2営業日以内にご返信します。',
    'w2.h': '品質', 'w2.p': '量産前のサンプル承認、生産中の確認、出荷前検査。写真付きの検査報告書をお送りします。',
    'w3.h': '供給', 'w3.p': '容器、化粧箱、ラベルまで完成品でご提供します（FOB条件）。輸送と輸入通関はお客様にてお手配いただき、必要書類の準備は当社がサポートします。',
    'work.note': '自ら選び、管理する生産パートナーとともにつくります。', 'work.time': 'ブリーフから初回出荷までは通常3〜6か月。品目と数量によって変わります。',
    'f.name': 'オ・ソジュン',
    'f.p': '化粧品営業16年目。製造（ODM）の現場で、グローバルブランドとともに色彩化粧品を市場へ送り出してきました。Judd Laboはその経験から、基準に合う工場を選び、ブランドの基準どおりにつくらせる会社です。',
    't.q': '「店頭の棚に並んだ完成品を見るたびに、真っ先に思い浮かんだのは、その厳しい過程をともに悩み、ぶつかり合った人たちでした。」',
    't.cite': 'オ・ソジュン 取引先への手紙より', 't.p': '良い製品が世に出ていくのを、ともに見届ける喜び。<br>Judd Laboは、それをブランドのそばで続けるためにつくった会社です。',
    't.k': '2026年5月、ブランドマネージャー1,000人の前で語った三つの約束',
    't1.h': '形より処方', 't1.p': '流行の形だけをまねた製品はリオーダーされません。ブランドと市場に合う処方から設計します。',
    't2.h': '言葉よりデータ', 't2.p': '輸送中の温度まで測り、品質を実測データで証明します。',
    't3.h': '不便から次へ', 't3.p': '次のヒットは、いま売れている製品の不便を直すところから始まります。',
    'ct.p': 'つくりたい製品をお聞かせください。<br>ブリーフを受け取ってから2営業日以内にご返信します。', 'ct.btn': 'メールを送る',
    'i.co': '会社名', 'i.addr': '所在地', 'i.addrv': 'ソウル特別市瑞草区瑞草大路398、608号', 'i.mail': 'メール', 'i.ig': 'Instagram',
  },
};
const LABEL = { ko: '언어', en: 'Language', ja: '言語' };

// Each language has its own address (/, /en/, /ja/) so search engines can show the right one per country.
const fromPath = location.pathname.startsWith('/en/') ? 'en' : location.pathname.startsWith('/ja/') ? 'ja' : 'ko';
const asked = new URLSearchParams(location.search).get('lang');
if((asked === 'en' || asked === 'ja' || asked === 'ko') && asked !== fromPath){
  location.replace((asked === 'ko' ? '/' : '/' + asked + '/') + location.hash);
}
let lang = fromPath;
try { localStorage.setItem('jl-lang', lang); } catch(e){}
document.documentElement.lang = lang;
if(T[lang]){
  const d = T[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => { const v = d[el.dataset.i18n]; if(v != null) el.innerHTML = v; });
}
document.querySelectorAll('.lang a').forEach(a => { a.toggleAttribute('aria-current', a.dataset.l === lang); });
const g = document.querySelector('.lang'); if(g) g.setAttribute('aria-label', LABEL[lang]);
export const currentLang = lang;
