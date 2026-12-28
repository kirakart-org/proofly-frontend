const unsplash = (id: string, width = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

const portrait = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=faces&w=240&h=240&q=80`;

export const bakeryImages = {
  croissants: unsplash("1623334044303-241021148842", 1600),
  croissantDark: unsplash("1555507036-ab1f4038808a", 1600),
  sourdough: unsplash("1586444248902-2f64eddc13df"),
  slicedLoaf: unsplash("1549931319-a545dcf3bc73"),
  ryeLoaves: unsplash("1509440159596-0249088772ff"),
  cinnamonRolls: unsplash("1509365465985-25d11c17e812"),
  fruitTarts: unsplash("1495147466023-ac5c588e2e94"),
  cookies: unsplash("1558961363-fa8fdf82db35"),
  meringuePie: unsplash("1519915028121-7d3463d20b13"),
  chocolateCake: unsplash("1578985545062-69928b1d9587"),
  berryCake: unsplash("1559620192-032c4bc4674e"),
  brioche: unsplash("1598373182133-52452f7691ef"),
  baker: unsplash("1517686469429-8bdb88b9f907", 1400),
  shop: unsplash("1517433670267-08bbd4be890f", 1400),
  counter: unsplash("1587241321921-91a834d6d191", 1400),
  display: unsplash("1568254183919-78a4f43a2877"),
  tray: unsplash("1483695028939-5bb13f8648b0"),
  basket: unsplash("1608198093002-ad4e005484ec"),
  cafeCroissants: unsplash("1530610476181-d83430b64dcd"),
};

export const portraitImages = {
  one: portrait("1494790108377-be9c29b29330"),
  two: portrait("1507003211169-0a1dd7228f2d"),
  three: portrait("1544005313-94ddf0286df2"),
  four: portrait("1500648767791-00dcc994a43e"),
};

export const photoImages = {
  canyonRoad: unsplash("1500530855697-b586d89ba3ee", 1800),
  mistyPeaks: unsplash("1506905925346-21bda4d32df4", 1600),
  valley: unsplash("1506744038136-46273834b3fb"),
  dusk: unsplash("1475924156734-496f6cac6ec1"),
  waves: unsplash("1518837695005-2083093ee35b"),
  shore: unsplash("1505142468610-359e7d316be0"),
  forest: unsplash("1441974231531-c6227db76b6e"),
  portrait: unsplash("1524504388940-b1c1722653e1"),
  portraitBlue: unsplash("1534528741775-53994a69daeb"),
  portraitTeal: unsplash("1529626455594-4ff0802cfb7e"),
  portraitPink: unsplash("1531746020798-e6953c6e8e04"),
  wedding: unsplash("1519741497674-611481863552"),
  photographer: unsplash("1493863641943-9b68992a8d07", 1400),
  summit: unsplash("1492691527719-9d1e07e534b4"),
  lenses: unsplash("1516035069371-29a1b244cc32"),
  prints: unsplash("1452587925148-ce544e77e70d"),
  studio: unsplash("1471341971476-ae15ff5dd4ea"),
};

export const agencyImages = {
  gradient: unsplash("1618005182384-a83a8bd57fbe", 1600),
  neon: unsplash("1614850523459-c2f4c699c52e"),
  wave: unsplash("1620641788421-7a1c342ea42e"),
  lines: unsplash("1634017839464-5c339ebe3cb4"),
  swirl: unsplash("1604871000636-074fa5117945"),
  dashboard: unsplash("1551288049-bebda4e38f71"),
  uiDesign: unsplash("1559028012-481c04fa702d"),
  wireframes: unsplash("1586717791821-3f44a563fa4c"),
  branding: unsplash("1561070791-2526d30994b5"),
  mobile: unsplash("1512941937669-90a1b58e7e9c"),
  code: unsplash("1498050108023-c5249f4df085"),
  blueprint: unsplash("1600132806370-bf17e65e942f"),
  team: unsplash("1522071820081-009f0129c71c", 1400),
  workshop: unsplash("1552664730-d307ca884978"),
  office: unsplash("1497215728101-856f4ea42174"),
  planning: unsplash("1531403009284-440f080d1e12"),
};

export const imageLibrary = [
  ...Object.entries(bakeryImages).map(([name, url]) => ({ name, url })),
  ...Object.entries(photoImages).map(([name, url]) => ({ name: `Photo ${name}`, url })),
  ...Object.entries(agencyImages).map(([name, url]) => ({ name: `Agency ${name}`, url })),
  ...Object.entries(portraitImages).map(([name, url]) => ({ name: `Portrait ${name}`, url })),
];
