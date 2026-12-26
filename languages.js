'use strict';

// Offered languages: those Apple Translation on the Mac covers (checked 25 Dec 2026), in the order of research/2026-12-23-languages-gemini.txt (an estimate of
// use in Australian Adventist churches, not a count). Everything but en and es is a draft that
// no native speaker has checked. Each row follows KEYS, then the made-up demo captions.
(() => {
  const KEYS = ['title', 'captions', 'menu', 'close', 'language', 'size', 'smaller', 'larger', 'theme', 'auto',
    'light', 'dark', 'aboutTitle', 'about', 'latest', 'ending', 'midnight', 'cleared', 'waiting'];
  const DATA = [
    ['en', 'English', 'en-AU',
      ['Live captions (Demo)', 'Captions', 'Menu', 'Close', 'Language', 'Text size', 'Smaller text', 'Larger text', 'Theme', 'Auto', 'Light', 'Dark', 'About and privacy',
        'This is a machine translation and may contain mistakes. No audio or captions are saved. This phone only remembers your language, text size, theme and layout. Bible chapters are loaded from this page’s web host. The translations are the World English Bible and the Reina-Valera 1909, both in the public domain.',
        'Latest', 'The talk has ended. Captions stay until (Sydney time):', 'The talk has ended. Captions stay until midnight tonight.', 'Captions cleared.', 'Waiting for the talk to start…'],
      ['Good morning everyone, what a joy to see you here.', 'Today I want to talk to you about patience.', 'Think of a gardener who plants a small seed.', 'He waters it, cares for it and waits with trust.', 'Hope grows slowly, but it grows.', 'May you all have a week full of peace.']],
    ['zh', '简体中文', 'zh-CN',
      ['实时字幕（演示）', '字幕', '菜单', '关闭', '语言', '文字大小', '缩小文字', '放大文字', '主题', '自动', '浅色', '深色', '说明与隐私',
        '这是机器翻译，可能有错误。不会保存任何录音或字幕。本手机只记住您的语言、文字大小、主题和版式。圣经章节从本页面所在的网站服务器载入。所用译本为 World English Bible 和 Reina-Valera 1909，两者均属公有领域。',
        '最新', '讲道已结束。字幕保留到（悉尼时间）：', '讲道已结束。字幕保留到今天午夜。', '字幕已清除。', '等待讲道开始…'],
      ['大家早上好，很高兴在这里见到你们。', '今天我想和大家谈谈忍耐。', '想一想一位种下一粒小种子的园丁。', '他浇水、照料，并满怀信心地等待。', '盼望成长得很慢，但它确实在成长。', '愿大家度过充满平安的一周。']],
    ['es', 'Español', 'es',
      ['Subtítulos en vivo (Demo)', 'Subtítulos', 'Menú', 'Cerrar', 'Idioma', 'Tamaño del texto', 'Texto más pequeño', 'Texto más grande', 'Tema', 'Automático', 'Claro', 'Oscuro', 'Información y privacidad',
        'Es una traducción automática y puede tener errores. No se guarda el audio ni los subtítulos. Este teléfono solo recuerda el idioma, el tamaño, el tema y el formato. Los capítulos de la Biblia se descargan del servidor de esta página. Las traducciones son la World English Bible y la Reina-Valera 1909, ambas de dominio público.',
        'Lo último', 'La charla terminó. Los subtítulos quedan hasta (hora de Sídney):', 'La charla terminó. Los subtítulos quedan hasta la medianoche de hoy.', 'Subtítulos borrados.', 'Esperando a que empiece la charla…'],
      ['Buenos días a todos, qué alegría verlos aquí.', 'Hoy quiero hablarles sobre la paciencia.', 'Piensen en un jardinero que planta una semilla pequeña.', 'La riega, la cuida y espera con confianza.', 'La esperanza crece despacio, pero crece.', 'Que tengan todos una semana llena de paz.']],
    ['pt', 'Português', 'pt-BR',
      ['Legendas ao vivo (Demo)', 'Legendas', 'Menu', 'Fechar', 'Idioma', 'Tamanho do texto', 'Texto menor', 'Texto maior', 'Tema', 'Automático', 'Claro', 'Escuro', 'Sobre e privacidade',
        'Esta é uma tradução automática e pode conter erros. Nenhum áudio ou legenda é salvo. Este celular só lembra o idioma, o tamanho do texto, o tema e o formato. Os capítulos da Bíblia são carregados do servidor desta página. As traduções são a World English Bible e a Reina-Valera 1909, ambas em domínio público.',
        'Mais recente', 'A mensagem terminou. As legendas ficam até (hora de Sydney):', 'A mensagem terminou. As legendas ficam até a meia-noite de hoje.', 'Legendas apagadas.', 'Aguardando o início da mensagem…'],
      ['Bom dia a todos, que alegria ver vocês aqui.', 'Hoje quero falar sobre a paciência.', 'Pensem num jardineiro que planta uma pequena semente.', 'Ele rega, cuida e espera com confiança.', 'A esperança cresce devagar, mas cresce.', 'Que todos tenham uma semana cheia de paz.']],
    ['ko', '한국어', 'ko-KR',
      ['실시간 자막 (데모)', '자막', '메뉴', '닫기', '언어', '글자 크기', '글자 작게', '글자 크게', '테마', '자동', '밝게', '어둡게', '안내 및 개인정보',
        '기계 번역이므로 오류가 있을 수 있습니다. 음성과 자막은 저장되지 않습니다. 이 휴대폰은 언어, 글자 크기, 테마, 글 배치만 기억합니다. 성경 본문은 이 페이지의 웹 서버에서 불러옵니다. 번역본은 World English Bible과 Reina-Valera 1909이며, 둘 다 퍼블릭 도메인입니다.',
        '최신', '설교가 끝났습니다. 자막 유지 시간 (시드니 시간):', '설교가 끝났습니다. 자막은 오늘 자정까지 유지됩니다.', '자막이 지워졌습니다.', '설교 시작을 기다리는 중…'],
      ['여러분 좋은 아침입니다. 이곳에서 뵙게 되어 기쁩니다.', '오늘은 인내에 대해 말씀드리려고 합니다.', '작은 씨앗을 심는 정원사를 생각해 보십시오.', '그는 물을 주고 돌보며 믿음으로 기다립니다.', '소망은 천천히 자라지만, 분명히 자랍니다.', '평안이 가득한 한 주 되시기 바랍니다.']],
    ['yue', '廣東話', 'zh-HK',
      ['即時字幕（示範）', '字幕', '選單', '關閉', '語言', '文字大小', '縮細文字', '放大文字', '主題', '自動', '淺色', '深色', '說明同私隱',
        '呢個係機器翻譯，可能會有錯。唔會儲存任何錄音或者字幕。呢部電話只會記住你嘅語言、文字大小、主題同版面。聖經章節會由呢個網頁嘅伺服器載入。譯本係 World English Bible 同 Reina-Valera 1909，兩個都屬於公有領域。',
        '最新', '講道完咗。字幕會保留到（悉尼時間）：', '講道完咗。字幕會保留到今晚午夜。', '字幕已經清除。', '等緊講道開始…'],
      ['大家早晨，好開心喺度見到你哋。', '今日我想同大家講下忍耐。', '諗下一個種落一粒細種子嘅園丁。', '佢淋水、照顧，並且有信心咁等。', '盼望生長得好慢，但係一直喺度生長。', '願大家有一個充滿平安嘅星期。']],
    ['ar', 'العربية', 'ar',
      ['ترجمة مباشرة (تجريبية)', 'الترجمة', 'القائمة', 'إغلاق', 'اللغة', 'حجم الخط', 'خط أصغر', 'خط أكبر', 'المظهر', 'تلقائي', 'فاتح', 'داكن', 'حول التطبيق والخصوصية',
        'هذه ترجمة آلية وقد تحتوي على أخطاء. لا يُحفظ أي صوت أو ترجمة. يتذكر هذا الهاتف اللغة وحجم الخط والمظهر والتخطيط فقط. تُحمَّل أصحاحات الكتاب المقدس من الخادم الذي يستضيف هذه الصفحة. الترجمتان هما World English Bible و Reina-Valera 1909، وكلتاهما في الملك العام.',
        'الأحدث', 'انتهت العظة. تبقى الترجمة حتى (بتوقيت سيدني):', 'انتهت العظة. تبقى الترجمة حتى منتصف الليلة.', 'تم مسح الترجمة.', 'في انتظار بدء العظة…'],
      ['صباح الخير جميعاً، يسعدني أن أراكم هنا.', 'أريد أن أحدثكم اليوم عن الصبر.', 'تخيلوا بستانياً يزرع بذرة صغيرة.', 'يسقيها ويعتني بها وينتظر بثقة.', 'الرجاء ينمو ببطء، لكنه ينمو.', 'أتمنى لكم أسبوعاً مليئاً بالسلام.']],
    ['vi', 'Tiếng Việt', 'vi',
      ['Phụ đề trực tiếp (Thử)', 'Phụ đề', 'Trình đơn', 'Đóng', 'Ngôn ngữ', 'Cỡ chữ', 'Chữ nhỏ hơn', 'Chữ lớn hơn', 'Giao diện', 'Tự động', 'Sáng', 'Tối', 'Giới thiệu và quyền riêng tư',
        'Đây là bản dịch máy và có thể có lỗi. Không lưu âm thanh hay phụ đề. Điện thoại này chỉ ghi nhớ ngôn ngữ, cỡ chữ, giao diện và bố cục. Các chương Kinh Thánh được tải từ máy chủ của trang này. Hai bản dịch là World English Bible và Reina-Valera 1909, đều thuộc phạm vi công cộng.',
        'Mới nhất', 'Bài giảng đã kết thúc. Phụ đề còn đến (giờ Sydney):', 'Bài giảng đã kết thúc. Phụ đề còn đến nửa đêm nay.', 'Đã xóa phụ đề.', 'Đang chờ bài giảng bắt đầu…'],
      ['Chào buổi sáng mọi người, thật vui được gặp quý vị ở đây.', 'Hôm nay tôi muốn nói về sự kiên nhẫn.', 'Hãy nghĩ về một người làm vườn gieo một hạt giống nhỏ.', 'Ông tưới, chăm sóc và chờ đợi với lòng tin.', 'Hy vọng lớn lên chậm, nhưng vẫn lớn lên.', 'Chúc quý vị một tuần đầy bình an.']],
    ['hi', 'हिन्दी', 'hi',
      ['लाइव कैप्शन (डेमो)', 'कैप्शन', 'मेनू', 'बंद करें', 'भाषा', 'अक्षर का आकार', 'छोटे अक्षर', 'बड़े अक्षर', 'थीम', 'स्वतः', 'हल्का', 'गहरा', 'जानकारी और निजता',
        'यह मशीनी अनुवाद है और इसमें गलतियाँ हो सकती हैं। कोई ऑडियो या कैप्शन सहेजा नहीं जाता। यह फ़ोन केवल भाषा, अक्षर का आकार, थीम और लेआउट याद रखता है। बाइबल के अध्याय इस पेज के वेब सर्वर से लोड होते हैं। अनुवाद World English Bible और Reina-Valera 1909 हैं, दोनों सार्वजनिक डोमेन में हैं।',
        'नवीनतम', 'उपदेश समाप्त हुआ। कैप्शन इस समय तक रहेंगे (सिडनी समय):', 'उपदेश समाप्त हुआ। कैप्शन आज आधी रात तक रहेंगे।', 'कैप्शन हटा दिए गए।', 'उपदेश शुरू होने की प्रतीक्षा है…'],
      ['सभी को सुप्रभात, आपको यहाँ देखकर बड़ी खुशी हुई।', 'आज मैं आपसे धीरज के बारे में बात करना चाहता हूँ।', 'एक माली के बारे में सोचिए जो एक छोटा बीज बोता है।', 'वह उसे सींचता है, देखभाल करता है और भरोसे से इंतज़ार करता है।', 'आशा धीरे बढ़ती है, पर बढ़ती है।', 'आप सबका सप्ताह शांति से भरा हो।']],
    ['fr', 'Français', 'fr',
      ['Sous-titres en direct (Démo)', 'Sous-titres', 'Menu', 'Fermer', 'Langue', 'Taille du texte', 'Texte plus petit', 'Texte plus grand', 'Thème', 'Auto', 'Clair', 'Sombre', 'Informations et confidentialité',
        'Ceci est une traduction automatique qui peut contenir des erreurs. Aucun son ni sous-titre n’est enregistré. Ce téléphone ne retient que la langue, la taille du texte, le thème et la disposition. Les chapitres de la Bible sont chargés depuis l’hébergeur de cette page. Les traductions sont la World English Bible et la Reina-Valera 1909, toutes deux dans le domaine public.',
        'Dernier', 'Le message est terminé. Les sous-titres restent jusqu’à (heure de Sydney) :', 'Le message est terminé. Les sous-titres restent jusqu’à minuit ce soir.', 'Sous-titres effacés.', 'En attente du début du message…'],
      ['Bonjour à tous, quelle joie de vous voir ici.', 'Aujourd’hui, je veux vous parler de la patience.', 'Pensez à un jardinier qui plante une petite graine.', 'Il l’arrose, en prend soin et attend avec confiance.', 'L’espérance grandit lentement, mais elle grandit.', 'Que votre semaine soit remplie de paix.']],
    ['ind', 'Bahasa Indonesia', 'id',
      ['Teks langsung (Demo)', 'Teks', 'Menu', 'Tutup', 'Bahasa', 'Ukuran teks', 'Teks lebih kecil', 'Teks lebih besar', 'Tema', 'Otomatis', 'Terang', 'Gelap', 'Tentang dan privasi',
        'Ini terjemahan mesin dan mungkin mengandung kesalahan. Tidak ada audio atau teks yang disimpan. Ponsel ini hanya mengingat bahasa, ukuran teks, tema, dan tata letak. Pasal Alkitab dimuat dari server web halaman ini. Terjemahannya adalah World English Bible dan Reina-Valera 1909, keduanya berada di domain publik.',
        'Terbaru', 'Khotbah sudah selesai. Teks tetap tampil sampai (waktu Sydney):', 'Khotbah sudah selesai. Teks tetap tampil sampai tengah malam ini.', 'Teks sudah dihapus.', 'Menunggu khotbah dimulai…'],
      ['Selamat pagi semuanya, senang sekali bertemu Anda di sini.', 'Hari ini saya ingin berbicara tentang kesabaran.', 'Bayangkan seorang tukang kebun yang menanam benih kecil.', 'Ia menyiramnya, merawatnya, dan menunggu dengan percaya.', 'Harapan tumbuh perlahan, tetapi tumbuh.', 'Semoga minggu Anda penuh damai.']]
  ];

  // Layout heading, then the two choices.
  const LAYOUT = {
    en: ['Layout', 'Lines', 'Paragraph'], zh: ['版式', '分行', '段落'],
    es: ['Formato', 'Líneas', 'Párrafo'],
    pt: ['Formato', 'Linhas', 'Parágrafo'], ko: ['글 배치', '줄 나눔', '문단'], yue: ['版面', '分行', '段落'],

    ar: ['التخطيط', 'أسطر', 'فقرة'], vi: ['Bố cục', 'Từng dòng', 'Đoạn văn'], hi: ['लेआउट', 'पंक्तियाँ', 'अनुच्छेद'],
    fr: ['Disposition', 'Lignes', 'Paragraphe'],
    ind: ['Tata letak', 'Baris', 'Paragraf']
  };

  // Verse view heading, then the two choices.
  const VERSE = {
    en: ['Bible verse', 'Split screen', 'Window'], zh: ['经文', '分屏', '弹窗'],
    es: ['Versículo', 'Pantalla dividida', 'Ventana'],
    pt: ['Versículo', 'Tela dividida', 'Janela'], ko: ['성경 구절', '화면 분할', '팝업 창'], yue: ['經文', '分割畫面', '彈出視窗'],
    ar: ['الآية', 'شاشة مقسومة', 'نافذة'], vi: ['Câu Kinh Thánh', 'Chia màn hình', 'Cửa sổ'], hi: ['बाइबल पद', 'विभाजित स्क्रीन', 'विंडो'],
    fr: ['Verset', 'Écran partagé', 'Fenêtre'],
    ind: ['Ayat', 'Layar terbagi', 'Jendela']
  };

  const TEXT = {};
  for (const [code, name, locale, strings, demo] of DATA) {
    TEXT[code] = { name, locale, demo, extra: strings.length - KEYS.length };
    KEYS.forEach((key, i) => { TEXT[code][key] = strings[i]; });
    [TEXT[code].layout, TEXT[code].lines, TEXT[code].paragraph] = LAYOUT[code];
    [TEXT[code].verseView, TEXT[code].split, TEXT[code].window] = VERSE[code];
  }

  if (typeof module === 'object') module.exports = { TEXT, KEYS: [...KEYS, 'layout', 'lines', 'paragraph', 'verseView', 'split', 'window'] };
  else Object.defineProperty(window, 'LANGUAGE_TEXT', { value: TEXT });
})();

for (const t of Object.values(window.LANGUAGE_TEXT)) t.title = t.title.replace(/ *[(（][^)）]*[)）]$/, '');
