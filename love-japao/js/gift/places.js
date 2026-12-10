/* Love Cupido · gift builder · busca de lugares (funções puras, sem DOM e sem textos de interface)
   Gazetteer offline embutido (capitais e destinos do Brasil, Japão e Coreia, capitais do mundo e cidades
   turísticas) + busca sem acento/caixa por prefixo, palavra e aproximação (erros de digitação), com ranking
   por popularidade. Também: fuso provável de um ponto (vizinho mais próximo), e a consulta online ao
   OpenStreetMap Nominatim (opcional, com tempo-limite e no máximo 1 pedido por segundo).
   Sem textos de interface: as cópias em japonês e coreano do site reusam este arquivo; nomes por idioma
   vêm de names.pt / names.ja / names.ko de cada lugar.
   Linha de dados: nome|pt|ja|ko|alternativos(;)|país|região|lat|lng|popularidade 1-9|índice do fuso (base 36)
   Uso: window.LCGiftPlaces (navegador) ou require('./places.js') (Node). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LCGiftPlaces = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TZ = ["Europe/Madrid","America/Argentina/Buenos_Aires","Asia/Dubai","Asia/Tokyo","Europe/Lisbon","Europe/London","America/New_York","Europe/Paris","America/Sao_Paulo","Europe/Rome","Asia/Seoul","Europe/Amsterdam","Europe/Athens","Asia/Bangkok","America/Argentina/Salta","Asia/Shanghai","Europe/Berlin","Europe/Budapest","Africa/Cairo","America/Cancun","Africa/Johannesburg","America/Lima","America/Noronha","America/Fortaleza","Asia/Hong_Kong","Europe/Istanbul","America/Los_Angeles","America/Maceio","America/Manaus","Africa/Casablanca","America/Mexico_City","America/Recife","Europe/Prague","America/Santo_Domingo","America/Bahia","America/Santiago","Asia/Singapore","Australia/Sydney","America/Toronto","Europe/Vienna","Asia/Kolkata","America/Santarem","Pacific/Auckland","America/Belem","America/Bogota","America/Campo_Grande","Europe/Brussels","America/Chicago","Europe/Copenhagen","America/Cuiaba","Asia/Makassar","Asia/Qatar","Europe/Dublin","Europe/Zagreb","Europe/Zurich","America/Phoenix","Asia/Ho_Chi_Minh","America/Havana","Pacific/Honolulu","Asia/Jerusalem","Asia/Kuala_Lumpur","Asia/Macau","Indian/Maldives","Australia/Melbourne","America/Argentina/Mendoza","America/Montevideo","Europe/Moscow","America/Aruba","Europe/Stockholm","Asia/Taipei","America/Argentina/Ushuaia","America/Vancouver","Europe/Vatican","America/Edmonton","America/Boa_Vista","Pacific/Tahiti","Asia/Manila","Australia/Brisbane","America/Merida","America/Argentina/Rio_Gallegos","Atlantic/Madeira","Europe/Helsinki","Europe/Warsaw","America/La_Paz","America/Mazatlan","Europe/Monaco","America/Jamaica","America/Nassau","Europe/Oslo","America/Araguaina","America/Panama","Australia/Perth","Asia/Amman","Atlantic/Azores","Indian/Mauritius","America/Porto_Velho","Pacific/Galapagos","America/Argentina/Cordoba","America/Guayaquil","Atlantic/Reykjavik","America/Rio_Branco","America/Puerto_Rico","Asia/Phnom_Penh","Atlantic/Canary","America/Punta_Arenas","America/Curacao","America/Denver","Africa/Dar_es_Salaam","Australia/Adelaide","America/Asuncion","Asia/Beirut","Europe/Belgrade","Asia/Hebron","America/Barbados","Europe/Bucharest","America/Caracas","Asia/Colombo","Pacific/Easter","Asia/Jakarta","Asia/Kathmandu","Europe/Podgorica","Europe/Kyiv","Europe/Ljubljana","Africa/Luanda","Asia/Vientiane","Europe/Luxembourg","Africa/Nairobi","Africa/Maputo","Pacific/Fiji","Atlantic/Cape_Verde","Europe/Riga","Asia/Riyadh","America/Costa_Rica","Europe/Sofia","Europe/Tallinn","Asia/Tbilisi","Australia/Darwin","Europe/Malta","Indian/Mahe","Africa/Harare","Europe/Vilnius","Africa/Accra","Africa/Addis_Ababa","Africa/Algiers","Asia/Almaty","Europe/Andorra","America/Guatemala","Asia/Yangon","Asia/Baku","Europe/Bratislava","America/St_Lucia","Africa/Dakar","Asia/Dhaka","Europe/Gibraltar","Asia/Kuwait","Africa/Lagos","Asia/Bahrain","Europe/Minsk","Asia/Muscat","Asia/Nicosia","Europe/Skopje","America/Argentina/Catamarca","Asia/Pyongyang","Asia/Samarkand","Europe/San_Marino","Europe/Sarajevo","Africa/Sao_Tome","Asia/Tashkent","Asia/Tehran","Europe/Tirane","Africa/Tunis","Asia/Ulaanbaatar","Asia/Yerevan","Indian/Antananarivo","Pacific/Apia","Asia/Ashgabat","Africa/Asmara","Asia/Baghdad","Africa/Bamako","Asia/Brunei","Africa/Bangui","Africa/Banjul","America/St_Kitts","America/Belize","Asia/Bishkek","Africa/Bissau","Africa/Brazzaville","Europe/Chisinau","Africa/Conakry","Asia/Damascus","Asia/Dili","Africa/Djibouti","Asia/Dushanbe","Africa/Freetown","Pacific/Funafuti","Africa/Gaborone","America/Guyana","Africa/Bujumbura","Pacific/Guadalcanal","Asia/Karachi","Africa/Juba","Asia/Kabul","Africa/Kampala","Africa/Khartoum","Africa/Kigali","America/St_Vincent","Africa/Kinshasa","Africa/Libreville","Africa/Blantyre","Africa/Lome","Africa/Lusaka","Pacific/Majuro","Africa/Malabo","America/Managua","Africa/Maseru","Africa/Mbabane","Africa/Mogadishu","Africa/Monrovia","Indian/Comoro","Africa/Ndjamena","Pacific/Palau","Africa/Niamey","Africa/Nouakchott","Pacific/Tongatapu","Africa/Ouagadougou","Pacific/Pohnpei","America/Paramaribo","Pacific/Port_Moresby","Pacific/Efate","America/Port_of_Spain","America/Port-au-Prince","Africa/Porto-Novo","America/Dominica","America/El_Salvador","Asia/Aden","America/Grenada","America/Antigua","Pacific/Tarawa","America/Tegucigalpa","Asia/Thimphu","Africa/Tripoli","Europe/Vaduz","Africa/Windhoek","Africa/Abidjan","Africa/Douala","Pacific/Nauru","Pacific/Guam","Pacific/Saipan","Pacific/Noumea","America/Yellowknife"];
  const DATA = `
Barcelona||バルセロナ|바르셀로나|Sagrada Família;Sagrada Familia;BCN;Park Güell|ES|Cataluña|41.3874|2.1686|9|0
Buenos Aires||ブエノスアイレス|부에노스아이레스|BA;Baires;Caminito;Obelisco;Puerto Madero|AR|Buenos Aires|-34.6037|-58.3816|9|1
Dubai||ドバイ|두바이|دبي;Burj Khalifa;Dubái|AE|Dubai|25.2048|55.2708|9|2
Kyoto|Quioto|京都|교토|きょうと;Kioto;Kyōto;Fushimi Inari;Kiyomizu;Kiyomizu-dera;Kinkakuji;Arashiyama;Gion;祇園;ぎおん;清水寺;金閣寺;鴨川;kyouto|JP|Kyoto|35.0116|135.7681|9|3
Lisbon|Lisboa|リスボン|리스본|Belém;Alfama;Torre de Belém|PT|Lisboa|38.7223|-9.1393|9|4
London|Londres|ロンドン|런던|Big Ben;London Eye;Buckingham;Londra|GB|England|51.5074|-0.1278|9|5
Madrid||マドリード|마드리드|Prado|ES|Comunidad de Madrid|40.4168|-3.7038|9|0
New York|Nova York|ニューヨーク|뉴욕|NYC;Nova Iorque;Manhattan;Times Square;Estátua da Liberdade;NY;マンハッタン|US|NY|40.7128|-74.006|9|6
Orlando||オーランド|올랜도|Disney World;Walt Disney World;Universal Orlando|US|FL|28.5383|-81.3792|9|6
Osaka||大阪|오사카|おおさか;Ōsaka;Osaca;Dotonbori;Namba;Umeda;Universal Studios Japan;USJ;難波;なんば;梅田;うめだ;道頓堀;どうとんぼり;心斎橋;ユニバ;ユニバーサル・スタジオ・ジャパン;京セラドーム;oosaka|JP|Osaka|34.6937|135.5023|9|3
Paris||パリ|파리|Torre Eiffel;Eiffel Tower;Louvre;Champs-Élysées;エッフェル塔;ルーブル|FR|Île-de-France|48.8566|2.3522|9|7
Rio de Janeiro||リオデジャネイロ|리우데자네이루|Rio|BR|RJ|-22.9068|-43.1729|9|8
Rome|Roma|ローマ|로마|Coliseu;Colosseum;Fontana di Trevi|IT|Lazio|41.9028|12.4964|9|9
Seoul|Seul|ソウル|서울|Soul;Gyeongbokgung;N Seoul Tower;Namsan;そうる;明洞;ミョンドン;弘大;ホンデ;江南;カンナム|KR|Seoul|37.5665|126.978|9|a
São Paulo||サンパウロ|상파울루|Sampa;Sao Paulo|BR|SP|-23.5505|-46.6333|9|8
Tokyo|Tóquio|東京|도쿄|とうきょう;Tokio;Toquio;Tōkyō;Tokyo Tower;Skytree;東京タワー;スカイツリー;東京スカイツリー;東京駅;丸の内;toukyou|JP|Tokyo|35.6812|139.7671|9|3
Amsterdam|Amsterdã|アムステルダム|암스테르담|Amsterdão|NL|Noord-Holland|52.3676|4.9041|8|b
Athens|Atenas|アテネ|아테네|Αθήνα;Athina;Acrópole;Acropolis|GR|Attica|37.9838|23.7275|8|c
Bangkok||バンコク|방콕|กรุงเทพมหานคร;Krung Thep;Banguecoque|TH||13.7563|100.5018|8|d
Bariloche||バリローチェ|바릴로체|San Carlos de Bariloche|AR|Río Negro|-41.1335|-71.3103|8|e
Beijing|Pequim|北京|베이징|北京;Peking;Pekin;Cidade Proibida;Forbidden City;Grande Muralha;Great Wall|CN|Beijing|39.9042|116.4074|8|f
Belo Horizonte||ベロオリゾンテ|벨루오리존치|BH;Beagá|BR|MG|-19.9167|-43.9345|8|8
Berlin|Berlim|ベルリン|베를린|Portão de Brandemburgo;Brandenburger Tor|DE|Berlin|52.52|13.405|8|g
Brasília||ブラジリア|브라질리아|Brasilia|BR|DF|-15.7939|-47.8828|8|8
Budapest|Budapeste|ブダペスト|부다페스트||HU||47.4979|19.0402|8|h
Busan||釜山|부산|プサン;Pusan;Gamcheon;Jagalchi;ぷさん|KR|Busan|35.1796|129.0756|8|a
Búzios||ブジオス|부지우스|Armação dos Búzios;Buzios|BR|RJ|-22.7469|-41.8817|8|8
Cairo||カイロ|카이로|القاهرة;Khan el-Khalili|EG||30.0444|31.2357|8|i
Cancún||カンクン|칸쿤|Cancun|MX|Quintana Roo|21.1619|-86.8515|8|j
Cape Town|Cidade do Cabo|ケープタウン|케이프타운|Kaapstad;Table Mountain;Montanha da Mesa|ZA|Western Cape|-33.9249|18.4241|8|k
Cataratas do Iguaçu||イグアスの滝|이구아수 폭포|Iguaçu Falls;Iguazu Falls;Cataratas|BR|PR|-25.6953|-54.4367|8|8
Curitiba||クリチバ|쿠리치바||BR|PR|-25.4284|-49.2733|8|8
Cusco||クスコ|쿠스코|Cuzco;Vale Sagrado;Sacred Valley|PE|Cusco|-13.532|-71.9675|8|l
Fernando de Noronha||フェルナンド・デ・ノローニャ|페르난두지노로냐|Noronha|BR|PE|-3.8547|-32.4244|8|m
Florence|Florença|フィレンツェ|피렌체|Firenze|IT|Toscana|43.7696|11.2558|8|9
Florianópolis||フロリアノポリス|플로리아노폴리스|Floripa|BR|SC|-27.5954|-48.548|8|8
Fortaleza||フォルタレザ|포르탈레자||BR|CE|-3.7319|-38.5267|8|n
Foz do Iguaçu||フォス・ド・イグアス|포스두이구아수|Foz;Iguaçu|BR|PR|-25.5469|-54.5882|8|8
Gramado||グラマド|그라마두||BR|RS|-29.3786|-50.8739|8|8
Hiroshima|Hiroxima|広島|히로시마|ひろしま;Hiroshima Peace Memorial;Atomic Bomb Dome;Genbaku Dome;原爆ドーム;宮島口|JP|Hiroshima|34.3853|132.4553|8|3
Hong Kong||香港|홍콩|香港;HK;Kowloon;Victoria Peak;ほんこん;ホンコン|HK||22.3193|114.1694|8|o
Istanbul|Istambul|イスタンブール|이스탄불|İstanbul;Constantinopla;Hagia Sophia;Santa Sofia|TR||41.0082|28.9784|8|p
Jeju Island|Ilha de Jeju|済州島|제주도|チェジュ島;Jeju;Cheju;Jejudo;Hallasan;漢拏山;한라산|KR|Jeju|33.3846|126.5535|8|a
Jericoacoara||ジェリコアコアラ|제리코아코아라|Jeri;Vila de Jericoacoara|BR|CE|-2.7975|-40.5136|8|n
Las Vegas||ラスベガス|라스베이거스|Vegas;The Strip|US|NV|36.1699|-115.1398|8|q
Los Angeles||ロサンゼルス|로스앤젤레스|LA;L.A.;Hollywood;Santa Monica;Beverly Hills|US|CA|34.0522|-118.2437|8|q
Maceió||マセイオ|마세이오||BR|AL|-9.6658|-35.7353|8|r
Machu Picchu||マチュ・ピチュ|마추픽추|Aguas Calientes;Machu Pichu;Machupicchu|PE|Cusco|-13.1631|-72.545|8|l
Manaus||マナウス|마나우스||BR|AM|-3.119|-60.0217|8|s
Marrakesh|Marrakech|マラケシュ|마라케시|مراكش;Jemaa el-Fna|MA||31.6295|-7.9811|8|t
Mexico City|Cidade do México|メキシコシティ|멕시코시티|Ciudad de México;CDMX;México DF;Teotihuacan|MX|CDMX|19.4326|-99.1332|8|u
Miami||マイアミ|마이애미|Miami Beach;South Beach|US|FL|25.7617|-80.1918|8|6
Milan|Milão|ミラノ|밀라노|Milano|IT|Lombardia|45.4642|9.19|8|9
Naha||那覇|나하|なは;Okinawa;沖縄;Kokusai Street;Shuri Castle;Shurijo;おきなわ;国際通り;首里城|JP|Okinawa|26.2124|127.6809|8|3
Nara||奈良|나라|なら;Todaiji;Tōdai-ji;Nara Park;Deer Park|JP|Nara|34.6851|135.8048|8|3
Natal||ナタール|나타우||BR|RN|-5.7945|-35.211|8|n
Porto||ポルト|포르투|Oporto;Ribeira|PT|Porto|41.1579|-8.6291|8|4
Porto Alegre||ポルト・アレグレ|포르투알레그리|POA|BR|RS|-30.0346|-51.2177|8|8
Porto de Galinhas||ポルト・デ・ガリーニャス|포르투지갈리냐스||BR|PE|-8.505|-35.005|8|v
Prague|Praga|プラハ|프라하|Praha|CZ||50.0755|14.4378|8|w
Punta Cana||プンタ・カナ|푼타카나|Bávaro;Bavaro|DO|La Altagracia|18.5601|-68.3725|8|x
Recife||レシフェ|헤시피||BR|PE|-8.0539|-34.8811|8|v
Salvador||サルヴァドール|사우바도르|Salvador da Bahia;São Salvador|BR|BA|-12.9714|-38.5014|8|y
San Francisco|São Francisco|サンフランシスコ|샌프란시스코|SF;Golden Gate|US|CA|37.7749|-122.4194|8|q
Santiago||サンティアゴ|산티아고|Santiago de Chile|CL|Región Metropolitana|-33.4489|-70.6693|8|z
Santorini||サントリーニ島|산토리니|Σαντορίνη;Thira;Fira;Oia|GR|South Aegean|36.4166|25.4317|8|c
Sapporo||札幌|삿포로|さっぽろ;Susukino;Odori Park;Snow Festival;北海道;ほっかいどう;すすきの;大通公園;さっぽろ雪まつり|JP|Hokkaido|43.0618|141.3545|8|3
Seville|Sevilha|セビリア|세비야|Sevilla|ES|Andalucía|37.3891|-5.9845|8|0
Shanghai|Xangai|上海|상하이|上海;Bund|CN|Shanghai|31.2304|121.4737|8|f
Singapore|Singapura|シンガポール|싱가포르|新加坡;Cingapura;Marina Bay|SG||1.3521|103.8198|8|10
Sydney||シドニー|시드니|Sidney;Opera House;Ópera de Sydney;Bondi|AU|NSW|-33.8688|151.2093|8|11
Toronto||トロント|토론토|CN Tower|CA|ON|43.6532|-79.3832|8|12
Venice|Veneza|ヴェネツィア|베네치아|Venezia;Venedig;ベネチア;ヴェニス;ベニス|IT|Veneto|45.4408|12.3155|8|9
Vienna|Viena|ウィーン|빈|Wien;Schönbrunn|AT|Wien|48.2082|16.3738|8|13
Washington||ワシントンD.C.|워싱턴 D.C.|Washington DC;DC;Casa Branca;White House|US|DC|38.9072|-77.0369|8|6
Yokohama|Iocoama|横浜|요코하마|よこはま;Yocoama;Minato Mirai;みなとみらい;中華街;横浜中華街;赤レンガ倉庫|JP|Kanagawa|35.4437|139.638|8|3
Abu Dhabi||アブダビ|아부다비|أبو ظبي;Abu Dabi;Sheikh Zayed Mosque|AE|Abu Dhabi|24.4539|54.3773|7|2
Agra||アーグラ|아그라|Taj Mahal|IN|Uttar Pradesh|27.1767|78.0081|7|14
Akihabara||秋葉原|아키하바라|あきはばら;Akiba|JP|Tokyo|35.6984|139.7731|7|3
Alter do Chão||アウテル・ド・ション|아우테르두상||BR|PA|-2.5036|-54.9536|7|15
Angra dos Reis||アングラ・ドス・ヘイス|앙그라두스헤이스|Angra|BR|RJ|-23.0067|-44.3181|7|8
Aracaju||アラカジュ|아라카주||BR|SE|-10.9472|-37.0731|7|r
Arraial d'Ajuda||||Arraial da Ajuda;Arraial d Ajuda;Arraial dAjuda|BR|BA|-16.492|-39.07|7|y
Arraial do Cabo||アハイアル・ド・カボ|아하이아우두카부||BR|RJ|-22.9661|-42.0278|7|8
Asakusa||浅草|아사쿠사|あさくさ;Senso-ji;Sensoji;浅草寺|JP|Tokyo|35.7148|139.7967|7|3
Auckland||オークランド|오클랜드||NZ||-36.8485|174.7633|7|16
Balneário Camboriú||||Camboriú;BC|BR|SC|-26.9906|-48.6347|7|8
Barreirinhas|||||BR|MA|-2.7469|-42.8264|7|n
Belém||ベレン|벨렝|Belém do Pará|BR|PA|-1.4558|-48.4902|7|17
Bogotá||ボゴタ|보고타|Bogota|CO|Bogotá DC|4.711|-74.0721|7|18
Bonito||ボニート|보니투||BR|MS|-21.1261|-56.4836|7|19
Boston||ボストン|보스턴||US|MA|42.3601|-71.0589|7|6
Brussels|Bruxelas|ブリュッセル|브뤼셀|Bruxelles;Brussel;Grand-Place;Atomium|BE||50.8503|4.3517|7|1a
Cabo Frio|||||BR|RJ|-22.8794|-42.0186|7|8
Campo Grande||カンポ・グランデ|캄푸그란지||BR|MS|-20.4697|-54.6201|7|19
Campos do Jordão|||||BR|SP|-22.7394|-45.5914|7|8
Canela|||||BR|RS|-29.3653|-50.8122|7|8
Cartagena||カルタヘナ|카르타헤나|Cartagena de Indias|CO|Bolívar|10.391|-75.4794|7|18
Chapada Diamantina||シャパーダ・ジアマンチーナ|샤파다 지아만치나||BR|BA|-12.5631|-41.3903|7|y
Chicago||シカゴ|시카고||US|IL|41.8781|-87.6298|7|1b
Copenhagen|Copenhague|コペンハーゲン|코펜하겐|København;Nyhavn|DK||55.6761|12.5683|7|1c
Cuiabá||クイアバ|쿠이아바||BR|MT|-15.6014|-56.0979|7|1d
Denpasar||デンパサール|덴파사르|Bali;Kuta;Seminyak;バリ島;ばりとう;クタ;スミニャック;バリ;ばり|ID|Bali|-8.6705|115.2126|7|1e
Disneyland Paris||ディズニーランド・パリ|디즈니랜드 파리|Chessy;Marne-la-Vallée;Euro Disney|FR|Île-de-France|48.8722|2.7758|7|7
Doha||ドーハ|도하|الدوحة|QA||25.2854|51.531|7|1f
Dublin||ダブリン|더블린|Baile Átha Cliath|IE||53.3498|-6.2603|7|1g
Dubrovnik||ドゥブロヴニク|두브로브니크||HR|Dubrovnik-Neretva|42.6507|18.0944|7|1h
Edinburgh|Edimburgo|エディンバラ|에든버러||GB|Scotland|55.9533|-3.1883|7|5
Fukuoka||福岡|후쿠오카|ふくおか;Hakata;博多;天神;てんじん;中洲|JP|Fukuoka|33.5904|130.4017|7|3
Gangnam||江南|강남|カンナム;Gangnam-gu;Kangnam;COEX|KR|Seoul|37.4979|127.0276|7|a
Geneva|Genebra|ジュネーブ|제네바|Genève;Genf|CH|Genève|46.2044|6.1432|7|1i
Ginza||銀座|긴자|ぎんざ|JP|Tokyo|35.6717|139.765|7|3
Giza|Gizé|ギザ|기자|الجيزة;Pirâmides de Gizé;Pyramids of Giza;Esfinge|EG||29.9792|31.1342|7|i
Goiânia||ゴイアニア|고이아니아||BR|GO|-16.6869|-49.2648|7|8
Granada||グラナダ|그라나다|Alhambra|ES|Andalucía|37.1773|-3.5986|7|0
Grand Canyon||グランドキャニオン|그랜드캐니언|Grand Canyon Village;Grand Canyon National Park;Grande Cânion|US|AZ|36.0544|-112.1401|7|1j
Gyeongju||慶州|경주|キョンジュ;Kyongju;Bulguksa;Seokguram|KR|North Gyeongsang|35.8562|129.2247|7|a
Göreme||ギョレメ|괴레메|Capadócia;Cappadocia;Kapadokya;Goreme|TR|Nevşehir|38.6431|34.8289|7|p
Haeundae||海雲台|해운대|ヘウンデ;Haeundae Beach|KR|Busan|35.1587|129.1604|7|a
Hakodate||函館|하코다테|はこだて;Mt Hakodate;Goryokaku|JP|Hokkaido|41.7737|140.7266|7|3
Hakone||箱根|하코네|はこね;Lake Ashi;Ashinoko;Owakudani;Hakone Yumoto|JP|Kanagawa|35.2324|139.1069|7|3
Hanoi|Hanói|ハノイ|하노이|Hà Nội|VN||21.0278|105.8342|7|1k
Havana||ハバナ|아바나|La Habana;Habana|CU||23.1136|-82.3666|7|1l
Hongdae||弘大|홍대|ホンデ;Hongik;Hongdae Street|KR|Seoul|37.5563|126.9236|7|a
Honolulu||ホノルル|호놀룰루|Waikiki;Oahu;Havaí;Hawaii;ハワイ;はわい;ワイキキ;わいきき;オアフ;オアフ島;Hawai|US|HI|21.3069|-157.8583|7|1m
Ibiza||イビサ島|이비사|Eivissa;Ibiza Town|ES|Islas Baleares|38.9067|1.4206|7|0
Ilha Grande||イーリャ・グランデ|일랴그란지|Abraão;Vila do Abraão|BR|RJ|-23.14|-44.1686|7|8
Ilhabela|||||BR|SP|-23.7781|-45.3581|7|8
Incheon||仁川|인천|インチョン;Inchon;Incheon Airport;Songdo|KR|Incheon|37.4563|126.7052|7|a
Ishigaki||石垣|이시가키|いしがき;Ishigakijima;石垣島;Yaeyama|JP|Okinawa|24.3448|124.1572|7|3
Itacaré|||||BR|BA|-14.2775|-38.9967|7|y
Jeju City|Cidade de Jeju|済州市|제주시|チェジュ市;Cheju City;Jeju-si|KR|Jeju|33.4996|126.5312|7|a
Jerusalem|Jerusalém|エルサレム|예루살렘|ירושלים;القدس;Muro das Lamentações;Western Wall|IL||31.7683|35.2137|7|1n
João Pessoa||ジョアン・ペソア|주앙페소아||BR|PB|-7.1195|-34.845|7|n
Kamakura||鎌倉|가마쿠라|かまくら;Great Buddha;Daibutsu;Kotoku-in|JP|Kanagawa|35.319|139.5503|7|3
Kanazawa||金沢|가나자와|かなざわ;Kenrokuen;Higashi Chaya|JP|Ishikawa|36.5613|136.6562|7|3
Kawaguchiko||河口湖|가와구치코|かわぐちこ;Fujikawaguchiko;Lake Kawaguchi;Monte Fuji;Mt Fuji;Mount Fuji;Fuji;富士山;후지산;富士;ふじさん;富士五湖|JP|Yamanashi|35.4983|138.7686|7|3
Kobe||神戸|고베|こうべ;Kōbe;神戸ハーバーランド;北野|JP|Hyogo|34.6901|135.1955|7|3
Kuala Lumpur||クアラルンプール|쿠알라룸푸르|KL;Petronas Towers|MY||3.139|101.6869|7|1o
Lençóis Maranhenses||レンソイス・マラニャンセス|렌소이스 마라냥지스||BR|MA|-2.7469|-42.8264|7|n
Lima||リマ|리마|Miraflores|PE|Lima|-12.0464|-77.0428|7|l
Macau||マカオ|마카오|澳門;Macao|MO||22.1987|113.5439|7|1p
Malé||マレ|말레|Maldivas;Maldives;Male;モルディブ;もるでぃぶ|MV||4.1755|73.5093|7|1q
Melbourne||メルボルン|멜버른||AU|VIC|-37.8136|144.9631|7|1r
Mendoza||メンドーサ|멘도사|Aconcagua|AR|Mendoza|-32.8895|-68.8458|7|1s
Miyajima||宮島|미야지마|みやじま;Itsukushima;厳島;Itsukushima Shrine;Hatsukaichi|JP|Hiroshima|34.296|132.3198|7|3
Montevideo|Montevidéu|モンテビデオ|몬테비데오||UY|Montevideo|-34.9011|-56.1645|7|1t
Montreal||モントリオール|몬트리올|Montréal|CA|QC|45.5017|-73.5673|7|12
Morro de São Paulo||||Morro|BR|BA|-13.38|-38.913|7|y
Moscow|Moscou|モスクワ|모스크바|Москва;Moskva;Kremlin;Praça Vermelha|RU||55.7558|37.6173|7|1u
Mumbai||ムンバイ|뭄바이|Bombay;Bombaim;मुंबई|IN|Maharashtra|19.076|72.8777|7|14
Munich|Munique|ミュンヘン|뮌헨|München;Oktoberfest|DE|Bayern|48.1351|11.582|7|g
Myeongdong||明洞|명동|ミョンドン;Myongdong;Myeong-dong|KR|Seoul|37.5636|126.985|7|a
Mykonos|Míconos|ミコノス島|미코노스|Μύκονος;Mikonos|GR|South Aegean|37.4467|25.3289|7|c
Málaga||マラガ|말라가|Malaga;Costa del Sol|ES|Andalucía|36.7213|-4.4214|7|0
Nagasaki|Nagasáqui|長崎|나가사키|ながさき;Glover Garden;Gunkanjima;Hashima|JP|Nagasaki|32.7503|129.8779|7|3
Nagoya|Nagoia|名古屋|나고야|なごや;Nagoya Castle;栄;さかえ;名古屋城|JP|Aichi|35.1709|136.8815|7|3
Naples|Nápoles|ナポリ|나폴리|Napoli|IT|Campania|40.8518|14.2681|7|9
New Delhi|Nova Délhi|ニューデリー|뉴델리|नई दिल्ली;Delhi;Délhi;Nova Deli|IN|Delhi|28.6139|77.209|7|14
Niagara Falls|Cataratas do Niágara|ナイアガラの滝|나이아가라 폭포|Niagara;Niágara|CA|ON|43.0896|-79.0849|7|12
Nice||ニース|니스|Nizza;Côte d'Azur;Riviera Francesa|FR|Provence-Alpes-Côte d'Azur|43.7102|7.262|7|7
Nikko||日光|닛코|にっこう;Nikkō;Toshogu;Tōshō-gū;Kegon Falls|JP|Tochigi|36.75|139.605|7|3
Niseko||ニセコ|니세코|にせこ;Hirafu;Niseko Hirafu|JP|Hokkaido|42.8048|140.6874|7|3
Olinda||オリンダ|올린다||BR|PE|-8.0089|-34.8553|7|v
Oranjestad||オラニエスタッド|오라녜스타드|Aruba;Palm Beach Aruba|AW||12.5186|-70.0358|7|1v
Otaru||小樽|오타루|おたる;Otaru Canal|JP|Hokkaido|43.1977|140.9937|7|3
Ouro Preto||オウロ・プレット|오루프레투||BR|MG|-20.3856|-43.5035|7|8
Palma de Mallorca|Palma de Maiorca|パルマ・デ・マヨルカ|팔마데마요르카|Mallorca;Maiorca;Majorca;Palma|ES|Islas Baleares|39.5696|2.6502|7|0
Pantanal||パンタナール|판타나우||BR|MS|-19.0089|-57.6528|7|19
Paraty||パラチ|파라치|Parati|BR|RJ|-23.2178|-44.7131|7|8
Phuket||プーケット|푸켓|Patong|TH||7.8804|98.3923|7|d
Pipa||||Praia da Pipa|BR|RN|-6.2283|-35.0464|7|n
Playa del Carmen||プラヤ・デル・カルメン|플라야델카르멘|Riviera Maya|MX|Quintana Roo|20.6296|-87.0739|7|j
Porto Seguro||ポルト・セグーロ|포르투세구루||BR|BA|-16.4497|-39.0647|7|y
Positano||ポジターノ|포지타노|Costa Amalfitana;Amalfi Coast;Costiera Amalfitana|IT|Campania|40.6281|14.485|7|9
Praia do Forte|||||BR|BA|-12.5786|-38.0003|7|y
Punta del Este||プンタ・デル・エステ|푼타델에스테||UY|Maldonado|-34.962|-54.951|7|1t
San Pedro de Atacama||サン・ペドロ・デ・アタカマ|산페드로데아타카마|Atacama;Deserto do Atacama|CL|Antofagasta|-22.9087|-68.1997|7|z
Shibuya||渋谷|시부야|しぶや;Shibuya Crossing;Harajuku;原宿;はらじゅく;表参道;おもてさんどう|JP|Tokyo|35.658|139.7016|7|3
Shinjuku||新宿|신주쿠|しんじゅく;Kabukicho;Shinjuku Gyoen;歌舞伎町;新宿御苑|JP|Tokyo|35.6938|139.7034|7|3
Shirakawa-go||白川郷|시라카와고|しらかわごう;Shirakawago;Shirakawa;Ogimachi|JP|Gifu|36.2578|136.9062|7|3
Sintra||シントラ|신트라|Palácio da Pena;Pena;Quinta da Regaleira|PT|Lisboa|38.8029|-9.3817|7|4
Stockholm|Estocolmo|ストックホルム|스톡홀름||SE||59.3293|18.0686|7|1w
São Luís||サン・ルイス|상루이스||BR|MA|-2.5297|-44.3028|7|n
Taipei|Taipé|台北|타이베이|臺北;台北;Taipei 101;たいぺい;タイペイ;九份|TW||25.033|121.5654|7|1x
Takayama||高山|다카야마|たかやま;Hida Takayama;飛騨高山|JP|Gifu|36.1461|137.2522|7|3
Tel Aviv||テルアビブ|텔아비브|תל אביב;Tel Aviv-Yafo;Jaffa|IL||32.0853|34.7818|7|1n
Tiradentes|||||BR|MG|-21.1103|-44.1786|7|8
Trancoso|||||BR|BA|-16.5906|-39.0939|7|y
Tulum||トゥルム|툴룸||MX|Quintana Roo|20.2114|-87.4654|7|j
Ubatuba||ウバトゥバ|우바투바||BR|SP|-23.4339|-45.0711|7|8
Ubud||ウブド|우붓|Bali;バリ島|ID|Bali|-8.5069|115.2625|7|1e
Urayasu||浦安|우라야스|うらやす;Tokyo Disneyland;Tokyo DisneySea;Disney Tokyo;Maihama;東京ディズニーランド;도쿄 디즈니랜드;舞浜;まいはま;ディズニー;ディズニーシー;東京ディズニーシー|JP|Chiba|35.6366|139.8838|7|3
Ushuaia||ウシュアイア|우수아이아|Fin del Mundo;Fim do Mundo|AR|Tierra del Fuego|-54.8019|-68.303|7|1y
Valencia|Valência|バレンシア|발렌시아|València|ES|Comunidad Valenciana|39.4699|-0.3763|7|0
Vancouver||バンクーバー|밴쿠버||CA|BC|49.2827|-123.1207|7|1z
Vatican City|Cidade do Vaticano|バチカン|바티칸|Vaticano;Città del Vaticano;Basílica de São Pedro;Capela Sistina|VA||41.9029|12.4534|7|20
Vitória||ヴィトーリア|비토리아||BR|ES|-20.3155|-40.3128|7|8
Zurich|Zurique|チューリッヒ|취리히|Zürich|CH|Zürich|47.3769|8.5417|7|1i
Albufeira||アルブフェイラ|알부페이라|Algarve|PT|Algarve|37.0891|-8.2479|6|4
Alto Paraíso de Goiás||||Alto Paraíso|BR|GO|-14.1325|-47.5097|6|8
Amalfi||アマルフィ|아말피|Costa Amalfitana|IT|Campania|40.634|14.6027|6|9
Antalya||アンタルヤ|안탈리아||TR||36.8969|30.7133|6|p
Aparecida||||Aparecida do Norte|BR|SP|-22.8494|-45.2297|6|8
Atami||熱海|아타미|あたみ|JP|Shizuoka|35.1037|139.0778|6|3
Atlanta||アトランタ|애틀랜타||US|GA|33.749|-84.388|6|6
Banff||バンフ|밴프|Lake Louise;Banff National Park|CA|AB|51.1784|-115.5708|6|21
Bento Gonçalves||||Vale dos Vinhedos|BR|RS|-29.1714|-51.5192|6|8
Beppu||別府|벳푸|べっぷ;Beppu Onsen;Hells of Beppu;Jigoku|JP|Oita|33.2846|131.4914|6|3
Bilbao||ビルバオ|빌바오|Guggenheim Bilbao|ES|País Vasco|43.263|-2.935|6|0
Boa Vista||ボア・ヴィスタ|보아비스타||BR|RR|2.8235|-60.6758|6|22
Bologna|Bolonha|ボローニャ|볼로냐||IT|Emilia-Romagna|44.4949|11.3426|6|9
Bombinhas|||||BR|SC|-27.1383|-48.5136|6|8
Bora Bora||ボラボラ島|보라보라|Vaitape|PF||-16.5004|-151.7415|6|23
Boracay||ボラカイ島|보라카이||PH|Aklan|11.9674|121.9248|6|24
Bordeaux||ボルドー|보르도||FR|Nouvelle-Aquitaine|44.8378|-0.5792|6|7
Brisbane||ブリスベン|브리즈번||AU|QLD|-27.4698|153.0251|6|25
Bruges||ブルージュ|브뤼헤|Brugge|BE|Vlaanderen|51.2093|3.2247|6|1a
Cairns||ケアンズ|케언스|Great Barrier Reef;Grande Barreira de Corais|AU|QLD|-16.9186|145.7781|6|25
Caldas Novas|||||BR|GO|-17.7442|-48.625|6|8
Cambridge||ケンブリッジ|케임브리지||GB|England|52.2053|0.1218|6|5
Campinas||カンピーナス|캄피나스||BR|SP|-22.9056|-47.0608|6|8
Cannes||カンヌ|칸||FR|Provence-Alpes-Côte d'Azur|43.5528|7.0174|6|7
Canoa Quebrada||||Canoa|BR|CE|-4.526|-37.695|6|n
Capitólio|||||BR|MG|-20.6153|-46.05|6|8
Capri||カプリ島|카프리|Gruta Azul;Anacapri|IT|Campania|40.5532|14.2222|6|9
Casablanca||カサブランカ|카사블랑카|الدار البيضاء|MA||33.5731|-7.5898|6|t
Cascais||カスカイス|카스카이스|Estoril|PT|Lisboa|38.6979|-9.4215|6|4
Chapada dos Guimarães|||||BR|MT|-15.4606|-55.7497|6|1d
Chapada dos Veadeiros|||||BR|GO|-14.1325|-47.5097|6|8
Chiang Mai||チェンマイ|치앙마이||TH||18.7883|98.9853|6|d
Chichén Itzá||チチェン・イッツァ|치첸이트사|Chichen Itza|MX|Yucatán|20.6843|-88.5678|6|26
Cinque Terre||チンクエ・テッレ|친퀘테레|Monterosso;Vernazza;Manarola;Riomaggiore|IT|Liguria|44.135|9.6847|6|9
Coimbra||コインブラ|코임브라||PT|Coimbra|40.2033|-8.4103|6|4
Cologne|Colônia|ケルン|쾰른|Köln|DE|Nordrhein-Westfalen|50.9375|6.9603|6|g
Colonia del Sacramento|Colônia do Sacramento|コロニア・デル・サクラメント|콜로니아델사크라멘토|Colonia|UY|Colonia|-34.4626|-57.84|6|1t
Daegu||大邱|대구|テグ;Taegu|KR|Daegu|35.8714|128.6014|6|a
Daejeon||大田|대전|テジョン;Taejon|KR|Daejeon|36.3504|127.3845|6|a
Dallas||ダラス|댈러스||US|TX|32.7767|-96.797|6|1b
El Calafate||エル・カラファテ|엘칼라파테|Perito Moreno;Glaciar Perito Moreno|AR|Santa Cruz|-50.3379|-72.2648|6|27
Faro||ファーロ|파루|Algarve|PT|Algarve|37.0194|-7.9322|6|4
Fort Lauderdale||フォートローダーデール|포트로더데일||US|FL|26.1224|-80.1373|6|6
Frankfurt||フランクフルト|프랑크푸르트|Frankfurt am Main;Francoforte|DE|Hessen|50.1109|8.6821|6|g
Fujiyoshida||富士吉田|후지요시다|ふじよしだ;Chureito Pagoda;Fuji-Q Highland;Arakurayama|JP|Yamanashi|35.4875|138.8077|6|3
Funchal||フンシャル|푼샬|Madeira;Ilha da Madeira|PT|Madeira|32.6669|-16.9241|6|28
Furano||富良野|후라노|ふらの;Farm Tomita;Lavender|JP|Hokkaido|43.342|142.3832|6|3
Fátima||ファティマ|파티마|Fatima;Santuário de Fátima|PT|Santarém|39.6317|-8.6728|6|4
Gangneung||江陵|강릉|カンヌン;Kangnung|KR|Gangwon|37.7519|128.8761|6|a
Garopaba|||||BR|SC|-28.0275|-48.6192|6|8
Goa||ゴア|고아|Panaji;Panjim|IN|Goa|15.4909|73.8278|6|14
Gold Coast||ゴールドコースト|골드코스트|Surfers Paradise|AU|QLD|-28.0023|153.4145|6|25
Guarapari|||||BR|ES|-20.6714|-40.4997|6|8
Guarujá|||||BR|SP|-23.9931|-46.2564|6|8
Guarulhos||グアルーリョス|과룰류스||BR|SP|-23.4538|-46.5333|6|8
Gwangju||光州|광주|クァンジュ;Kwangju|KR|Gwangju|35.1595|126.8526|6|a
Ha Long Bay|Baía de Ha Long|ハロン湾|하롱베이|Ha Long;Halong|VN|Quảng Ninh|20.9101|107.1839|6|1k
Hamburg|Hamburgo|ハンブルク|함부르크||DE|Hamburg|53.5511|9.9937|6|g
Helsinki|Helsinque|ヘルシンキ|헬싱키|Helsingfors|FI||60.1699|24.9384|6|29
Heraklion||イラクリオン|이라클리오|Ηράκλειο;Iraklio;Creta;Crete;Knossos|GR|Crete|35.3387|25.1442|6|c
Himeji||姫路|히메지|ひめじ;Himeji Castle|JP|Hyogo|34.827|134.69|6|3
Ho Chi Minh City|Cidade de Ho Chi Minh|ホーチミン|호찌민|Saigon;Saigão;Sài Gòn|VN||10.8231|106.6297|6|1k
Houston||ヒューストン|휴스턴|NASA|US|TX|29.7604|-95.3698|6|1b
Ilha do Mel|||||BR|PR|-25.54|-48.31|6|8
Ilhéus|||||BR|BA|-14.7889|-39.0494|6|y
Insadong||仁寺洞|인사동|インサドン;Insa-dong;Bukchon;Bukchon Hanok Village|KR|Seoul|37.5718|126.9861|6|a
Interlaken||インターラーケン|인터라켄|Jungfraujoch;Jungfrau;Grindelwald|CH|Bern|46.6863|7.8632|6|1i
Ise||伊勢|이세|いせ;Ise Jingu;Ise Grand Shrine;伊勢神宮|JP|Mie|34.4875|136.7091|6|3
Itaewon||梨泰院|이태원|イテウォン|KR|Seoul|37.5345|126.9946|6|a
Jaipur||ジャイプル|자이푸르||IN|Rajasthan|26.9124|75.7873|6|14
Jeonju||全州|전주|チョンジュ;Chonju;Jeonju Hanok Village|KR|North Jeolla|35.8242|127.148|6|a
Johannesburg|Joanesburgo|ヨハネスブルグ|요하네스버그|Joburg;Jozi|ZA|Gauteng|-26.2041|28.0473|6|k
Jurerê||||Jurerê Internacional|BR|SC|-27.4394|-48.4964|6|8
Karuizawa||軽井沢|가루이자와|かるいざわ|JP|Nagano|36.3428|138.635|6|3
Koyasan||高野山|고야산|こうやさん;Mount Koya;Mt Koya;Kōyasan|JP|Wakayama|34.213|135.5856|6|3
Krabi||クラビ|끄라비|Ao Nang;Railay|TH||8.0863|98.9063|6|d
Kraków|Cracóvia|クラクフ|크라쿠프|Krakow;Cracow;Auschwitz|PL||50.0647|19.945|6|2a
Kusatsu||草津|구사쓰|くさつ;Kusatsu Onsen;Yubatake|JP|Gunma|36.6227|138.5961|6|3
La Paz||ラパス|라파스||BO|La Paz|-16.4897|-68.1193|6|2b
Lagoa da Conceição||||Lagoa|BR|SC|-27.6025|-48.4683|6|8
Lagos||ラーゴス|라구스|Algarve;Ponta da Piedade|PT|Algarve|37.1028|-8.673|6|4
Lake Como|Lago de Como|コモ湖|코모 호수|Como;Bellagio;Lago di Como|IT|Lombardia|45.8081|9.0852|6|9
Lençóis|||||BR|BA|-12.5631|-41.3903|6|y
Liverpool||リバプール|리버풀||GB|England|53.4084|-2.9916|6|5
Los Cabos||ロスカボス|로스카보스|Cabo San Lucas;San José del Cabo|MX|Baja California Sur|22.8905|-109.9167|6|2c
Lucerne|Lucerna|ルツェルン|루체른|Luzern|CH|Luzern|47.0502|8.3093|6|1i
Luxor||ルクソール|룩소르|الأقصر;Karnak;Valley of the Kings;Vale dos Reis|EG||25.6872|32.6396|6|i
Lyon||リヨン|리옹|Lião|FR|Auvergne-Rhône-Alpes|45.764|4.8357|6|7
Macapá||マカパ|마카파||BR|AP|0.0349|-51.0694|6|17
Manchester||マンチェスター|맨체스터||GB|England|53.4808|-2.2426|6|5
Manila||マニラ|마닐라|Maynila|PH||14.5995|120.9842|6|24
Maragogi|||||BR|AL|-9.0122|-35.2225|6|r
Marseille|Marselha|マルセイユ|마르세유||FR|Provence-Alpes-Côte d'Azur|43.2965|5.3698|6|7
Matsumoto||松本|마쓰모토|まつもと;Matsumoto Castle|JP|Nagano|36.2386|137.9689|6|3
Maui||マウイ島|마우이|Kahului;Lahaina;マウイ;ハワイ・マウイ|US|HI|20.7984|-156.3319|6|1m
Medellín||メデジン|메데인|Medellin|CO|Antioquia|6.2442|-75.5812|6|18
Miyakojima||宮古島|미야코지마|みやこじま;Miyako;Miyako Island|JP|Okinawa|24.8055|125.2811|6|3
Monaco|Mônaco|モナコ|모나코|Monte Carlo;Monte-Carlo|MC||43.7384|7.4246|6|2d
Mont-Saint-Michel|Monte Saint-Michel|モン・サン・ミシェル|몽생미셸|Mont Saint Michel|FR|Normandie|48.6361|-1.5115|6|7
Monte Verde|||||BR|MG|-22.8628|-46.0378|6|8
Montego Bay||モンテゴ・ベイ|몬테고베이|Jamaica;Jamaica Montego Bay|JM||18.4762|-77.8939|6|2e
Nami Island||南怡島|남이섬|ナミソム;Namiseom;Nami|KR|Gyeonggi|37.7907|127.5254|6|a
Naoshima||直島|나오시마|なおしま;Benesse House;Chichu Art Museum|JP|Kagawa|34.46|133.9956|6|3
Nassau||ナッソー|나소|Bahamas|BS||25.0443|-77.3504|6|2f
Neuschwanstein||ノイシュヴァンシュタイン城|노이슈반슈타인 성|Füssen;Schwangau;Castelo de Neuschwanstein|DE|Bayern|47.5576|10.7498|6|g
New Orleans|Nova Orleans|ニューオーリンズ|뉴올리언스|NOLA|US|LA|29.9511|-90.0715|6|1b
Niterói||ニテロイ|니테로이||BR|RJ|-22.8832|-43.1034|6|8
Olímpia|||||BR|SP|-20.7372|-48.9147|6|8
Oslo||オスロ|오슬로||NO||59.9139|10.7522|6|2g
Ottawa||オタワ|오타와||CA|ON|45.4215|-75.6972|6|12
Oxford||オックスフォード|옥스퍼드||GB|England|51.752|-1.2577|6|5
Palermo||パレルモ|팔레르모|Sicília;Sicily;Sicilia|IT|Sicilia|38.1157|13.3615|6|9
Palmas||パルマス|팔마스||BR|TO|-10.1844|-48.3336|6|2h
Panama City|Cidade do Panamá|パナマシティ|파나마시티|Ciudad de Panamá;Canal do Panamá;Panama Canal|PA||8.9824|-79.5199|6|2i
Papeete||パペーテ|파페에테|Tahiti;Taiti;Polinésia Francesa;タヒチ;たひち|PF||-17.5516|-149.5585|6|23
Penha||||Beto Carrero;Beto Carrero World|BR|SC|-26.7697|-48.6458|6|8
Perth||パース|퍼스||AU|WA|-31.9505|115.8605|6|2j
Petra||ペトラ|페트라|Wadi Musa;البتراء|JO||30.3285|35.4444|6|2k
Petrópolis||ペトロポリス|페트로폴리스||BR|RJ|-22.505|-43.1789|6|8
Pirenópolis|||||BR|GO|-15.8522|-48.9589|6|8
Pisa||ピサ|피사|Torre de Pisa|IT|Toscana|43.7228|10.4017|6|9
Ponta Delgada||ポンタ・デルガダ|폰타델가다|Açores;Azores;São Miguel|PT|Açores|37.7412|-25.6756|6|2l
Port Louis||ポートルイス|포트루이스|Maurício;Mauritius|MU||-20.1609|57.5012|6|2m
Porto Velho||ポルト・ヴェーリョ|포르투벨류||BR|RO|-8.7612|-63.9004|6|2n
Praia do Rosa||||Rosa|BR|SC|-28.13|-48.645|6|8
Praia dos Carneiros||||Carneiros|BR|PE|-8.7044|-35.0819|6|v
Puerto Ayora||プエルト・アヨラ|푸에르토아요라|Galápagos;Galapagos;Ilhas Galápagos;Santa Cruz|EC|Galápagos|-0.7432|-90.3157|6|2o
Puerto Iguazú||プエルト・イグアス|푸에르토이과수|Puerto Iguazu;Cataratas del Iguazú;Iguazú Falls|AR|Misiones|-25.5991|-54.5736|6|2p
Puerto Vallarta||プエルト・バジャルタ|푸에르토바야르타||MX|Jalisco|20.6534|-105.2253|6|u
Quebec City|Quebec|ケベック・シティー|퀘벡시티|Québec;Ville de Québec;Quebeque|CA|QC|46.8139|-71.208|6|12
Queenstown||クイーンズタウン|퀸스타운|Milford Sound|NZ||-45.0312|168.6626|6|16
Quito||キト|키토||EC|Pichincha|-0.1807|-78.4678|6|2q
Reykjavík||レイキャビク|레이캬비크|Reykjavik;Blue Lagoon;Lagoa Azul|IS||64.1466|-21.9426|6|2r
Rio Branco||リオブランコ|히우브랑쿠||BR|AC|-9.9747|-67.81|6|2s
Saint Petersburg|São Petersburgo|サンクトペテルブルク|상트페테르부르크|Санкт-Петербург;St Petersburg;Hermitage|RU||59.9311|30.3609|6|1u
Salzburg|Salzburgo|ザルツブルク|잘츠부르크||AT|Salzburg|47.8095|13.055|6|13
San Andrés||サン・アンドレス島|산안드레스|San Andres;Isla de San Andrés|CO|San Andrés|12.5847|-81.7006|6|18
San Diego||サンディエゴ|샌디에이고||US|CA|32.7157|-117.1611|6|q
San Juan||サンフアン|산후안|Puerto Rico;Porto Rico|PR||18.4655|-66.1057|6|2t
San Sebastián||サン・セバスティアン|산세바스티안|Donostia;San Sebastian|ES|País Vasco|43.3183|-1.9812|6|0
Santiago de Compostela||サンティアゴ・デ・コンポステーラ|산티아고데콤포스텔라|Caminho de Santiago;Camino de Santiago|ES|Galicia|42.8782|-8.5448|6|0
Santos||サントス|산투스||BR|SP|-23.9608|-46.3336|6|8
Seattle||シアトル|시애틀||US|WA|47.6062|-122.3321|6|q
Sendai||仙台|센다이|せんだい|JP|Miyagi|38.2682|140.8694|6|3
Seogwipo||西帰浦|서귀포|ソギポ;Sogwipo;Jungmun|KR|Jeju|33.2541|126.56|6|a
Seongsan||城山|성산|ソンサン;Seongsan Ilchulbong;Sunrise Peak;城山日出峰|KR|Jeju|33.4586|126.9425|6|a
Siem Reap||シェムリアップ|시엠레아프|Angkor Wat;Angkor|KH||13.3671|103.8448|6|2u
Siena||シエナ|시에나|Toscana;Tuscany|IT|Toscana|43.3188|11.3308|6|9
Sokcho||束草|속초|ソクチョ;Seoraksan;Seorak;雪岳山|KR|Gangwon|38.207|128.5918|6|a
Split||スプリト|스플리트||HR|Split-Dalmatia|43.5081|16.4402|6|1h
Strasbourg|Estrasburgo|ストラスブール|스트라스부르||FR|Grand Est|48.5734|7.7521|6|7
Suwon||水原|수원|スウォン;Hwaseong Fortress|KR|Gyeonggi|37.2636|127.0286|6|a
São Miguel dos Milagres|||||BR|AL|-9.265|-35.37|6|r
Tenerife||テネリフェ島|테네리페|Santa Cruz de Tenerife;Teide|ES|Canarias|28.4636|-16.2518|6|2v
Teresina||テレジーナ|테레지나||BR|PI|-5.0892|-42.8019|6|n
Toledo||トレド|톨레도||ES|Castilla-La Mancha|39.8628|-4.0273|6|0
Tongyeong||統営|통영|トンヨン|KR|South Gyeongsang|34.8544|128.4331|6|a
Torres del Paine||トレス・デル・パイネ|토레스델파이네|Puerto Natales;Parque Nacional Torres del Paine|CL|Magallanes|-50.9423|-73.4068|6|2w
Turin|Turim|トリノ|토리노|Torino|IT|Piemonte|45.0703|7.6869|6|9
Udo||牛島|우도|ウド;Udo Island|KR|Jeju|33.506|126.953|6|a
Uyuni||ウユニ|우유니|Salar de Uyuni|BO|Potosí|-20.4597|-66.8251|6|2b
Valparaíso||バルパライソ|발파라이소|Valparaiso|CL|Valparaíso|-33.0472|-71.6127|6|z
Verona||ヴェローナ|베로나||IT|Veneto|45.4384|10.9916|6|9
Versailles|Versalhes|ヴェルサイユ|베르사유|Palácio de Versalhes;Château de Versailles|FR|Île-de-France|48.8049|2.1204|6|7
Warsaw|Varsóvia|ワルシャワ|바르샤바|Warszawa|PL||52.2297|21.0122|6|2a
Willemstad||ウィレムスタッド|빌렘스타트|Curaçao;Curacao|CW||12.1091|-68.9316|6|2x
Xi'an|Xian|西安|시안|西安;Terracotta Army;Guerreiros de Terracota|CN|Shaanxi|34.3416|108.9398|6|f
Yellowstone||イエローストーン|옐로스톤|Old Faithful;Yellowstone National Park|US|WY|44.428|-110.5885|6|2y
Yeosu||麗水|여수|ヨス;Yosu|KR|South Jeolla|34.7604|127.6622|6|a
Yufuin||由布院|유후인|ゆふいん;湯布院;Yufu;Yufuin Onsen|JP|Oita|33.2663|131.3568|6|3
Zanzibar||ザンジバル|잔지바르|Stone Town;Unguja|TZ|Zanzibar|-6.1659|39.2026|6|2z
Zermatt||ツェルマット|체르마트|Matterhorn;Cervino|CH|Valais|46.0207|7.7491|6|1i
Abrolhos||||Arquipélago de Abrolhos;Parque Nacional Marinho dos Abrolhos|BR|BA|-17.7314|-39.2664|5|y
Adelaide||アデレード|애들레이드||AU|SA|-34.9285|138.6007|5|30
Alexandria||アレクサンドリア|알렉산드리아|الإسكندرية|EG||31.2001|29.9187|5|i
Amman|Amã|アンマン|암만|عمّان|JO||31.9454|35.9284|5|2k
Andong||安東|안동|アンドン;Hahoe;Hahoe Folk Village|KR|North Gyeongsang|36.5684|128.7294|5|a
Ankara|Ancara|アンカラ|앙카라||TR||39.9334|32.8597|5|p
Antwerp|Antuérpia|アントワープ|안트베르펜|Antwerpen;Anvers|BE|Vlaanderen|51.2194|4.4025|5|1a
Arequipa||アレキパ|아레키파||PE|Arequipa|-16.409|-71.5375|5|l
Arusha||アルーシャ|아루샤|Serengeti;Kilimanjaro;Ngorongoro|TZ||-3.3869|36.683|5|2z
Asahikawa||旭川|아사히카와|あさひかわ;Asahiyama Zoo|JP|Hokkaido|43.7706|142.365|5|3
Aso||阿蘇|아소|あそ;Mount Aso;Mt Aso;阿蘇山|JP|Kumamoto|32.952|131.121|5|3
Asunción|Assunção|アスンシオン|아순시온|Asuncion|PY||-25.2637|-57.5759|5|31
Aswan|Assuã|アスワン|아스완|Abu Simbel|EG||24.0889|32.8998|5|i
Austin||オースティン|오스틴||US|TX|30.2672|-97.7431|5|1b
Aveiro||アヴェイロ|아베이루||PT|Aveiro|40.6405|-8.6538|5|4
Barra Grande||||Península de Maraú;Maraú|BR|BA|-13.88|-38.94|5|y
Bath||バース|바스||GB|England|51.3811|-2.359|5|5
Beirut|Beirute|ベイルート|베이루트|بيروت|LB||33.8938|35.5018|5|32
Belfast||ベルファスト|벨파스트||GB|Northern Ireland|54.5973|-5.9301|5|5
Belgrade|Belgrado|ベオグラード|베오그라드|Београд;Beograd|RS||44.7866|20.4489|5|33
Bergen||ベルゲン|베르겐|Fiordes;Fjords|NO|Vestland|60.3913|5.3221|5|2g
Bern|Berna|ベルン|베른|Berne|CH|Bern|46.948|7.4474|5|1i
Bertioga|||||BR|SP|-23.8547|-46.1386|5|8
Bethlehem|Belém|ベツレヘム|베들레헴|بيت لحم|PS|West Bank|31.7054|35.2024|5|34
Biei||美瑛|비에이|びえい;Blue Pond;Aoiike|JP|Hokkaido|43.5883|142.467|5|3
Blumenau|||||BR|SC|-26.9194|-49.0661|5|8
Bodrum||ボドルム|보드룸||TR|Muğla|37.0344|27.4305|5|p
Boipeba||||Ilha de Boipeba;Velha Boipeba|BR|BA|-13.6153|-38.9303|5|y
Braga||ブラガ|브라가||PT|Braga|41.5454|-8.4265|5|4
Bridgetown||ブリッジタウン|브리지타운|Barbados|BB||13.0975|-59.6167|5|35
Brotas|||||BR|SP|-22.2842|-48.1267|5|8
Brumadinho||||Inhotim|BR|MG|-20.1433|-44.1997|5|8
Bucharest|Bucareste|ブカレスト|부쿠레슈티|București|RO||44.4268|26.1025|5|36
Calgary||カルガリー|캘거리||CA|AB|51.0447|-114.0719|5|21
Cambará do Sul||||Itaimbezinho|BR|RS|-29.0472|-50.1453|5|8
Campeche||||Praia do Campeche|BR|SC|-27.675|-48.485|5|8
Campina Grande|||||BR|PB|-7.2306|-35.8811|5|n
Canasvieiras|||||BR|SC|-27.43|-48.46|5|8
Canberra||キャンベラ|캔버라||AU|ACT|-35.2809|149.13|5|11
Caracas||カラカス|카라카스||VE||10.4806|-66.9036|5|37
Caraguatatuba||||Caraguá|BR|SP|-23.6203|-45.4131|5|8
Caraíva|||||BR|BA|-16.807|-39.15|5|y
Caruaru|||||BR|PE|-8.2836|-35.9761|5|v
Catania|Catânia|カターニア|카타니아|Etna|IT|Sicilia|37.5079|15.083|5|9
Caxias do Sul|||||BR|RS|-29.1678|-51.1794|5|8
Cebu||セブ|세부|Cebu City;セブ島|PH|Cebu|10.3157|123.8854|5|24
Chamonix||シャモニー|샤모니|Chamonix-Mont-Blanc;Mont Blanc|FR|Auvergne-Rhône-Alpes|45.9237|6.8694|5|7
Changwon||昌原|창원|チャンウォン;Masan;Jinhae|KR|South Gyeongsang|35.228|128.6811|5|a
Chefchaouen||シャウエン|셰프샤우엔|Chaouen;Cidade Azul|MA||35.1688|-5.2636|5|t
Chengdu||成都|청두|成都|CN|Sichuan|30.5728|104.0668|5|f
Chuncheon||春川|춘천|チュンチョン;Chunchon|KR|Gangwon|37.8813|127.7298|5|a
Ciudad del Este||シウダー・デル・エステ|시우다드델에스테||PY|Alto Paraná|-25.5097|-54.6111|5|31
Colmar||コルマール|콜마르||FR|Grand Est|48.0794|7.3585|5|7
Colombo||コロンボ|콜롬보||LK||6.9271|79.8612|5|38
Corfu||コルフ島|코르푸|Κέρκυρα;Kerkyra|GR|Ionian Islands|39.6243|19.9217|5|c
Corumbá|||||BR|MS|-19.0089|-57.6528|5|19
Costa do Sauípe||||Sauípe|BR|BA|-12.43|-37.93|5|y
Cozumel||コスメル|코수멜|San Miguel de Cozumel|MX|Quintana Roo|20.5083|-86.9458|5|j
Cumbuco|||||BR|CE|-3.625|-38.73|5|n
Córdoba||コルドバ|코르도바|Cordoba|AR|Córdoba|-31.4201|-64.1888|5|2p
Córdoba||コルドバ|코르도바|Cordoba;Mezquita|ES|Andalucía|37.8882|-4.7794|5|0
Da Nang||ダナン|다낭|Đà Nẵng|VN||16.0544|108.2022|5|1k
Denver||デンバー|덴버||US|CO|39.7392|-104.9903|5|2y
Diamantina|||||BR|MG|-18.2414|-43.6031|5|8
Dolomites|Dolomitas|ドロミーティ|돌로미티|Dolomiti;Cortina d'Ampezzo|IT|Veneto|46.5405|12.1357|5|9
Dresden||ドレスデン|드레스덴||DE|Sachsen|51.0504|13.7373|5|g
Easter Island|Ilha de Páscoa|イースター島|이스터섬|Rapa Nui;Hanga Roa;Isla de Pascua|CL|Valparaíso|-27.15|-109.4333|5|39
El Nido||エルニド|엘니도|Palawan|PH|Palawan|11.1949|119.4013|5|24
Enoshima||江の島|에노시마|えのしま;Fujisawa;湘南;しょうなん;藤沢|JP|Kanagawa|35.2995|139.48|5|3
Ephesus|Éfeso|エフェソス|에페소스|Efes;Selçuk|TR|İzmir|37.9395|27.3417|5|p
Feira de Santana|||||BR|BA|-12.2664|-38.9663|5|y
Fez||フェズ|페스|Fès;فاس|MA||34.0181|-5.0078|5|t
Gapyeong||加平|가평|カピョン;Kapyong|KR|Gyeonggi|37.8315|127.5105|5|a
Genipabu||||Jenipabu|BR|RN|-5.67|-35.213|5|n
Geoje||巨済|거제|コジェ;Geojedo|KR|South Gyeongsang|34.8806|128.6211|5|a
Ghent|Gante|ゲント|겐트|Gent;Gand|BE|Vlaanderen|51.0543|3.7174|5|1a
Glasgow||グラスゴー|글래스고||GB|Scotland|55.8642|-4.2518|5|5
Goiás||||Cidade de Goiás;Goiás Velho|BR|GO|-15.9339|-50.1403|5|8
Guadalajara||グアダラハラ|과달라하라||MX|Jalisco|20.6597|-103.3496|5|u
Guangzhou|Cantão|広州|광저우|广州;Canton|CN|Guangdong|23.1291|113.2644|5|f
Guayaquil||グアヤキル|과야킬||EC|Guayas|-2.1709|-79.9224|5|2q
Guilin||桂林|구이린|桂林;Yangshuo|CN|Guangxi|25.2736|110.29|5|f
Hakuba||白馬|하쿠바|はくば|JP|Nagano|36.6982|137.8619|5|3
Hallstatt||ハルシュタット|할슈타트||AT|Oberösterreich|47.5622|13.6493|5|13
Hangzhou||杭州|항저우|杭州|CN|Zhejiang|30.2741|120.1551|5|f
Heidelberg||ハイデルベルク|하이델베르크||DE|Baden-Württemberg|49.3988|8.6724|5|g
Hoi An||ホイアン|호이안|Hội An|VN||15.8801|108.338|5|1k
Holambra|||||BR|SP|-22.6331|-47.0561|5|8
Hurghada||ハルガダ|후르가다||EG||27.2579|33.8116|5|i
Ingleses||||Praia dos Ingleses;Ingleses do Rio Vermelho|BR|SC|-27.435|-48.395|5|8
Innsbruck||インスブルック|인스브루크||AT|Tirol|47.2692|11.4041|5|13
Itaparica||||Ilha de Itaparica|BR|BA|-12.8878|-38.6786|5|y
Itapema|||||BR|SC|-27.0906|-48.6114|5|8
Izumo||出雲|이즈모|いずも;Izumo Taisha;出雲大社|JP|Shimane|35.367|132.7547|5|3
Jakarta|Jacarta|ジャカルタ|자카르타||ID||-6.2088|106.8456|5|3a
Jalapão||||Mateiros|BR|TO|-10.5464|-46.4194|5|2h
Joinville|||||BR|SC|-26.3045|-48.8487|5|8
Juazeiro do Norte|||||BR|CE|-7.2131|-39.315|5|n
Juiz de Fora|||||BR|MG|-21.7642|-43.3503|5|8
Kagoshima||鹿児島|가고시마|かごしま;Sakurajima;桜島|JP|Kagoshima|31.5966|130.5571|5|3
Kathmandu|Katmandu|カトマンズ|카트만두|काठमाडौं;Everest|NP||27.7172|85.324|5|3b
Kawasaki||川崎|가와사키|かわさき|JP|Kanagawa|35.5308|139.7029|5|3
Key West||キーウェスト|키웨스트|Florida Keys|US|FL|24.5551|-81.78|5|6
Kitakyushu||北九州|기타큐슈|きたきゅうしゅう;Kokura;Mojiko|JP|Fukuoka|33.8834|130.8752|5|3
Koh Samui||サムイ島|코사무이|Ko Samui|TH||9.512|100.0136|5|d
Kotor||コトル|코토르||ME||42.4247|18.7712|5|3c
Kruger National Park|Parque Kruger|クルーガー国立公園|크루거 국립공원|Kruger;Skukuza|ZA|Mpumalanga|-24.9948|31.5969|5|k
Kumamoto||熊本|구마모토|くまもと;Kumamoto Castle|JP|Kumamoto|32.8031|130.7079|5|3
Kurashiki||倉敷|구라시키|くらしき|JP|Okayama|34.585|133.772|5|3
Kyiv|Kiev|キーウ|키이우|Київ|UA||50.4501|30.5234|5|3d
Lake Bled|Lago Bled|ブレッド湖|블레드 호수|Bled|SI||46.3683|14.1146|5|3e
Las Palmas de Gran Canaria||ラス・パルマス|라스팔마스|Gran Canaria;Las Palmas|ES|Canarias|28.1235|-15.4363|5|2v
Londrina|||||BR|PR|-23.3045|-51.1696|5|8
Luanda||ルアンダ|루안다||AO|Luanda|-8.839|13.2894|5|3f
Luang Prabang||ルアンパバーン|루앙프라방||LA||19.8856|102.1347|5|3g
Luxembourg|Luxemburgo|ルクセンブルク|룩셈부르크|Lëtzebuerg;Luxemburg|LU||49.6116|6.1319|5|3h
Maasai Mara|Masai Mara|マサイマラ|마사이마라|Safari|KE||-1.49|35.1439|5|3i
Maputo||マプト|마푸투||MZ||-25.9692|32.5732|5|3j
Marbella||マルベーリャ|마르베야||ES|Andalucía|36.5101|-4.8825|5|0
Maresias|||||BR|SP|-23.79|-45.56|5|8
Mariana|||||BR|MG|-20.3778|-43.4161|5|8
Maringá|||||BR|PR|-23.4205|-51.9333|5|8
Matsushima||松島|마쓰시마|まつしま;Matsushima Bay|JP|Miyagi|38.368|141.064|5|3
Matsuyama||松山|마쓰야마|まつやま;Dogo Onsen;道後温泉|JP|Ehime|33.8392|132.7657|5|3
Meteora||メテオラ|메테오라|Kalabaka;Kalambaka|GR|Thessaly|39.7217|21.6306|5|c
Morretes|||||BR|PR|-25.4769|-48.8344|5|8
Nadi||ナンディ|난디|Fiji;Fiji Islands|FJ||-17.7765|177.4356|5|3k
Nagano||長野|나가노|ながの;Zenkoji;Jigokudani Snow Monkey|JP|Nagano|36.6485|138.195|5|3
Nairobi||ナイロビ|나이로비||KE||-1.2921|36.8219|5|3i
Napa||ナパ|나파|Napa Valley;Vale de Napa|US|CA|38.2975|-122.2869|5|q
Narita||成田|나리타|なりた;Narita Airport;Naritasan|JP|Chiba|35.7767|140.318|5|3
Nashville||ナッシュビル|내슈빌||US|TN|36.1627|-86.7816|5|1b
Nazaré||ナザレ|나자레|Nazare|PT|Leiria|39.6021|-9.071|5|4
Noboribetsu||登別|노보리베쓰|のぼりべつ;Jigokudani;Noboribetsu Onsen|JP|Hokkaido|42.4128|141.1064|5|3
Nova Friburgo|||||BR|RJ|-22.2819|-42.5311|5|8
Nova Petrópolis|||||BR|RS|-29.3758|-51.1136|5|8
Oaxaca||オアハカ|오악사카|Oaxaca de Juárez|MX|Oaxaca|17.0732|-96.7266|5|u
Okayama||岡山|오카야마|おかやま;Korakuen|JP|Okayama|34.6551|133.9195|5|3
Onomichi||尾道|오노미치|おのみち;Shimanami Kaido|JP|Hiroshima|34.4089|133.205|5|3
Osasco|||||BR|SP|-23.5325|-46.7917|5|8
Paju||坡州|파주|パジュ;DMZ;Imjingak|KR|Gyeonggi|37.76|126.78|5|a
Pamukkale||パムッカレ|파묵칼레|Hierapolis|TR|Denizli|37.9204|29.1187|5|p
Parintins|||||BR|AM|-2.6283|-56.7358|5|s
Parnaíba||||Delta do Parnaíba|BR|PI|-2.9047|-41.7767|5|n
Pattaya||パタヤ|파타야||TH||12.9236|100.8825|5|d
Phi Phi Islands|Ilhas Phi Phi|ピピ島|피피섬|Koh Phi Phi;Ko Phi Phi|TH||7.7407|98.7784|5|d
Philadelphia|Filadélfia|フィラデルフィア|필라델피아|Philly|US|PA|39.9526|-75.1652|5|6
Phoenix||フェニックス|피닉스||US|AZ|33.4484|-112.074|5|1j
Plitvice Lakes|Lagos de Plitvice|プリトヴィツェ湖群国立公園|플리트비체 호수|Plitvice;Plitvička jezera|HR|Lika-Senj|44.8654|15.582|5|1h
Poconé||||Transpantaneira|BR|MT|-16.2569|-56.6228|5|1d
Pompeii|Pompeia|ポンペイ|폼페이|Pompei|IT|Campania|40.749|14.4849|5|9
Porto das Dunas||||Beach Park|BR|CE|-3.84|-38.395|5|n
Poços de Caldas|||||BR|MG|-21.7878|-46.5617|5|8
Praia||プライア|프라이아|Cabo Verde;Cape Verde|CV|Santiago|14.933|-23.5133|5|3l
Praia do Francês|||||BR|AL|-9.7686|-35.8386|5|r
Puno||プーノ|푸노|Titicaca;Lago Titicaca;Lake Titicaca|PE|Puno|-15.8402|-70.0219|5|l
Punta Arenas||プンタ・アレーナス|푼타아레나스||CL|Magallanes|-53.1638|-70.9171|5|2w
Pyeongchang||平昌|평창|ピョンチャン;Pyongchang;Alpensia|KR|Gangwon|37.3705|128.39|5|a
Rabat||ラバト|라바트|الرباط|MA||34.0209|-6.8416|5|t
Rhodes|Rodes|ロドス島|로도스|Ρόδος;Rodos|GR|South Aegean|36.4341|28.2176|5|c
Ribeirão Preto|||||BR|SP|-21.1775|-47.8103|5|8
Riga||リガ|리가|Rīga|LV||56.9496|24.1052|5|3m
Rio Quente|||||BR|GO|-17.7742|-48.7597|5|8
Riyadh|Riad|リヤド|리야드|الرياض|SA||24.7136|46.6753|5|3n
Rotorua||ロトルア|로토루아|Hobbiton|NZ||-38.1368|176.2497|5|16
Rotterdam|Roterdã|ロッテルダム|로테르담||NL|Zuid-Holland|51.9244|4.4777|5|b
Rovaniemi||ロヴァニエミ|로바니에미|Lapland;Lapônia;Santa Claus Village;Vila do Papai Noel;サンタクロース村;フィンランド・ラップランド|FI|Lappi|66.5039|25.7294|5|29
Saint-Tropez||サントロペ|생트로페|St Tropez|FR|Provence-Alpes-Côte d'Azur|43.2727|6.6406|5|7
Sal|Ilha do Sal|サル島|살섬|Santa Maria;Espargos|CV|Sal|16.6|-22.9|5|3l
Salta||サルタ|살타||AR|Salta|-24.7821|-65.4232|5|e
San José||サンホセ|산호세|San Jose;Costa Rica|CR||9.9281|-84.0907|5|3o
Santa Marta||サンタ・マルタ|산타마르타|Tayrona|CO|Magdalena|11.2408|-74.199|5|18
Santarém|||||BR|PA|-2.4431|-54.7083|5|15
Santo André|||||BR|SP|-23.6639|-46.5383|5|8
Santo Domingo||サントドミンゴ|산토도밍고||DO||18.4861|-69.9312|5|x
Saquarema|||||BR|RJ|-22.92|-42.5103|5|8
Serra do Cipó||||Cardeal Mota|BR|MG|-19.35|-43.617|5|8
Sharm El Sheikh||シャルム・エル・シェイク|샤름엘셰이크|Sharm el-Sheikh|EG||27.9158|34.33|5|i
Shenzhen||深圳|선전|深圳|CN|Guangdong|22.5431|114.0579|5|f
Shirahama||白浜|시라하마|しらはま;Nanki-Shirahama|JP|Wakayama|33.6781|135.3482|5|3
Sofia||ソフィア|소피아|София|BG||42.6977|23.3219|5|3p
Sorocaba|||||BR|SP|-23.5015|-47.4526|5|8
Sorrento||ソレント|소렌토||IT|Campania|40.6263|14.3758|5|9
Soure||||Ilha de Marajó;Marajó|BR|PA|-0.7164|-48.5233|5|17
Stonehenge||ストーンヘンジ|스톤헨지|Amesbury;Salisbury|GB|England|51.1789|-1.8262|5|5
Suncheon||順天|순천|スンチョン;Suncheon Bay|KR|South Jeolla|34.9506|127.4872|5|a
São Bernardo do Campo|||||BR|SP|-23.6914|-46.5646|5|8
São José dos Campos|||||BR|SP|-23.1791|-45.8872|5|8
São João del-Rei||||São João del Rei|BR|MG|-21.1356|-44.2617|5|8
São Miguel do Gostoso||||Gostoso|BR|RN|-5.1247|-35.6356|5|n
São Sebastião|||||BR|SP|-23.8064|-45.4019|5|8
São Thomé das Letras||||São Tomé das Letras|BR|MG|-21.7225|-44.9861|5|8
Takamatsu||高松|다카마쓰|たかまつ;Ritsurin|JP|Kagawa|34.3428|134.0466|5|3
Tallinn|Talin|タリン|탈린||EE||59.437|24.7536|5|3q
Tampa||タンパ|탬파|Busch Gardens|US|FL|27.9506|-82.4572|5|6
Taormina||タオルミーナ|타오르미나||IT|Sicilia|37.8516|15.2853|5|9
Tbilisi||トビリシ|트빌리시|თბილისი;Tiflis|GE||41.7151|44.8271|5|3r
Teresópolis|||||BR|RJ|-22.4122|-42.9664|5|8
The Hague|Haia|ハーグ|헤이그|Den Haag|NL|Zuid-Holland|52.0705|4.3007|5|b
Thessaloniki|Salónica|テッサロニキ|테살로니키|Θεσσαλονίκη;Tessalônica|GR|Central Macedonia|40.6401|22.9444|5|c
Torres|||||BR|RS|-29.335|-49.7269|5|8
Tromsø||トロムソ|트롬쇠|Tromso;Aurora Boreal;Northern Lights;オーロラ|NO|Troms|69.6492|18.9553|5|2g
Uberlândia|||||BR|MG|-18.9186|-48.2772|5|8
Uji||宇治|우지|うじ;Byodoin;Byōdō-in|JP|Kyoto|34.8844|135.7997|5|3
Ulsan||蔚山|울산|ウルサン|KR|Ulsan|35.5384|129.3114|5|a
Uluru||ウルル|울루루|Ayers Rock;Yulara|AU|NT|-25.3444|131.0369|5|3s
Urubici|||||BR|SC|-28.015|-49.5917|5|8
Valletta|Valeta|バレッタ|발레타|Malta|MT||35.8989|14.5146|5|3t
Varadero||バラデロ|바라데로||CU|Matanzas|23.1394|-81.2861|5|1l
Varanasi||バラナシ|바라나시|Benares;Banaras|IN|Uttar Pradesh|25.3176|82.9739|5|14
Victoria|Vitória|ビクトリア|빅토리아|Seychelles;Seicheles;Mahé|SC||-4.6191|55.4513|5|3u
Victoria Falls|Cataratas Vitória|ヴィクトリアの滝|빅토리아 폭포|Mosi-oa-Tunya;Livingstone;Cataratas Victoria|ZW||-17.9243|25.8572|5|3v
Vila Velha|||||BR|ES|-20.3297|-40.2925|5|8
Vilnius||ビリニュス|빌뉴스||LT||54.6872|25.2797|5|3w
Viña del Mar||ビーニャ・デル・マール|비냐델마르|Vina del Mar|CL|Valparaíso|-33.0246|-71.5518|5|z
Wellington||ウェリントン|웰링턴||NZ||-41.2865|174.7762|5|16
Whistler||ウィスラー|휘슬러||CA|BC|50.1163|-122.9574|5|1z
Yakushima||屋久島|야쿠시마|やくしま;Jomon Sugi|JP|Kagoshima|30.358|130.528|5|3
Yogyakarta|Iogiacarta|ジョグジャカルタ|족자카르타|Jogja;Borobudur|ID|Yogyakarta|-7.7956|110.3695|5|3a
Yongin||龍仁|용인|ヨンイン;Everland;Korean Folk Village|KR|Gyeonggi|37.2411|127.1776|5|a
Yosemite||ヨセミテ|요세미티|Yosemite Valley;Yosemite National Park|US|CA|37.7456|-119.5936|5|q
Zagreb||ザグレブ|자그레브||HR||45.815|15.9819|5|1h
Évora||エヴォラ|에보라|Evora;Alentejo|PT|Alentejo|38.5714|-7.9135|5|4
Óbidos||オビドス|오비두스|Obidos|PT|Leiria|39.3606|-9.1571|5|4
Český Krumlov||チェスキー・クルムロフ|체스키크룸로프|Cesky Krumlov|CZ|Jihočeský|48.8127|14.3175|5|w
Accra|Acra|アクラ|아크라||GH||5.6037|-0.187|4|3x
Addis Ababa|Adis Abeba|アディスアベバ|아디스아바바|አዲስ አበባ|ET||9.03|38.74|4|3y
Akita||秋田|아키타|あきた|JP|Akita|39.72|140.1025|4|3
Alcântara|||||BR|MA|-2.4064|-44.4147|4|n
Algiers|Argel|アルジェ|알제|الجزائر;Alger|DZ||36.7538|3.0588|4|3z
Almaty||アルマトイ|알마티|Алматы;Alma-Ata|KZ||43.222|76.8512|4|40
Andorra la Vella|Andorra-a-Velha|アンドラ・ラ・ベリャ|안도라라베야|Andorra|AD||42.5063|1.5218|4|41
Annecy||アヌシー|안시||FR|Auvergne-Rhône-Alpes|45.8992|6.1294|4|7
Antigua Guatemala||アンティグア・グアテマラ|안티과과테말라|Antigua|GT|Sacatepéquez|14.5586|-90.7295|4|42
Antonina|||||BR|PR|-25.4286|-48.7117|4|8
Anápolis|||||BR|GO|-16.3267|-48.9528|4|8
Aomori||青森|아오모리|あおもり;Nebuta|JP|Aomori|40.8244|140.74|4|3
Aparecida de Goiânia|||||BR|GO|-16.8233|-49.2439|4|8
Arapiraca|||||BR|AL|-9.7525|-36.6611|4|r
Aspen||アスペン|애스펀||US|CO|39.1911|-106.8175|4|2y
Astana||アスタナ|아스타나|Астана;Nur-Sultan|KZ||51.1694|71.4491|4|40
Atibaia|||||BR|SP|-23.1172|-46.5503|4|8
Atins|||||BR|MA|-2.574|-42.745|4|n
Avignon|Avinhão|アヴィニョン|아비뇽|Provence;Provença|FR|Provence-Alpes-Côte d'Azur|43.9493|4.8055|4|7
Ayutthaya||アユタヤ|아유타야||TH||14.3532|100.5689|4|d
Bagan||バガン|바간|Pagan|MM||21.1717|94.8585|4|43
Baku||バクー|바쿠|Bakı|AZ||40.4093|49.8671|4|44
Bangalore||バンガロール|벵갈루루|Bengaluru|IN|Karnataka|12.9716|77.5946|4|14
Barra Grande||||Barra Grande do Piauí|BR|PI|-2.905|-41.41|4|n
Barra da Lagoa|||||BR|SC|-27.575|-48.425|4|8
Barra de São Miguel|||||BR|AL|-9.8381|-35.9033|4|r
Barueri||||Alphaville|BR|SP|-23.5114|-46.8761|4|8
Bauru|||||BR|SP|-22.3147|-49.0606|4|8
Boseong||宝城|보성|ポソン;Boseong Green Tea|KR|South Jeolla|34.7715|127.08|4|a
Bratislava||ブラチスラバ|브라티슬라바||SK||48.1486|17.1077|4|45
Brașov||ブラショフ|브라쇼브|Brasov;Bran;Castelo do Drácula;Transilvânia|RO||45.6427|25.5887|4|36
Buyeo||扶余|부여|プヨ;Puyo|KR|South Chungcheong|36.2757|126.9098|4|a
Cabedelo|||||BR|PB|-6.9811|-34.8339|4|n
Camaçari|||||BR|BA|-12.6975|-38.3242|4|y
Campos dos Goytacazes||||Campos|BR|RJ|-21.7522|-41.3244|4|8
Cananéia|||||BR|SP|-25.0147|-47.9267|4|8
Canindé de São Francisco||||Cânion do Xingó;Xingó|BR|SE|-9.6417|-37.7878|4|r
Capão da Canoa|||||BR|RS|-29.7456|-50.0097|4|8
Cardiff||カーディフ|카디프||GB|Wales|51.4816|-3.1791|4|5
Carolina||||Chapada das Mesas|BR|MA|-7.3361|-47.4692|4|n
Carrancas|||||BR|MG|-21.4878|-44.6444|4|8
Cascavel|||||BR|PR|-24.9558|-53.4553|4|8
Castries||カストリーズ|캐스트리스|Saint Lucia;Santa Lúcia|LC||14.0101|-60.9875|4|46
Caucaia|||||BR|CE|-3.7361|-38.6531|4|n
Cavalcante|||||BR|GO|-13.7975|-47.4581|4|8
Cheonan||天安|천안|チョナン;Chonan|KR|South Chungcheong|36.8151|127.1139|4|a
Cheongju||清州|청주|チョンジュ;Chongju|KR|North Chungcheong|36.6424|127.489|4|a
Chiba||千葉|지바|ちば;Tiba|JP|Chiba|35.6073|140.1063|4|3
Christchurch||クライストチャーチ|크라이스트처치||NZ||-43.5321|172.6362|4|16
Conde||||Tambaba;Coqueirinho|BR|PB|-7.26|-34.9075|4|n
Congonhas|||||BR|MG|-20.4997|-43.8586|4|8
Contagem|||||BR|MG|-19.9317|-44.0536|4|8
Cunha|||||BR|SP|-23.0744|-44.9597|4|8
Cáceres|||||BR|MT|-16.0711|-57.6811|4|1d
Dakar|Dacar|ダカール|다카르||SN||14.7167|-17.4677|4|47
Damyang||潭陽|담양|タミャン;Juknokwon|KR|South Jeolla|35.3212|126.988|4|a
Danyang||丹陽|단양|タニャン|KR|North Chungcheong|36.9845|128.3655|4|a
Dar es Salaam||ダルエスサラーム|다르에스살람||TZ||-6.7924|39.2083|4|2z
Dead Sea|Mar Morto|死海|사해|Ein Bokek;ים המלח|IL||31.199|35.362|4|1n
Dhaka|Daca|ダッカ|다카|ঢাকা;Dacca|BD||23.8103|90.4125|4|48
Domingos Martins|||||BR|ES|-20.3633|-40.6594|4|8
Dourados|||||BR|MS|-22.2211|-54.8056|4|19
Duque de Caxias|||||BR|RJ|-22.7856|-43.3117|4|8
Durban||ダーバン|더반||ZA|KwaZulu-Natal|-29.8587|31.0218|4|k
El Chaltén||エル・チャルテン|엘찰텐|El Chalten;Fitz Roy|AR|Santa Cruz|-49.3315|-72.8863|4|27
Embu das Artes||||Embu|BR|SP|-23.6489|-46.8522|4|8
Fukui||福井|후쿠이|ふくい;Tojinbo|JP|Fukui|36.0641|136.2196|4|3
Fukushima||福島|후쿠시마|ふくしま;Fukusima|JP|Fukushima|37.7608|140.4747|4|3
Galway||ゴールウェイ|골웨이|Cliffs of Moher|IE||53.2707|-9.0568|4|1g
Garanhuns|||||BR|PE|-8.8903|-36.4928|4|v
Garibaldi|||||BR|RS|-29.2564|-51.5336|4|8
Gdańsk||グダニスク|그단스크|Gdansk;Danzig|PL||54.352|18.6466|4|2a
George Town||ジョージタウン|조지타운|Penang;Pulau Pinang|MY|Penang|5.4141|100.3288|4|1o
Gibraltar||ジブラルタル|지브롤터||GI||36.1408|-5.3536|4|49
Gifu||岐阜|기후|ぎふ|JP|Gifu|35.4233|136.7606|4|3
Gimhae||金海|김해|キメ;Kimhae|KR|South Gyeongsang|35.2285|128.8894|4|a
Gongju||公州|공주|コンジュ;Kongju|KR|South Chungcheong|36.4465|127.119|4|a
Gonçalves|||||BR|MG|-22.6575|-45.855|4|8
Gothenburg|Gotemburgo|ヨーテボリ|예테보리|Göteborg|SE||57.7089|11.9746|4|1w
Goyang||高陽|고양|コヤン;Ilsan|KR|Gyeonggi|37.6584|126.832|4|a
Gravatá|||||BR|PE|-8.2014|-35.5647|4|v
Guarajuba|||||BR|BA|-12.65|-38.06|4|y
Guaramiranga|||||BR|CE|-4.2628|-38.9325|4|n
Guaratuba|||||BR|PR|-25.8828|-48.5753|4|8
Guatemala City|Cidade da Guatemala|グアテマラシティ|과테말라시티|Ciudad de Guatemala|GT||14.6349|-90.5069|4|42
Guimarães||ギマランイス|기마랑이스|Guimaraes|PT|Braga|41.4425|-8.2918|4|4
Gunsan||群山|군산|クンサン;Kunsan|KR|North Jeolla|35.9676|126.7366|4|a
Hamamatsu||浜松|하마마쓰|はままつ|JP|Shizuoka|34.7108|137.7261|4|3
Hvar||フヴァル島|흐바르||HR|Split-Dalmatia|43.1729|16.4411|4|1h
Imbassaí|||||BR|BA|-12.487|-37.96|4|y
Imbituba|||||BR|SC|-28.24|-48.6703|4|8
Inverness||インヴァネス|인버네스|Loch Ness;Lago Ness;Highlands|GB|Scotland|57.4778|-4.2247|4|5
Itaipava|||||BR|RJ|-22.3847|-43.1311|4|8
Itajaí|||||BR|SC|-26.9078|-48.6619|4|8
Itamaracá||||Ilha de Itamaracá|BR|PE|-7.7478|-34.8256|4|v
Itatiaia|||||BR|RJ|-22.4961|-44.5636|4|8
Itaúnas|||||BR|ES|-18.42|-39.71|4|8
Itu|||||BR|SP|-23.2642|-47.2992|4|8
Jaboatão dos Guararapes||||Jaboatão|BR|PE|-8.1128|-35.0147|4|v
Japaratinga|||||BR|AL|-9.0878|-35.26|4|r
Jeddah|Jidá|ジッダ|제다|جدة|SA||21.4858|39.1925|4|3n
Jinju||晋州|진주|チンジュ|KR|South Gyeongsang|35.18|128.1076|4|a
Joaquina||||Praia da Joaquina|BR|SC|-27.6283|-48.4489|4|8
Juazeiro|||||BR|BA|-9.4111|-40.4986|4|y
Jundiaí|||||BR|SP|-23.1864|-46.8842|4|8
Juquehy||||Juquei|BR|SP|-23.77|-45.744|4|8
Karlovy Vary||カルロヴィ・ヴァリ|카를로비바리|Karlsbad|CZ|Karlovarský|50.2319|12.872|4|w
Keukenhof||キューケンホフ|쾨켄호프|Lisse;Tulipas|NL|Zuid-Holland|52.2697|4.5462|4|b
Kingston||キングストン|킹스턴||JM||17.9712|-76.7936|4|2e
Kochi||高知|고치|こうち;Kōchi|JP|Kochi|33.5597|133.5311|4|3
Kochi||コーチ|코치|Cochin;Kerala|IN|Kerala|9.9312|76.2673|4|14
Kofu||甲府|고후|こうふ;Kōfu|JP|Yamanashi|35.6621|138.5683|4|3
Kushiro||釧路|구시로|くしろ;Kushiro Marsh|JP|Hokkaido|42.9849|144.382|4|3
Kuwait City|Cidade do Kuwait|クウェート市|쿠웨이트시티|Kuwait;الكويت|KW||29.3759|47.9774|4|4a
Labuan Bajo||ラブアンバジョ|라부안바조|Komodo|ID|Nusa Tenggara Timur|-8.4964|119.8877|4|1e
Lagos||ラゴス|라고스||NG|Lagos|6.5244|3.3792|4|4b
Laguna|||||BR|SC|-28.4825|-48.7808|4|8
Lake Garda|Lago de Garda|ガルダ湖|가르다 호수|Lago di Garda;Sirmione|IT|Lombardia|45.493|10.608|4|9
Lauro de Freitas|||||BR|BA|-12.8944|-38.3272|4|y
Lhasa||ラサ|라싸|拉萨;Potala|CN|Tibet|29.652|91.1721|4|f
Ljubljana|Liubliana|リュブリャナ|류블랴나||SI||46.0569|14.5058|4|3e
Macaé|||||BR|RJ|-22.3708|-41.7869|4|8
Manama||マナーマ|마나마|المنامة|BH||26.2285|50.586|4|4c
Maracajaú|||||BR|RN|-5.4044|-35.3106|4|n
Marechal Deodoro|||||BR|AL|-9.71|-35.895|4|r
Maricá|||||BR|RJ|-22.9194|-42.8186|4|8
Matera||マテーラ|마테라||IT|Basilicata|40.6664|16.6043|4|9
Matinhos|||||BR|PR|-25.8175|-48.5428|4|8
Matsue||松江|마쓰에|まつえ|JP|Shimane|35.4723|133.0505|4|3
Merzouga||メルズーガ|메르주가|Sahara;Saara;Erg Chebbi|MA||31.0802|-4.0134|4|t
Minsk||ミンスク|민스크|Мінск;Минск|BY||53.9006|27.559|4|4d
Miranda|||||BR|MS|-20.24|-56.3781|4|19
Mito||水戸|미토|みと;Kairakuen|JP|Ibaraki|36.3418|140.4468|4|3
Miyazaki||宮崎|미야자키|みやざき;Takachiho|JP|Miyazaki|31.9077|131.4202|4|3
Mogi das Cruzes|||||BR|SP|-23.5229|-46.1883|4|8
Mokpo||木浦|목포|モクポ|KR|South Jeolla|34.8118|126.3922|4|a
Montes Claros|||||BR|MG|-16.735|-43.8617|4|8
Montreux||モントルー|몽트뢰||CH|Vaud|46.4312|6.9107|4|1i
Morioka||盛岡|모리오카|もりおか|JP|Iwate|39.7036|141.1527|4|3
Morro Branco|||||BR|CE|-4.163|-38.128|4|n
Mossoró|||||BR|RN|-5.1875|-37.3442|4|n
Mucugê|||||BR|BA|-13.005|-41.3711|4|y
Muro Alto|||||BR|PE|-8.4316|-34.9806|4|v
Muscat|Mascate|マスカット|무스카트|مسقط|OM||23.588|58.3829|4|4e
Namhae||南海|남해|ナメ;Namhae Island|KR|South Gyeongsang|34.8375|127.8925|4|a
Nicosia|Nicósia|ニコシア|니코시아|Λευκωσία;Lefkoşa|CY||35.1856|33.3823|4|4f
Niigata||新潟|니가타|にいがた|JP|Niigata|37.9161|139.0364|4|3
Nobres|||||BR|MT|-14.7203|-56.3275|4|1d
Nova Iguaçu|||||BR|RJ|-22.7592|-43.4511|4|8
Novo Airão|||||BR|AM|-2.6208|-60.9436|4|s
Ohrid||オフリド|오흐리드||MK||41.1231|20.8016|4|4g
Oita||大分|오이타|おおいた;Ōita|JP|Oita|33.2382|131.6126|4|3
Okinawa City|Cidade de Okinawa|沖縄市|오키나와시|おきなわし;Koza|JP|Okinawa|26.3344|127.8056|4|3
Otsu||大津|오쓰|おおつ;Ōtsu;Lake Biwa;琵琶湖|JP|Shiga|35.0045|135.8686|4|3
Paranaguá|||||BR|PR|-25.5161|-48.5225|4|8
Pedra Azul|||||BR|ES|-20.41|-41.01|4|8
Pelotas|||||BR|RS|-31.7654|-52.3376|4|8
Penedo|||||BR|AL|-10.2903|-36.5864|4|r
Penedo|||||BR|RJ|-22.4369|-44.5225|4|8
Peso da Régua||ペゾ・ダ・レグア|페주다헤구아|Vale do Douro;Douro Valley;Régua;Douro|PT|Vila Real|41.1631|-7.7894|4|4
Petrolina|||||BR|PE|-9.3986|-40.5008|4|v
Phnom Penh||プノンペン|프놈펜||KH||11.5564|104.9282|4|2u
Piracicaba|||||BR|SP|-22.7253|-47.6492|4|8
Piranhas|||||BR|AL|-9.6236|-37.7569|4|r
Pohang||浦項|포항|ポハン|KR|North Gyeongsang|36.019|129.3435|4|a
Pokhara||ポカラ|포카라|Annapurna|NP||28.2096|83.9856|4|3b
Pomerode|||||BR|SC|-26.7406|-49.1767|4|8
Ponta Grossa|||||BR|PR|-25.095|-50.1619|4|8
Porto Belo|||||BR|SC|-27.1578|-48.5531|4|8
Porto de Pedras|||||BR|AL|-9.1594|-35.2947|4|r
Praia Grande||||Cânions do Sul|BR|SC|-29.1967|-49.95|4|8
Praia Grande|||||BR|SP|-24.0058|-46.4028|4|8
Praia Mole|||||BR|SC|-27.6022|-48.4325|4|8
Presidente Figueiredo|||||BR|AM|-2.0297|-60.0236|4|s
Pretoria||プレトリア|프리토리아|Tshwane|ZA|Gauteng|-25.7479|28.2293|4|k
Puerto Madryn||プエルト・マドリン|푸에르토마드린|Península Valdés|AR|Chubut|-42.7692|-65.0385|4|4h
Puerto Varas||プエルト・バラス|푸에르토바라스||CL|Los Lagos|-41.3195|-72.9854|4|z
Pyongyang||平壌|평양|ピョンヤン;Pyeongyang;P'yŏngyang;Pionguiangue|KP|Pyongyang|39.0392|125.7625|4|4i
Rio das Ostras|||||BR|RJ|-22.5269|-41.945|4|8
Rishikesh||リシケーシュ|리시케시||IN|Uttarakhand|30.0869|78.2676|4|14
Rondonópolis|||||BR|MT|-16.4708|-54.6356|4|1d
Rothenburg ob der Tauber||ローテンブルク|로텐부르크|Rothenburg|DE|Bayern|49.3772|10.1797|4|g
Saitama||さいたま|사이타마|Omiya;大宮|JP|Saitama|35.8617|139.6455|4|3
Sakai||堺|사카이|さかい|JP|Osaka|34.5733|135.483|4|3
Salinópolis||||Salinas|BR|PA|-0.6136|-47.3561|4|17
Samarkand|Samarcanda|サマルカンド|사마르칸트|Samarqand|UZ||39.627|66.975|4|4j
San Marino||サンマリノ|산마리노||SM||43.9424|12.4578|4|4k
San Miguel de Allende||サン・ミゲル・デ・アジェンデ|산미겔데아옌데||MX|Guanajuato|20.9144|-100.7452|4|u
Santa Cruz Cabrália|||||BR|BA|-16.2794|-39.0247|4|y
Santa Cruz de la Sierra||サンタクルス|산타크루스|Santa Cruz|BO|Santa Cruz|-17.7833|-63.1821|4|2b
Santa Maria|||||BR|RS|-29.6842|-53.8069|4|8
Santo Amaro do Maranhão|||||BR|MA|-2.5011|-43.2553|4|n
Santo Antônio de Lisboa|||||BR|SC|-27.505|-48.52|4|8
Santo Antônio do Pinhal|||||BR|SP|-22.8269|-45.6631|4|8
Sarajevo||サラエボ|사라예보|Сарајево|BA||43.8563|18.4131|4|4l
Segovia||セゴビア|세고비아||ES|Castilla y León|40.9429|-4.1088|4|0
Sejong||世宗|세종|セジョン;Sejong City|KR|Sejong|36.48|127.289|4|a
Seongnam||城南|성남|ソンナム;Pangyo;Bundang|KR|Gyeonggi|37.42|127.1265|4|a
Serra|||||BR|ES|-20.1286|-40.3078|4|8
Serra Negra|||||BR|SP|-22.6122|-46.7006|4|8
Shimoda||下田|시모다|しもだ;Izu;伊豆;いず;伊豆半島|JP|Shizuoka|34.6795|138.9451|4|3
Shizuoka||静岡|시즈오카|しずおか|JP|Shizuoka|34.9756|138.3828|4|3
Sobral|||||BR|CE|-3.6861|-40.3497|4|n
Socorro|||||BR|SP|-22.5914|-46.5289|4|8
St. Moritz|Saint-Moritz|サンモリッツ|생모리츠|Sankt Moritz;St Moritz|CH|Graubünden|46.4908|9.8355|4|1i
Stellenbosch||ステレンボッシュ|스텔렌보스||ZA|Western Cape|-33.9321|18.8602|4|k
Sucre||スクレ|수크레||BO|Chuquisaca|-19.0196|-65.2619|4|2b
São Francisco de Paula|||||BR|RS|-29.4481|-50.5839|4|8
São Francisco do Sul|||||BR|SC|-26.2433|-48.6383|4|8
São Gonçalo|||||BR|RJ|-22.8269|-43.0539|4|8
São Joaquim|||||BR|SC|-28.2939|-49.9317|4|8
São José do Rio Preto||||Rio Preto|BR|SP|-20.8113|-49.3758|4|8
São Lourenço|||||BR|MG|-22.1164|-45.0544|4|8
São Luiz do Paraitinga|||||BR|SP|-23.2219|-45.3103|4|8
São Miguel das Missões||||Missões|BR|RS|-28.5561|-54.5547|4|8
São Raimundo Nonato||||Serra da Capivara|BR|PI|-9.0153|-42.6992|4|n
São Roque|||||BR|SP|-23.5289|-47.1356|4|8
São Roque de Minas||||Serra da Canastra|BR|MG|-20.2489|-46.3667|4|8
São Tomé||サントメ|상투메|Sao Tome|ST||0.3365|6.7273|4|4m
São Vicente|||||BR|SP|-23.9631|-46.3919|4|8
Tamandaré|||||BR|PE|-8.76|-35.1047|4|v
Tashkent||タシケント|타슈켄트|Toshkent|UZ||41.2995|69.2401|4|4n
Tehran|Teerã|テヘラン|테헤란|تهران|IR||35.6892|51.389|4|4o
Tibau do Sul|||||BR|RN|-6.1872|-35.0911|4|n
Tirana||ティラナ|티라나|Tiranë|AL||41.3275|19.8187|4|4p
Tokushima||徳島|도쿠시마|とくしま;Naruto|JP|Tokushima|34.0703|134.5548|4|3
Tottori||鳥取|돗토리|とっとり;Tottori Sand Dunes|JP|Tottori|35.5011|134.2351|4|3
Toyama||富山|도야마|とやま;Tateyama;Kurobe|JP|Toyama|36.6953|137.2113|4|3
Tramandaí|||||BR|RS|-29.9847|-50.1336|4|8
Trindade|||||BR|RJ|-23.35|-44.723|4|8
Tunis|Túnis|チュニス|튀니스|تونس|TN||36.8065|10.1815|4|4q
Uberaba|||||BR|MG|-19.7472|-47.9317|4|8
Udaipur||ウダイプル|우다이푸르||IN|Rajasthan|24.5854|73.7125|4|14
Ulaanbaatar|Ulan Bator|ウランバートル|울란바토르|Улаанбаатар|MN||47.8864|106.9057|4|4r
Ulleungdo||鬱陵島|울릉도|ウルルンド;Ulleung|KR|North Gyeongsang|37.4844|130.9057|4|a
Utsunomiya||宇都宮|우쓰노미야|うつのみや;Utsunomiya Gyoza|JP|Tochigi|36.5551|139.8826|4|3
Vale do Capão||||Caeté-Açu;Capão|BR|BA|-12.61|-41.493|4|y
Vientiane||ビエンチャン|비엔티안||LA||17.9757|102.6331|4|3g
Vila de São Jorge||||São Jorge|BR|GO|-14.1717|-47.8178|4|8
Vinhedo||||Hopi Hari|BR|SP|-23.0297|-46.975|4|8
Visconde de Mauá|||||BR|RJ|-22.3325|-44.5367|4|8
Vitória da Conquista|||||BR|BA|-14.8661|-40.8394|4|y
Várzea Grande|||||BR|MT|-15.6467|-56.1325|4|1d
Wakayama||和歌山|와카야마|わかやま|JP|Wakayama|34.226|135.1675|4|3
Wonju||原州|원주|ウォンジュ|KR|Gangwon|37.3422|127.9202|4|a
Yamagata||山形|야마가타|やまがた;Zao;Yamadera|JP|Yamagata|38.2405|140.3634|4|3
Yamaguchi||山口|야마구치|やまぐち|JP|Yamaguchi|34.1785|131.4737|4|3
Yangon||ヤンゴン|양곤|Rangoon;Rangum|MM||16.8409|96.1735|4|43
Yangyang||襄陽|양양|ヤンヤン|KR|Gangwon|38.0754|128.619|4|a
Yerevan|Erevan|エレバン|예레반|Երևան;Ierevan|AM||40.1792|44.4991|4|4s
York||ヨーク|요크||GB|England|53.96|-1.0873|4|5
Zhangjiajie||張家界|장자제|张家界;Avatar Mountains|CN|Hunan|29.117|110.4792|4|f
Águas de Lindóia|||||BR|SP|-22.4761|-46.6328|4|8
Abuja||アブジャ|아부자||NG||9.0765|7.3986|3|4b
Antananarivo||アンタナナリボ|안타나나리보|Tana;Madagascar|MG||-18.8792|47.5079|3|4t
Apia||アピア|아피아|Samoa|WS||-13.8506|-171.7513|3|4u
Ashgabat|Asgabate|アシガバート|아시가바트|Aşgabat|TM||37.9601|58.3261|3|4v
Asmara||アスマラ|아스마라||ER||15.3229|38.9251|3|4w
Baghdad|Bagdá|バグダッド|바그다드|بغداد|IQ||33.3152|44.3661|3|4x
Bamako||バマコ|바마코||ML||12.6392|-8.0029|3|4y
Bandar Seri Begawan||バンダルスリブガワン|반다르스리브가완|Brunei|BN||4.9031|114.9398|3|4z
Bangui||バンギ|방기||CF||4.3947|18.5582|3|50
Banjul||バンジュール|반줄||GM||13.4549|-16.579|3|51
Basseterre||バセテール|바스테르|Saint Kitts|KN||17.3026|-62.7177|3|52
Belmopan||ベルモパン|벨모판|Belize|BZ||17.251|-88.759|3|53
Bishkek||ビシュケク|비슈케크|Бишкек|KG||42.8746|74.5698|3|54
Bissau||ビサウ|비사우||GW||11.8636|-15.5977|3|55
Brazzaville||ブラザビル|브라자빌||CG||-4.2634|15.2429|3|56
Chișinău|Chisinau|キシナウ|키시너우|Kishinev|MD||47.0105|28.8638|3|57
Conakry|Conacri|コナクリ|코나크리||GN||9.6412|-13.5784|3|58
Damascus|Damasco|ダマスカス|다마스쿠스|دمشق|SY||33.5138|36.2765|3|59
Dili|Díli|ディリ|딜리|Timor-Leste|TL||-8.5569|125.5603|3|5a
Djibouti|Djibuti|ジブチ|지부티||DJ||11.5721|43.1456|3|5b
Dodoma||ドドマ|도도마||TZ||-6.163|35.7516|3|2z
Dushanbe|Duchambe|ドゥシャンベ|두샨베|Душанбе|TJ||38.5598|68.787|3|5c
Freetown||フリータウン|프리타운||SL||8.4657|-13.2317|3|5d
Funafuti||フナフティ|푸나푸티|Tuvalu|TV||-8.5211|179.1983|3|5e
Gaborone||ハボローネ|가보로네||BW||-24.6282|25.9231|3|5f
Georgetown||ジョージタウン|조지타운|Guyana|GY||6.8013|-58.1551|3|5g
Gitega||ギテガ|기테가||BI||-3.4271|29.9246|3|5h
Harare||ハラレ|하라레||ZW||-17.8252|31.0335|3|3v
Honiara||ホニアラ|호니아라|Solomon Islands|SB||-9.4456|159.9729|3|5i
Islamabad||イスラマバード|이슬라마바드|اسلام آباد|PK||33.6844|73.0479|3|5j
Juba||ジュバ|주바||SS||4.8594|31.5713|3|5k
Kabul|Cabul|カブール|카불|کابل|AF||34.5553|69.2075|3|5l
Kampala||カンパラ|캄팔라||UG||0.3476|32.5825|3|5m
Khartoum|Cartum|ハルツーム|하르툼|الخرطوم|SD||15.5007|32.5599|3|5n
Kigali||キガリ|키갈리||RW||-1.9441|30.0619|3|5o
Kingstown||キングスタウン|킹스타운|Saint Vincent|VC||13.16|-61.2248|3|5p
Kinshasa||キンシャサ|킨샤사||CD||-4.4419|15.2663|3|5q
Libreville||リーブルビル|리브르빌||GA||0.4162|9.4673|3|5r
Lilongwe||リロングウェ|릴롱궤|Malawi|MW||-13.9626|33.7741|3|5s
Lomé||ロメ|로메|Lome|TG||6.1256|1.2254|3|5t
Lusaka||ルサカ|루사카||ZM||-15.3875|28.3228|3|5u
Maebashi||前橋|마에바시|まえばし|JP|Gunma|36.3895|139.0634|3|3
Majuro||マジュロ|마주로|Marshall Islands|MH||7.0897|171.3803|3|5v
Malabo||マラボ|말라보||GQ||3.7504|8.7371|3|5w
Managua||マナグア|마나과||NI||12.115|-86.2362|3|5x
Maseru||マセル|마세루||LS||-29.3151|27.4869|3|5y
Mbabane||ムババーネ|음바바네|Lobamba;Eswatini|SZ||-26.3054|31.1367|3|5z
Mogadishu|Mogadíscio|モガディシュ|모가디슈|Muqdisho|SO||2.0469|45.3182|3|60
Monrovia||モンロビア|몬로비아||LR||6.3156|-10.8074|3|61
Moroni||モロニ|모로니|Comoros;Comores|KM||-11.7172|43.2473|3|62
N'Djamena|Jamena|ンジャメナ|은자메나|Ndjamena|TD||12.1348|15.0557|3|63
Naypyidaw||ネピドー|네피도|Nay Pyi Taw|MM||19.7633|96.0785|3|43
Ngerulmud||ゲルルムッド|응게룰무드|Melekeok;Palau|PW||7.5006|134.6243|3|64
Niamey|Niamei|ニアメ|니아메||NE||13.5116|2.1254|3|65
Nouakchott||ヌアクショット|누악쇼트||MR||18.0735|-15.9582|3|66
Nuku'alofa||ヌクアロファ|누쿠알로파|Nukualofa;Tonga|TO||-21.1394|-175.2018|3|67
Ouagadougou|Uagadugu|ワガドゥグー|와가두구||BF||12.3714|-1.5197|3|68
Palikir||パリキール|팔리키르|Micronesia|FM||6.9248|158.161|3|69
Paramaribo||パラマリボ|파라마리보|Suriname|SR||5.852|-55.2038|3|6a
Podgorica||ポドゴリツァ|포드고리차|Подгорица|ME||42.4304|19.2594|3|3c
Port Moresby||ポートモレスビー|포트모르즈비|Papua New Guinea|PG||-9.4438|147.1803|3|6b
Port Vila||ポートビラ|포트빌라|Vanuatu|VU||-17.7333|168.3273|3|6c
Port of Spain|Porto de Espanha|ポートオブスペイン|포트오브스페인|Trinidad|TT||10.6549|-61.5019|3|6d
Port-au-Prince|Porto Príncipe|ポルトープランス|포르토프랭스||HT||18.5944|-72.3074|3|6e
Porto-Novo||ポルトノボ|포르토노보||BJ||6.4969|2.6289|3|6f
Pristina||プリシュティナ|프리슈티나|Prishtina;Prishtinë;Kosovo|XK||42.6629|21.1655|3|33
Ramallah|Ramala|ラマッラ|라말라|رام الله;Palestine;Palestina|PS|West Bank|31.9038|35.2034|3|34
Roseau||ロゾー|로조|Dominica|DM||15.3092|-61.3794|3|6g
Saga||佐賀|사가|さが|JP|Saga|33.2494|130.2988|3|3
San Salvador||サンサルバドル|산살바도르|El Salvador|SV||13.6929|-89.2182|3|6h
Sanaa|Saná|サナア|사나|صنعاء|YE||15.3694|44.191|3|6i
Skopje|Escópia|スコピエ|스코페|Скопје|MK||41.9981|21.4254|3|4g
Sri Jayawardenepura Kotte||スリジャヤワルダナプラコッテ|스리자야와르데네푸라코테|Kotte|LK||6.8868|79.9187|3|38
St. George's|Saint George's|セントジョージズ|세인트조지스|Grenada|GD||12.0561|-61.7488|3|6j
St. John's|Saint John's|セントジョンズ|세인트존스|Antigua;Antigua and Barbuda|AG||17.1274|-61.8468|3|6k
Suva||スバ|수바||FJ||-18.1248|178.4501|3|3k
Tarawa||タラワ|타라와|South Tarawa;Bairiki;Kiribati|KI||1.329|172.979|3|6l
Tegucigalpa||テグシガルパ|테구시갈파||HN||14.0723|-87.1921|3|6m
Thimphu|Timbu|ティンプー|팀부||BT||27.4728|89.639|3|6n
Tripoli|Trípoli|トリポリ|트리폴리|طرابلس|LY||32.8872|13.1913|3|6o
Tsu||津|쓰|つ|JP|Mie|34.7303|136.5086|3|3
Vaduz||ファドゥーツ|파두츠|Liechtenstein|LI||47.141|9.5209|3|6p
Windhoek||ウィントフック|빈트후크|Namibia|NA||-22.5609|17.0658|3|6q
Yamoussoukro|Iamussucro|ヤムスクロ|야무수크로||CI||6.8276|-5.2893|3|6r
Yaoundé|Iaundé|ヤウンデ|야운데|Yaounde|CM||3.848|11.5021|3|6s
Yaren||ヤレン|야렌|Nauru|NR||-0.5477|166.9209|3|6t
Shimokitazawa||下北沢|시모키타자와|しもきたざわ;Shimokita;下北;シモキタ|JP|Tokyo|35.6613|139.668|6|3
Odaiba||お台場|오다이바|おだいば;台場;Daiba;Rainbow Bridge;レインボーブリッジ|JP|Tokyo|35.627|139.775|6|3
Harajuku||原宿|하라주쿠|はらじゅく;竹下通り;Takeshita Street;Omotesando;表参道|JP|Tokyo|35.6702|139.7027|6|3
Nakameguro||中目黒|나카메구로|なかめぐろ;Naka-Meguro;目黒川;Meguro River|JP|Tokyo|35.644|139.699|5|3
Kichijoji||吉祥寺|기치조지|きちじょうじ;Kichijōji;井の頭公園;Inokashira Park|JP|Tokyo|35.7033|139.5797|5|3
Roppongi||六本木|롯폰기|ろっぽんぎ;Roppongi Hills;六本木ヒルズ|JP|Tokyo|35.6628|139.7314|5|3
Ikebukuro||池袋|이케부쿠로|いけぶくろ;Sunshine City;サンシャインシティ|JP|Tokyo|35.7295|139.7109|5|3
Ueno||上野|우에노|うえの;Ueno Park;上野公園;Ueno Zoo|JP|Tokyo|35.7138|139.7773|5|3
Ebisu||恵比寿|에비스|えびす;Yebisu Garden Place|JP|Tokyo|35.6467|139.7101|5|3
Jiyugaoka||自由が丘|지유가오카|じゆうがおか;Jiyūgaoka|JP|Tokyo|35.6077|139.6687|4|3
Yuigahama||由比ヶ浜|유이가하마|ゆいがはま;由比ガ浜;Yuigahama Beach|JP|Kanagawa|35.311|139.541|4|3
Yokosuka||横須賀|요코스카|よこすか|JP|Kanagawa|35.2813|139.6722|4|3
Hayama||葉山|하야마|はやま;Isshiki Beach|JP|Kanagawa|35.2717|139.5858|4|3
Odawara||小田原|오다와라|おだわら;Odawara Castle;小田原城|JP|Kanagawa|35.2564|139.1551|4|3
Kawagoe||川越|가와고에|かわごえ;小江戸;Koedo|JP|Saitama|35.9251|139.4858|5|3
Chichibu||秩父|지치부|ちちぶ;Nagatoro;長瀞|JP|Saitama|35.9917|139.0856|4|3
Ito||伊東|이토|いとう;Itō;Izu Kogen;伊豆高原|JP|Shizuoka|34.9658|139.1019|4|3
Nasu||那須|나스|なす;Nasu Kogen;那須高原|JP|Tochigi|37.0236|140.1203|4|3
Kinugawa||鬼怒川|기누가와|きぬがわ;Kinugawa Onsen;鬼怒川温泉|JP|Tochigi|36.8217|139.7181|4|3
Kamikochi||上高地|가미코치|かみこうち;Kappa Bridge;河童橋|JP|Nagano|36.2489|137.6378|4|3
Arashiyama||嵐山|아라시야마|あらしやま;Sagano;嵯峨野;Togetsukyo;渡月橋;竹林の小径|JP|Kyoto|35.0094|135.6668|6|3
Fushimi Inari||伏見稲荷|후시미 이나리|ふしみいなり;伏見稲荷大社;Fushimi Inari Taisha;千本鳥居|JP|Kyoto|34.9671|135.7727|5|3
Kinosaki||城崎温泉|기노사키|きのさき;城崎;Kinosaki Onsen|JP|Hyogo|35.6262|134.8122|4|3
Arima||有馬温泉|아리마|ありま;有馬;Arima Onsen|JP|Hyogo|34.7969|135.2478|4|3
Ginzan Onsen||銀山温泉|긴잔 온센|ぎんざんおんせん;銀山;Ginzan|JP|Yamagata|38.5703|140.5306|4|3
Huis Ten Bosch||ハウステンボス|하우스텐보스|はうすてんぼす;Sasebo;佐世保|JP|Nagasaki|33.0853|129.7878|5|3
Shodoshima||小豆島|쇼도시마|しょうどしま;Shōdoshima;Olive Park|JP|Kagawa|34.48|134.23|4|3
Onna||恩納村|온나|おんなそん;Onna Village;万座毛;Manzamo;Okinawa resort|JP|Okinawa|26.497|127.853|5|3
Chatan||北谷|차탄|ちゃたん;American Village;アメリカンビレッジ|JP|Okinawa|26.3155|127.7594|4|3
Motobu||本部|모토부|もとぶ;Churaumi Aquarium;美ら海水族館;沖縄美ら海水族館|JP|Okinawa|26.6942|127.8779|5|3
Guam||グアム|괌|ぐあむ;Tumon;タモン;Hagåtña;Hagatna|GU||13.4443|144.7937|7|6u
Saipan||サイパン|사이판|さいぱん;Garapan;ガラパン|MP||15.1778|145.7508|6|6v
Nouméa||ヌメア|누메아|ぬめあ;Noumea;New Caledonia;ニューカレドニア;天国にいちばん近い島|NC||-22.2758|166.458|5|6w
Kauai||カウアイ島|카우아이|かうあい;Kaua'i;Lihue;リフエ|US|HI|22.0964|-159.5261|5|1m
Hawaii Island||ハワイ島|하와이섬|はわいとう;Big Island;Kona;コナ;Hilo;ヒロ;Mauna Kea;マウナケア|US|HI|19.6406|-155.9969|6|1m
Kaohsiung||高雄|가오슝|たかお;カオシュン;Kaohsiung City|TW||22.6273|120.3014|5|1x
Tainan||台南|타이난|たいなん;Tainan City|TW||22.9999|120.227|5|1x
Jiufen||九份|지우펀|きゅうふん;チウフェン;Jioufen|TW||25.1092|121.8449|5|1x
Yellowknife||イエローナイフ|옐로나이프|いえろーないふ;オーロラ;Aurora|CA|NT|62.454|-114.3718|5|6x
`;

  /* ------------------------------------------------------------------ texto */
  // minúsculas, sem acento, katakana -> hiragana, largura normalizada, pontuação vira espaço
  function fold(s) {
    let t = String(s == null ? '' : s).normalize('NFKD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase();   // edição japonesa: mantém dakuten (バリ ≠ パリ)
    t = t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    t = t.replace(/ß/g, 'ss').replace(/[æ]/g, 'ae').replace(/[ø]/g, 'o').replace(/[ł]/g, 'l').replace(/[đ]/g, 'd');
    return t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  // distância de edição (com transposição), parando cedo acima de max
  function editDist(a, b, max) {
    const n = a.length, m = b.length;
    if (Math.abs(n - m) > max) return max + 1;
    let p2 = null, p1 = [], cur;
    for (let j = 0; j <= m; j++) p1.push(j);
    for (let i = 1; i <= n; i++) {
      cur = [i]; let rowMin = i;
      for (let j = 1; j <= m; j++) {
        let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        cur.push(v); if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[m];
  }

  // romaji com vogal longa escrita (wapuro): toukyou, oosaka, kyouto -> tokyo, osaka, kyoto; ō já sai no fold
  const romaji = (k) => (/[a-z]/.test(k) ? k.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/ei(?=[^a-z]|$)/g, 'e') : k);

  /* ------------------------------------------------------------------ dados */
  let LIST = null;
  function all() {
    if (LIST) return LIST;
    LIST = DATA.split('\n').filter(Boolean).map((ln, i) => {
      const f = ln.split('|');
      const e = {
        id: i, name: f[0], names: { pt: f[1] || f[0], ja: f[2] || f[0], ko: f[3] || f[0] },
        alts: f[4] ? f[4].split(';') : [], cc: f[5], admin: f[6], lat: +f[7], lng: +f[8], pop: +f[9] || 1, tz: TZ[parseInt(f[10], 36)] || '',
      };
      const keys = [e.name, f[1], f[2], f[3]].concat(e.alts).filter(Boolean).map(fold);
      e.keys = keys.filter((k, j) => k && keys.indexOf(k) === j);
      e.rkeys = e.keys.map(romaji);
      return e;
    });
    return LIST;
  }

  /* ------------------------------------------------------------------ busca
     Pontos por chave (match): igual 1000 · começa com 820 · uma palavra começa com 640 · contém 420 ·
     aproximado (1 erro a partir de 4 letras, 2 a partir de 7) 330 - 70 por erro. Soma popularidade e
     preferência de país (opts.cc). A consulta pode trazer ", região" depois do nome (é ignorada). */
  function scoreKey(k, q) {
    if (k === q) return 1000;
    if (k.startsWith(q)) return 820 - Math.min(60, k.length - q.length);
    if (k.indexOf(' ' + q) >= 0) return 640;
    if (q.length >= 3 && k.indexOf(q) >= 0) return 420;
    if (q.length >= 4) {
      const max = q.length >= 7 ? 2 : 1;
      const head = editDist(k.slice(0, q.length), q, max);          // prefixo com erro ("gramad" ~ "gramdo")
      const whole = editDist(k, q, max);                             // palavra inteira com erro ("sao paolo")
      const d = Math.min(head, whole);
      if (d <= max) return 330 - 70 * d;
    }
    return 0;
  }
  function search(query, opts) {
    opts = opts || {};
    const lang = opts.lang || 'pt', limit = opts.limit || 8;
    const raw = String(query || '').split(/[,、，]| · /)[0];
    const q = fold(raw).replace(/[、，]/g, ' ').trim(), qr = romaji(q);
    if (!q) return [];
    const out = [];
    all().forEach((e) => {
      let best = 0;
      for (const k of e.keys) { const s = scoreKey(k, q); if (s > best) best = s; if (best === 1000) break; }
      if (best < 1000 && qr !== q) e.rkeys.forEach((k) => { const s = scoreKey(k, qr) - 1; if (s > best) best = s; });
      if (!best) return;
      out.push({ e, m: best, s: best + e.pop * 24 + (opts.cc && e.cc === opts.cc ? (opts.ccBonus || 45) : 0) });
    });
    out.sort((a, b) => b.s - a.s || b.e.pop - a.e.pop);
    return out.slice(0, limit).map((r) => toPlace(r.e, lang, r.s, r.m));
  }
  function toPlace(e, lang, score, match) {
    return { match: match || 0, id: e.id, name: e.names[lang] || e.name, intl: e.name, cc: e.cc, admin: e.admin, lat: e.lat, lng: e.lng, tz: e.tz, pop: e.pop, score: score || 0, source: 'offline' };
  }
  const byId = (id) => { const e = all()[id]; return e ? toPlace(e, 'pt') : null; };

  /* ------------------------------------------------------------------ geografia */
  const D2R = Math.PI / 180;
  function distanceKm(a, b) {
    const dLat = (b.lat - a.lat) * D2R, dLng = (b.lng - a.lng) * D2R;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // lugares do gazetteer mais perto de um ponto (opcional: só de um país)
  function nearest(lat, lng, opts) {
    opts = opts || {};
    const p = { lat, lng }, n = opts.limit || 1;
    const r = all().filter((e) => !opts.cc || e.cc === opts.cc).map((e) => ({ e, d: distanceKm(p, e) }));
    r.sort((a, b) => a.d - b.d);
    return r.slice(0, n).map((x) => Object.assign(toPlace(x.e, opts.lang || 'pt'), { km: x.d }));
  }
  // fuso provável: o do lugar conhecido mais próximo (do mesmo país, se informado); longe de tudo, pela longitude
  function guessTz(lat, lng, cc) {
    if (!isFinite(lat) || !isFinite(lng)) return '';
    let n = cc ? nearest(lat, lng, { cc })[0] : null;
    if (!n || n.km > 2500) n = nearest(lat, lng)[0];
    if (n && n.km < 1500) return n.tz;
    const off = Math.round(lng / 15);
    return off === 0 ? 'Etc/GMT' : 'Etc/GMT' + (off > 0 ? '-' : '+') + Math.abs(off);   // sinais do Etc/ são invertidos
  }

  /* ------------------------------------------------------------------ OpenStreetMap Nominatim (online)
     Política de uso: no máximo 1 pedido por segundo, identificação pelo Referer (o navegador manda),
     sem cabeçalhos extras. Devolve [] em erro ou tempo esgotado: quem chama decide o que mostrar. */
  const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
  let lastAt = 0, queue = Promise.resolve();
  function nominatimURL(q, lang, limit) {
    const u = new URLSearchParams({ q: String(q).slice(0, 120), format: 'jsonv2', addressdetails: '1', limit: String(limit || 5), 'accept-language': lang || 'pt' });
    return NOMINATIM + '?' + u.toString();
  }
  function fromNominatim(r, lang) {
    const a = r.address || {};
    const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
    if (!isFinite(lat) || !isFinite(lng)) return null;
    const cc = String(a.country_code || '').toUpperCase();
    const name = r.name || a.city || a.town || a.village || a.municipality || a.island || a.county || String(r.display_name || '').split(',')[0];
    let admin = a.state || a.province || a.region || a.county || '';
    if (cc === 'BR' && a['ISO3166-2-lvl4']) admin = String(a['ISO3166-2-lvl4']).replace(/^BR-/, '');
    return { id: null, name: String(name || '').trim(), intl: String(name || '').trim(), cc, admin, lat: Math.round(lat * 1e4) / 1e4, lng: Math.round(lng * 1e4) / 1e4, tz: guessTz(lat, lng, cc), pop: 0, score: 0, source: 'osm', display: r.display_name || '' };
  }
  function onlineSearch(q, opts) {
    opts = opts || {};
    const f = opts.fetch || (typeof fetch === 'function' ? fetch : null);
    if (!f || !String(q || '').trim()) return Promise.resolve([]);
    const run = () => new Promise((resolve) => {
      const wait = Math.max(0, lastAt + 1000 - Date.now());
      setTimeout(() => {
        lastAt = Date.now();
        const ctl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = setTimeout(() => { if (ctl) ctl.abort(); resolve([]); }, opts.timeout || 4000);
        f(nominatimURL(q, opts.lang, opts.limit), { signal: ctl ? ctl.signal : undefined, referrerPolicy: 'strict-origin-when-cross-origin', credentials: 'omit' })
          .then((r) => (r.ok ? r.json() : []))
          .then((js) => { clearTimeout(timer); resolve((Array.isArray(js) ? js : []).map((r) => fromNominatim(r, opts.lang)).filter((p) => p && p.name)); })
          .catch(() => { clearTimeout(timer); resolve([]); });
      }, wait);
    });
    const p = queue.then(run);           // em fila: nunca dois pedidos no mesmo segundo
    queue = p.catch(() => []);
    return p;
  }

  return { search, byId, fold, editDist, distanceKm, nearest, guessTz, onlineSearch, nominatimURL, fromNominatim, size: () => all().length };
});
