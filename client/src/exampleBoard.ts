// The starter board shown on first run (and addable later from the box
// sheet). It is an ordinary box made of ordinary notes, pins, yarn, an
// enclosure, and a backdrop, so everything on it can be dragged, edited,
// copied, or deleted. The map itself is a bundled asset referenced by
// `builtinImage`; exports inline it as image data like any other backdrop.
// The English board is the canonical one for publishing; a Japanese
// translation of the same board is addable alongside it (see
// createJapaneseExampleBox at the bottom).

import type { Box, Endpoint, Note, Pin, Placement, Tag, Yarn, Kind, Wall } from "./types";

const note = (id: string, kind: Kind, color: string, text: string): Note => ({
  id, kind, color, text,
});
const place = (
  id: string, noteId: string, x: number, y: number, z: number,
  folded = false, rot = 0,
): Placement => ({ id, noteId, x, y, rot, z, folded });
const pin = (id: string, x: number, y: number): Pin => ({ id, x, y });
const yarn = (
  id: string,
  from: Endpoint,
  to: Endpoint,
  arrow: Yarn["arrow"] = "none",
  tags: Tag[] = [],
): Yarn => ({ id, from, to, arrow, tags });
const onNote = (id: string): Endpoint => ({ type: "placement", id });
const onPin = (id: string): Endpoint => ({ type: "pin", id });

export function createExampleBox(boxId: string): Box {
  const notes: Note[] = [
    note("tang-start", "long", "yellow",
      "Start here — this board is alive\n" +
      "It opens in view mode: tap a tag or a folded note to read it, drag to pan, pinch or scroll to zoom. Tap 編集 (edit) to change things.\n" +
      "In edit mode, drag any note, pull a red pin (or a blue free pin) to stretch yarn, and double-tap a note to edit it. Slide the wall names at the top to switch walls, and tap the box name to switch boxes."),
    note("tang-minute", "long", "blue",
      "Tang China in one minute\n" +
      "Founded in 618 after the Sui collapse, Tang ruled from Chang'an through a large bureaucracy, household and land registers, expanding examinations, and frontier garrisons.\n" +
      "Its capital drew merchants, monks, soldiers, and envoys from across Eurasia. Under Emperor Gaozong, around 660, Tang power and Tang claims reached their farthest west."),
    note("tang-read-map", "long", "orange",
      "How to read this map\n" +
      "Orange is the Tang core. The paler lands are protectorates and commanderies of very different kinds — not provinces painted one colour.\n" +
      "Anxi in the Tarim Basin had officials and garrisons. Farther west, Tang often worked through local kings and Turkic khans: titles, tribute, and temporary suzerainty. By 662 many western regions were in rebellion, and direct influence beyond the Pamirs was brief. The borders are modern reconstructions, not surveyed lines."),
    note("tang-credit", "long", "white",
      "Map credit — CC0\n" +
      "“Map of the Tang Empire and its Protectorates circa 660 CE”, via Wikimedia Commons. The Commons page credits the base map to naturalearthdata.com.\n" +
      "Licence: CC0 1.0 public domain dedication; attribution is not required and is kept here anyway.\n" +
      "https://commons.wikimedia.org/wiki/File:Map_of_the_Tang_Empire_and_its_Protectorates_circa_660_CE.png"),
    note("tang-changan", "short", "pink",
      "Chang'an\nCapital near modern Xi'an: court, markets, envoys, monks, and merchants."),
    note("tang-dunhuang", "short", "green",
      "Dunhuang\nGateway through the Hexi Corridor; routes split around the Taklamakan."),
    note("tang-kucha", "short", "blue",
      "Kucha & Anxi\nA garrisoned protectorate HQ guarding Tarim Basin oasis routes."),
    note("tang-sogdiana", "short", "orange",
      "Sogdiana\nSamarkand and Bukhara: rich merchant cities, still ruled locally."),
    note("tang-far-west", "short", "pink",
      "Far-west claims\nHerat and Kabul mark reach on paper, not direct Tang government."),
    note("tang-andong", "short", "green",
      "Andong frontier\nKorea changed fast: Baekje fell in 660, Goguryeo in 668."),
    note("tang-annan", "short", "yellow",
      "Annan\nSouthern protectorate in the Red River delta, far from Chang'an."),
    note("try-turn", "long", "pink",
      "Your turn\n" +
      "This wall is for poking at. Nothing here is precious: move things, rename the wall from the memo button, add a note, or delete the whole example box later.\n" +
      "The toolbar at the bottom switches between moving, yarn, pins, and enclosing. The frame icon fits the whole wall on screen."),
    note("try-bank", "long", "blue",
      "The bank keeps the originals\n" +
      "Every note lives in the bank below the wall (on the right on a wide screen). Drag one onto the wall to stick it up; drag a stuck note back to the bank to take it down.\n" +
      "“そのまま” sticks the same note, so edits show everywhere. “複製” makes a copy that then grows separately. Try the loose notes waiting in the bank."),
    note("try-same-note", "short", "yellow",
      "Same note, two walls\nThe blue Tang note here is the same original as on the map wall."),
    note("try-drag-me", "short", "green",
      "Drag me\nI am inside the dashed enclosure."),
    note("try-group-us", "short", "orange",
      "Group us\nDrag the enclosure label and we move together."),
    note("try-connect-us", "short", "pink",
      "Connect us\nPull my red pin to the blue pin."),
    note("try-backdrop", "long", "white",
      "Big pictures go underneath\n" +
      "Use the image button and choose the backdrop option to lay a map, floor plan, or reference picture under a whole wall — like the Tang map on the first wall. You can lay several.\n" +
      "Then pins, notes, yarn, and enclosures sit on top of them. Each backdrop's top-left handle moves it; the round handle at its corner resizes it, and its opacity goes down to 0%."),
    // Loose notes last, so they sit at the front of the bank waiting to be dragged.
    note("loose-thought", "short", "yellow",
      "A loose thought\nDrag me onto the wall."),
    note("loose-question", "long", "blue",
      "A question to investigate\n" +
      "What would you pin first: a place, a person, a date, or a contradiction?\n" +
      "Long notes like this one fold down to their first line on the wall; tap the round button to open or fold them."),
    note("loose-photo", "short", "white",
      "A photo goes here\nAdd one with the image button, crop it, and stick it up."),
  ];

  const mapWall: Wall = {
    id: "tang-map-wall",
    name: "Tang map — start here",
    memo:
      "Starter board: Tang China around 660, with explanations beside the map. " +
      "The pale western protectorates include brief and nominal suzerainty, not only direct rule. " +
      "Map: “Map of the Tang Empire and its Protectorates circa 660 CE” via Wikimedia Commons, " +
      "base map credited there to naturalearthdata.com, CC0 1.0.",
    backdrops: [{
      id: "bd-tang-map",
      builtinImage: "tang-660",
      x: 0, y: 220, w: 1050, h: 644, opacity: 1,
    }],
    placements: [
      place("p-start", "tang-start", 1090, 0, 20, false, -0.6),
      place("p-minute", "tang-minute", 1090, 288, 21, false, 0.5),
      place("p-read-map", "tang-read-map", 1090, 604, 22, false, -0.4),
      place("p-credit", "tang-credit", 1090, 978, 23, false, 0.4),
      // Place notes sit in the margins above and below the map, roughly
      // over/under their pins, so the leader yarns run near-parallel and
      // the map itself stays uncovered. The route yarns below connect
      // pin to pin along the corridor instead of note to note.
      place("p-changan", "tang-changan", 780, 25, 10, false, -1.2),
      place("p-dunhuang", "tang-dunhuang", 610, 25, 11, false, 1),
      place("p-kucha", "tang-kucha", 420, 25, 12, false, -0.8),
      place("p-sogdiana", "tang-sogdiana", 170, 25, 13, false, 1.1),
      place("p-far-west", "tang-far-west", 45, 895, 14, false, -1),
      place("p-andong", "tang-andong", 915, 25, 15, false, 0.8),
      place("p-annan", "tang-annan", 770, 895, 16, false, -0.7),
    ],
    pins: [
      pin("pin-changan", 848, 545),
      pin("pin-dunhuang", 667, 513),
      pin("pin-kucha", 530, 481),
      pin("pin-kashgar", 452, 513),
      pin("pin-samarkand", 284, 500),
      pin("pin-bukhara", 247, 500),
      pin("pin-kabul", 289, 558),
      pin("pin-herat", 168, 542),
      pin("pin-andong", 971, 497),
      pin("pin-annan", 830, 697),
    ],
    yarns: [
      yarn("y-changan", onNote("p-changan"), onPin("pin-changan")),
      yarn("y-dunhuang", onNote("p-dunhuang"), onPin("pin-dunhuang")),
      yarn("y-kucha", onNote("p-kucha"), onPin("pin-kucha")),
      yarn("y-kashgar", onNote("p-kucha"), onPin("pin-kashgar"), "none", [
        {
          id: "tag-four-garrisons",
          text: "Four Garrisons",
          body: "Kucha, Kashgar, Khotan, and Karashahr guarded the Tarim routes in this period; the set changed over time.",
          folded: true, orientation: "horizontal",
        },
      ]),
      yarn("y-samarkand", onNote("p-sogdiana"), onPin("pin-samarkand"), "none", [
        { id: "tag-local-rulers", text: "local rulers stayed", body: "", folded: true },
      ]),
      yarn("y-bukhara", onNote("p-sogdiana"), onPin("pin-bukhara")),
      yarn("y-kabul", onNote("p-far-west"), onPin("pin-kabul"), "none", [
        {
          id: "tag-claim-control",
          text: "claim ≠ control",
          body: "Tang titles and protectorates this far west rested on local rulers and a brief post-657 settlement. Treat the colour as suzerainty claimed, not administration from Chang'an.",
          folded: true, orientation: "horizontal",
        },
      ]),
      yarn("y-herat", onNote("p-far-west"), onPin("pin-herat")),
      yarn("y-andong", onNote("p-andong"), onPin("pin-andong")),
      yarn("y-annan", onNote("p-annan"), onPin("pin-annan")),
      yarn("y-route-west", onPin("pin-changan"), onPin("pin-dunhuang"), "forward", [
        { id: "tag-westbound", text: "westbound routes", body: "", folded: true },
      ]),
      yarn("y-route-tarim", onPin("pin-dunhuang"), onPin("pin-kucha"), "forward"),
    ],
    enclosures: [
      {
        id: "enc-explanations",
        x: 1072, y: -18, w: 244, h: 1248,
        label: "Explanations — drag me",
      },
    ],
  };

  const practiceWall: Wall = {
    id: "tang-practice-wall",
    name: "Try it yourself",
    memo: "A practice wall: drag the enclosure, pull yarn from a pin, and stick a loose note from the bank.",
    backdrops: [],
    placements: [
      place("p-try-turn", "try-turn", 40, 40, 10, false, -0.8),
      place("p-try-bank", "try-bank", 300, 40, 11, false, 0.7),
      place("p-try-minute", "tang-minute", 560, 40, 12, true, -0.5),
      place("p-try-same", "try-same-note", 720, 40, 13, false, 1),
      place("p-try-drag", "try-drag-me", 70, 450, 14, false, -1.4),
      place("p-try-group", "try-group-us", 230, 450, 15, false, 1.2),
      place("p-try-connect", "try-connect-us", 70, 620, 16, false, 0.6),
      place("p-try-backdrop", "try-backdrop", 540, 330, 17, false, -0.6),
    ],
    pins: [pin("pin-try", 330, 670)],
    yarns: [
      yarn("y-try", onNote("p-try-connect"), onPin("pin-try"), "forward", [
        {
          id: "tag-yarn-tag",
          text: "yarn can carry a tag",
          body: "Tap a tag to open or fold it. Tap the yarn itself to change its arrow, edit a tag, or add an explanation to one.",
          folded: true, orientation: "horizontal",
        },
      ]),
    ],
    enclosures: [
      {
        id: "enc-practice",
        x: 40, y: 410, w: 430, h: 340,
        label: "Drag this label",
      },
    ],
  };

  return {
    id: boxId,
    name: "Example: Tang China, c. 660",
    notes,
    walls: [mapWall, practiceWall],
  };
}

// The same board in Japanese, for the Japanese version and for reference
// screenshots of it. Built by translating the English board in place, so
// the layout, yarn, and backdrops stay identical; every id gets a "ja-"
// prefix so the two example boxes can sit side by side and be told apart
// (the box sheet looks for "ja-tang-start" vs "tang-start"). If a note is
// added to the English board, add its translation here too — an untranslated
// note would show up in English.
const JA_NOTE_TEXT: Record<string, string> = {
  "tang-start":
    "まずはここから\n" +
    "最初は見るだけモード。札や畳んだ付箋はタップで開いて読めて、ドラッグで移動、ピンチ／スクロールで拡大縮小。変えたくなったら「編集」をタップ。\n" +
    "編集モードでは付箋をドラッグで動かし、赤いピン（青い自由ピンでも）を引っ張ると毛糸が伸び、ダブルタップで編集。上の壁名スライドで壁切替、ボックス名タップでボックス切替。",
  "tang-minute":
    "唐を1分で\n" +
    "618年、隋の崩壊後に成立。長安を都に、官僚制・戸籍と土地の登録・科挙の拡大・辺境の駐屯軍で統治した。\n" +
    "都にはユーラシア各地から商人・僧・兵・使節が集まった。高宗の660年ごろ、唐の力と主張は最も西へ届いた。",
  "tang-read-map":
    "この地図の読み方\n" +
    "橙が唐の中核。薄い色は都護府や羈縻州で、同じ色の「省」ではない。\n" +
    "タリム盆地の安西には官吏と駐屯軍がいた。さらに西では現地の王やトルコ系可汗を通じ、称号・朝貢・一時的な宗主権で関わった。662年には西の多くで反乱が起き、パミール以西への直接の影響は短かった。境界は現代の復元で、測量された線ではない。",
  "tang-credit":
    "地図クレジット — CC0\n" +
    "“Map of the Tang Empire and its Protectorates circa 660 CE” via Wikimedia Commons。基図クレジットは naturalearthdata.com。\n" +
    "CC0 1.0（パブリックドメイン）。表示義務はないが、ここに残す。\n" +
    "https://commons.wikimedia.org/wiki/File:Map_of_the_Tang_Empire_and_its_Protectorates_circa_660_CE.png",
  "tang-changan": "長安\n現在の西安近く。宮廷・市場・使節・僧・商人が集まる都。",
  "tang-dunhuang": "敦煌\n河西回廊の玄関口。道はタクラマカンの南北へ分かれる。",
  "tang-kucha": "クチャと安西都護府\nタリム盆地のオアシス路を守る駐屯地の本部。",
  "tang-sogdiana": "ソグディアナ\nサマルカンドとブハラ。豊かだが統治は現地のまま。",
  "tang-far-west": "最西端の主張\nヘラートとカブールは紙の上の到達で、唐の直接統治ではない。",
  "tang-andong": "安東の辺境\n朝鮮は急変した。660年に百済、668年に高句麗が滅んだ。",
  "tang-annan": "安南\n紅河デルタの南方の都護府。長安からは遠い。",
  "try-turn":
    "あなたの番\n" +
    "この壁は触って試す用。何も大事じゃないので、動かす・壁名を変える・付箋を足す・見本ボックスごと消す、どれでもどうぞ。\n" +
    "下のツールバーで移動／毛糸／ピン／囲みを切り替える。枠アイコンで壁全体が画面に収まる。",
  "try-bank":
    "バンクに原本がある\n" +
    "付箋はみんな壁の下（広い画面では右）のバンクに住んでいる。壁へドラッグで貼り、壁の付箋をバンクへ戻すと剥がせる。\n" +
    "「そのまま」は同じ付箋なので編集が全部に反映。「複製」は分かれて育つ。バンクで待ってる付箋で試してみて。",
  "try-same-note": "同じ付箋、二つの壁\nここの青い唐の付箋は、地図の壁と同じ原本。",
  "try-drag-me": "ドラッグして\n破線の囲みの中にいるよ。",
  "try-group-us": "まとめて動かして\n囲みのラベルをドラッグすると一緒に動く。",
  "try-connect-us": "つないで\n赤いピンを青いピンまで引っ張って。",
  "try-backdrop":
    "大きな絵は下に敷く\n" +
    "画像ボタンから下地画像を選ぶと、地図・間取り・参考画像を壁全体の下に敷ける。1枚目の壁の唐の地図みたいに。何枚でも敷ける。\n" +
    "その上にピン・付箋・毛糸・囲みが乗る。左上の取っ手で移動、角の丸い取っ手で大きさ変更、濃さは0%まで下げられる。",
  "loose-thought": "浮かんだ考え\n壁へドラッグして貼って。",
  "loose-question":
    "調べたい疑問\n" +
    "最初にピンするのは何？ 場所、人、日付、それとも矛盾？\n" +
    "こういう長メモは壁では1行目だけに畳まれる。丸いボタンで開閉できる。",
  "loose-photo": "写真はここへ\n画像ボタンで追加して、切り抜いて貼る。",
};

const JA_TAG_TEXT: Record<string, { text: string; body: string }> = {
  "tag-four-garrisons": {
    text: "四鎮（しちん）",
    body: "クチャ・カシュガル・ホータン・カラシャールがこの時期タリムの道を守った。組み合わせは時代で変わる。",
  },
  "tag-local-rulers": { text: "現地の統治者はそのまま", body: "" },
  "tag-claim-control": {
    text: "主張 ≠ 統治",
    body: "この遠西の唐の称号や都護府は、現地の統治者と657年以降の短い取り決めに支えられていた。色は長安からの統治ではなく、主張された宗主権として読む。",
  },
  "tag-westbound": { text: "西行きの道", body: "" },
  "tag-yarn-tag": {
    text: "毛糸に札を下げられる",
    body: "札はタップで開閉。毛糸自体をタップすると矢印を変えたり、札を編集したり、解説を後から付けたりできる。",
  },
};

export function createJapaneseExampleBox(boxId: string): Box {
  const box = createExampleBox(boxId);
  const ja = (id: string) => `ja-${id}`;
  box.name = "見本：唐、660年ごろ";
  for (const n of box.notes) {
    n.text = JA_NOTE_TEXT[n.id] ?? n.text;
    n.id = ja(n.id);
  }
  for (const w of box.walls) {
    w.id = ja(w.id);
    for (const p of w.placements) {
      p.id = ja(p.id);
      p.noteId = ja(p.noteId);
    }
    for (const p of w.pins) p.id = ja(p.id);
    for (const y of w.yarns) {
      y.id = ja(y.id);
      y.from.id = ja(y.from.id);
      y.to.id = ja(y.to.id);
      for (const t of y.tags) {
        const tr = JA_TAG_TEXT[t.id];
        if (tr) { t.text = tr.text; t.body = tr.body; }
        // Japanese folded tags hang vertical; the English board's are
        // horizontal because rotated Latin phrases read poorly.
        t.orientation = t.body ? "vertical" : "horizontal";
        t.id = ja(t.id);
      }
    }
    for (const e of w.enclosures) e.id = ja(e.id);
    for (const bd of w.backdrops) bd.id = ja(bd.id);
  }
  const [mapWall, practiceWall] = box.walls;
  if (mapWall) {
    mapWall.name = "唐の地図 — まずはここ";
    mapWall.memo =
      "見本ボード：660年ごろの唐。薄い色の西方の都護府には、短期間・名目だけの宗主権も含まれる。" +
      "地図：「Map of the Tang Empire and its Protectorates circa 660 CE」Wikimedia Commons、" +
      "基図クレジットは naturalearthdata.com、CC0 1.0。";
    const enc = mapWall.enclosures[0];
    if (enc) enc.label = "解説 — ドラッグして";
    // Japanese text runs shorter than the English, so the explanation
    // column is tightened up instead of leaving English-sized gaps.
    const columnY: Record<string, number> = {
      "ja-p-start": 0, "ja-p-minute": 258, "ja-p-read-map": 496, "ja-p-credit": 814,
    };
    for (const p of mapWall.placements) {
      const y = columnY[p.id];
      if (y !== undefined) p.y = y;
    }
    if (enc) enc.h = 1146;
  }
  if (practiceWall) {
    practiceWall.name = "触って試す";
    practiceWall.memo = "練習用の壁：囲みをドラッグ、ピンから毛糸を引っ張る、バンクの付箋を貼る。";
    const enc = practiceWall.enclosures[0];
    if (enc) enc.label = "このラベルをドラッグ";
  }
  return box;
}
