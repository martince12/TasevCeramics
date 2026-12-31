const stoneAssets = prefix => ({ initial: `${prefix}/unfinished.webp`, prepared: `${prefix}/prepared.webp`, finished: `${prefix}/finished.webp` });

export const stoneExperience = {
  id: "stone", reserveScrollLayout: true, backHref: "/#gallery", width: 1672, height: 941,
  label: "Концептуелна визуелизација на поставување декоративен камен",
  initialAlt: "Концептуелен необработен надворешен ѕид со видлив архитектонски агол и постојна тераса пред поставување декоративен камен",
  caption: "Концептуелна визуелизација на изработката. Подготовката и начинот на поставување зависат од каменот, подлогата и условите на проектот.",
  assets: stoneAssets("/gallery-experience/stone"), mobileAssets: stoneAssets("/gallery-experience/stone/mobile"),
  fallbackStages: [
    { asset: "prepared", alt: "Истиот концептуелен надворешен ѕид со израмнета и подготвена површина, со зачувана околна архитектура", caption: "Подготовка и израмнување на ѕидот пред поставување на каменот." },
    { asset: "finished", alt: "Завршен концептуелен ѕид обложен со ситен природен декоративен камен во хоризонтални поместени редови и природно степенест раб", caption: "Природна текстура, поместени споеви и внимателно обработени архитектонски агли." },
  ],
  stages: [
    { start: 0, end: .12, title: "Сè започнува со добра основа.", description: "Природниот камен бара внимателно подготвена површина." },
    { start: .12, end: .32, title: "Подготовка на ѕидот", description: "Израмнување на површината за прецизно поставување на декоративниот камен." },
    { start: .32, end: .90, title: "Камен по камен", description: "Прецизно поставување, природна текстура и внимание на секој детал." },
    { start: .90, end: 1, title: "Природна текстура. Прецизна изработка.", description: "Погледнете ги нашите реализирани проекти." },
  ],
};

const poolAssets = prefix => ({
  initial: `${prefix}/unfinished.webp`, prepared: `${prefix}/prepared.webp`,
  waterproofed: `${prefix}/waterproofed.webp`, dry: `${prefix}/dry-finished.webp`, water: `${prefix}/finished-with-water.webp`,
});

export const poolExperience = {
  id: "pools", reserveScrollLayout: true, backHref: "/#gallery", width: 1672, height: 941,
  label: "Концептуелна визуелизација на изработка на базен",
  initialAlt: "Концептуелен празен бетонски базен со видливо дно, внатрешни ѕидови, рабови и околни патеки во современ двор",
  caption: "Концептуелна визуелизација на процесот. Подготовката, израмнувањето и хидроизолацијата зависат од подлогата и условите на проектот.",
  assets: poolAssets("/gallery-experience/pools"),
  mobileAssets: poolAssets("/gallery-experience/pools/mobile"),
  fallbackStages: [
    { asset: "prepared", alt: "Истиот концептуелен базен со израмнето бетонско дно, подготвени внатрешни ѕидови и околни патеки", caption: "Подготовка и израмнување на површините." },
    { asset: "waterproofed", alt: "Хидроизолација на внатрешните ѕидови и дното на концептуелниот базен, со зачувани отвори и одвод", caption: "Хидроизолација на внатрешноста пред поставување на мозаикот." },
    { asset: "dry", alt: "Завршен сув концептуелен базен со ситен син мозаик, светли окапници и големи таупе плочки на околните патеки", caption: "Ситен мозаик од околу 2 × 2 cm, светли окапници и големоформатна надворешна керамика." },
    { asset: "water", alt: "Истиот завршен концептуелен базен со чиста проѕирна вода низ која се гледа мозаикот", caption: "Завршен базен со видлив мозаик под чистата вода." },
  ],
  stages: [
    { start: 0, end: .08, title: "Сè започнува со добра основа.", description: "Прецизната изработка започнува со внимателна подготовка." },
    { start: .08, end: .25, title: "Подготовка на површините", description: "Внимателно израмнување и подготовка на основата пред поставување керамика." },
    { start: .25, end: .40, title: "Хидроизолација", description: "Внимателна заштита на површините пред поставување на мозаикот." },
    { start: .40, end: .65, title: "Мозаик со прецизна изработка", description: "Малите мозаични плочки создаваат усогласена и внимателно обработена површина." },
    { start: .65, end: .78, title: "Прецизно поставување на рабовите", description: "Окапниците создаваат чиста и усогласена завршница околу базенот." },
    { start: .78, end: .92, title: "Уредување на просторот околу базенот", description: "Прецизно поставена керамика за усогласен и функционален надворешен простор." },
    { start: .92, end: .96, compactFade: true, title: "Секој детал останува видлив.", description: "Мозаикот, окапниците и патеките во една усогласена целина." },
    { start: .96, end: 1, compactFade: true, title: "Од основата до совршена завршница.", description: "Погледнете ги нашите реализирани проекти." },
  ],
};

export const stairsAndTerraceExperience = {
  id: "stairs-and-terrace", reserveScrollLayout: true, backHref: "/#gallery", width: 1448, height: 1086,
  label: "Концептуелна визуелизација на изработка на скали и тераса",
  initialAlt: "Концептуелни стари бетонски скали со шест скалила, тераса и светла малтерисана бочна страна покрај куќа",
  caption: "Концептуелна визуелизација · Челата се поставуваат пред кошулицата и газиштата. Времето за врзување и сушење зависи од материјалите и условите на проектот.",
  assets: {
    initial: "/gallery-experience/stairs-and-terrace/unfinished.webp",
    prepared: "/gallery-experience/stairs-and-terrace/prepared.webp",
    risers: "/gallery-experience/stairs-and-terrace/risers-installed.webp",
    screed: "/gallery-experience/stairs-and-terrace/screed-complete.webp",
    finished: "/gallery-experience/stairs-and-terrace/finished.webp",
  },
  fallbackStages: [
    { asset: "prepared", alt: "Истите концептуелни скали и тераса со подготовка само на бетонските чела, газишта и под", caption: "Подготовка на бетонската подлога." },
    { asset: "risers", alt: "Сите шест керамички чела се поставени над постојните нерамни бетонски газишта, пред кошулица и подни плочки", caption: "Прво се поставуваат сите чела, а потоа се оставаат да се врзат." },
    { asset: "screed", alt: "Одделни израмнети газишта со кошулица зад веќе поставените керамички чела и подготвена тераса", caption: "Кошулицата се израмнува зад челата и се остава да се исуши пред поставување на газиштата." },
    { asset: "finished", alt: "Завршени концептуелни скали и тераса со сива керамика, мал керамички препуст и светли малтерисани ѕидови и бочни страни", caption: "Керамички газишта со препуст од околу 2 cm и усогласена тераса. Ѕидовите и бочните страни остануваат малтерисани." },
  ],
  stages: [
    { start: 0, end: .08, title: "Од стара до прецизно изработена површина.", description: "Секоја изработка започнува со внимателна подготовка." },
    { start: .08, end: .20, title: "Подготовка на подлогата", description: "Со соодветна подготовка се создава стабилна основа за изработка." },
    { start: .20, end: .37, title: "Формирање на скалилата", description: "Со прецизно поставување на челата се дефинира висината на секое скалило." },
    { start: .37, end: .40, compactFade: true, title: "Врзување на челата", description: "Поставените чела се оставаат да се врзат пред израмнувањето." },
    { start: .40, end: .54, title: "Израмнување на газиштата", description: "Со кошулица се подготвуваат рамни и усогласени основи за газиштата." },
    { start: .54, end: .57, compactFade: true, title: "Подготвено за следниот чекор", description: "Кошулицата се остава да се исуши пред поставување на керамиката." },
    { start: .57, end: .75, title: "Прецизно поставување на газиштата", description: "Усогласени висини, чисти рабови и внимание на секој детал." },
    { start: .75, end: .87, title: "Изработка на терасата", description: "Усогласена керамика за скалите и надворешниот простор." },
    { start: .87, end: 1, title: "Прецизност што се гледа.", description: "Погледнете ги нашите реализирани проекти." },
  ],
};

export const livingRoomExperience = {
  id: "living-room",
  reserveScrollLayout: true,
  backHref: "/#gallery",
  width: 1774,
  height: 887,
  label: "Концептуелна визуелизација на реновирање дневна соба",
  initialAlt: "Концептуелна дневна соба со големи стаклени врати, светли боени ѕидови и необработен бетонски под",
  caption: "Концептуелна визуелизација · Подготовката и кошулицата се избираат според подлогата и условите на проектот.",
  assets: {
    initial: "/gallery-experience/living-room/unfinished.webp",
    primed: "/gallery-experience/living-room/primed.webp",
    prepared: "/gallery-experience/living-room/prepared.webp",
    finished: "/gallery-experience/living-room/finished.webp",
  },
  fallbackStages: [
    { asset: "primed", alt: "Истиот под во концептуелната дневна соба со нанесена подготовка на бетонската подлога", caption: "Подготовка на подлогата пред израмнување." },
    { asset: "prepared", alt: "Израмнет под со чиста цементна кошулица во концептуелната дневна соба", caption: "Рамна и стабилна основа за подната керамика." },
    { asset: "finished", alt: "Завршена концептуелна дневна соба со таупе подни плочки и ниски керамички цокли од истиот материјал", caption: "Прецизно поставена подна керамика со усогласени цокли од 7 cm." },
  ],
  stages: [
    { start: 0, end: 0.10, title: "Сè започнува од основата.", description: "Добрата подготовка е клучна за прецизно поставување на подната керамика." },
    { start: 0.10, end: 0.25, title: "Подготовка на подлогата", description: "Со соодветна подготовка се создава стабилна основа за следните чекори." },
    { start: 0.25, end: 0.45, title: "Израмнување на подот", description: "Кошулицата создава рамна и стабилна површина за поставување на плочките." },
    { start: 0.45, end: 0.80, title: "Прецизност во секоја плочка", description: "Усогласени линии, рамна површина и внимателно поставена керамика." },
    { start: 0.80, end: 0.92, title: "Прецизна завршница", description: "Керамичките цокли од истиот материјал создаваат чист премин меѓу подот и ѕидовите." },
    { start: 0.92, end: 1, title: "Простор што добива нов живот.", description: "Прецизна изработка, од основата до последниот детал." },
  ],
};

export const kitchenExperience = {
  id: "kitchen",
  backHref: "/#gallery",
  assets: {
    initial: "/gallery-experience/kitchen/unfinished.webp",
    prepared: "/gallery-experience/kitchen/prepared.webp",
    finished: "/gallery-experience/kitchen/finished-taupe.webp",
  },
  stages: [
    { start: 0, end: 0.12, title: "Сè започнува со добра основа.", description: "Од стара површина до прецизна изработка." },
    { start: 0.12, end: 0.33, title: "Подготовка на ѕидовите", description: "Материјали и зајакнување избрани според состојбата на подлогата." },
    { start: 0.33, end: 0.5, title: "Израмнување на подот", description: "Рамна и стабилна основа за керамиката." },
    { start: 0.5, end: 0.85, title: "Прецизност во секоја плочка", description: "Усогласени линии. Чисти споеви. Внимателна изработка." },
    { start: 0.85, end: 1, title: "Од подготовка до завршница.", description: "Продолжете кон нашите реализирани проекти." },
  ],
};

export const bathroomExperience = {
  id: "bathroom",
  reserveScrollLayout: true,
  backHref: "/#gallery",
  width: 1774,
  height: 887,
  label: "Концептуелна визуелизација на реновирање бања",
  initialAlt: "Концептуелна бања пред реновирање, со ѕидана туш-преграда, вдлабнати ниши и необработен под",
  caption: "Концептуелна визуелизација · Подготовката и хидроизолацијата се избираат според подлогата и условите на проектот.",
  assets: {
    initial: "/gallery-experience/bathroom/unfinished.webp",
    prepared: "/gallery-experience/bathroom/prepared.webp",
    waterproofed: "/gallery-experience/bathroom/waterproofed.webp",
    finished: "/gallery-experience/bathroom/finished.webp",
    lit: "/gallery-experience/bathroom/finished-lit.webp",
  },
  fallbackStages: [
    { asset: "prepared", alt: "Истата концептуелна бања со подготвени ѕидови, ниши, преграда и кошулка", caption: "Подготвени површини и под со пад кон туш-одводот." },
    { asset: "waterproofed", alt: "Хидроизолација на туш-зоната, нишите, премините и подот во концептуелната бања", caption: "Заштита на влажните зони пред поставување керамика." },
    { asset: "lit", alt: "Завршена концептуелна бања со керамичка преграда и две осветлени вдлабнати ниши", caption: "Керамика со чисти рабови и суптилно осветлени ниши." },
  ],
  stages: [
    { start: 0, end: 0.10, title: "Сè започнува со добра подготовка.", description: "Прецизната изработка започнува со правилно подготвени површини." },
    { start: 0.10, end: 0.30, title: "Подготовка на површините", description: "Стабилна и прецизно подготвена основа за поставување керамика." },
    { start: 0.30, end: 0.45, title: "Заштита од влага", description: "Внимателна подготовка на влажните зони пред поставување на плочките." },
    { start: 0.45, end: 0.85, title: "Прецизност во секој детал", description: "Внимателно поставување на керамиката, со чисти линии, ниши и завршни рабови." },
    { start: 0.85, end: 1, title: "Детали што ја прават разликата.", description: "Од подготовката до финалната завршница." },
  ],
};
