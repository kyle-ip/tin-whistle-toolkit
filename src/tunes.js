/* Beginner settings of public-domain melodies, plus sixteen simplified study
   arrangements of copyrighted songs (marked publicDomain: false).
   Ornament dialect, using only symbols abcjs keeps:
   ~ long roll, !roll! short roll, !slide! slide, {/note} upper cut.
   A grace from below with no "^@s" is a slide.
   "^@t" tongue, "^@l" lower cut, "^@s" tap, "^@f" fall, "^@c" crann, "^@b" breath.
   These are not copies of a particular modern edition. */
export const WHISTLE_TUNES = [
  // {
  //   id: "si-bheag",
  //   title: "Sí Bheag, Sí Mhór",
  //   titleZh: "小山丘与大山丘",
  //   meter: "3/4",
  //   unit: "1/8",
  //   key: "D",
  //   tempoQ: "1/4=76",
  //   meterLabel: "3/4",
  //   quarterBpm: 76,
  //   beatFactor: 1,
  //   zh: {
  //     credit: "Turlough O'Carolan，约 1691 年。",
  //     keyLabel: "D 大调",
  //     level: "入门",
  //     why: "很慢的三拍子，D 调哨笛上没有变化音。长音上有滚音，用来认识高音区、增时线和装饰音。",
  //     tip: "谱子开头就在高音区，指法谱里管子下面有 +。孔位和低八度一样，气要收细、送得更快。~ 是滚音，数字前面的小字是切音。换气跟着乐句走。"
  //   },
  //   en: {
  //     credit: "Turlough O'Carolan, about 1691. The tune is in the public domain.",
  //     keyLabel: "D major",
  //     level: "Beginner",
  //     why: "A slow waltz on the D whistle's natural scale. Long notes carry rolls, so it is a place to learn the upper octave, hold-dashes, and ornaments.",
  //     tip: "The tune opens in the upper octave: a + under the tube. The holes match the lower octave, so use a thinner, faster airstream. A ~ is a roll, and a small number in front is a cut. Breathe with the phrases."
  //   },
  //   lines: [
  //     { label: "A", abc: "{e}de |: {g}f3 e d2 | d2 de d2 | ~B4 A2 | {G}F4 A2 |" },
  //     { label: "", abc: "BA Bc d2 | ~e4 de | f2 f2 e2 | d4 f2 |" },
  //     { label: "", abc: "~B4 e2 | ~A4 d2 | {G}F4 E2 | D4 f2 |" },
  //     { label: "", abc: "~B4 e2 | A4 dc | d6 | d4 de :|" },
  //     { label: "B", abc: "{g}f3 e d2 | ed ef a2 | ~b4 a2 | f4 ed |" },
  //     { label: "", abc: "~e4 a2 | ~f4 e2 | d4 B2 | B4 BA |" },
  //     { label: "", abc: "{G}F4 E2 | D4 f2 | ~B4 e2 | A4 a2 |" },
  //     { label: "", abc: "ba gf ed | ~e4 dc | d6 | d6 |]" }
  //   ]
  // },
  // {
  //   id: "kesh",
  //   title: "The Kesh Jig",
  //   titleZh: "凯什吉格",
  //   meter: "6/8",
  //   unit: "1/8",
  //   key: "G",
  //   tempoQ: "3/8=92",
  //   meterLabel: "6/8",
  //   quarterBpm: 138,
  //   beatFactor: 1.5,
  //   zh: {
  //     credit: "爱尔兰传统吉格。",
  //     keyLabel: "G 大调",
  //     level: "入门",
  //     why: "D 调哨笛上最常吹的调之一。六个音一组，附点四分上有滚音。没有半孔。",
  //     tip: "一拍里有三个音。标着 1. 的是第一次的结尾，反复后走 2.。~ 是滚音，孔位仍是这个音。高音孔位不变，管子下面有 +。"
  //   },
  //   en: {
  //     credit: "Irish traditional jig. The tune is in the public domain.",
  //     keyLabel: "G major",
  //     level: "Beginner",
  //     why: "One of the home keys of a D whistle. Six notes to the bar, with a roll on each dotted quarter. No half-holes.",
  //     tip: "Three notes sit in each beat. Play the ending marked 1. the first time; after the repeat, take 2. A ~ is a roll on that same fingering. Upper-octave notes keep the same holes and add a +."
  //   },
  //   lines: [
  //     { label: "A", abc: "|: ~G3 GAB | ~A3 ABd |" },
  //     { label: "", abc: "e{e}dd g{e}dd | edB dBA |" },
  //     { label: "", abc: "~G3 GAB | ~A3 ABd |" },
  //     { label: "", abc: "edd gdB |1 AGF G2 D :|2 AGF G3 ||" },
  //     { label: "B", abc: "|: ~B3 dBd | ege dBA |" },
  //     { label: "", abc: "~B3 BAG | A3 AGA |" },
  //     { label: "", abc: "~B3 dBd | ege dBd |" },
  //     { label: "", abc: "~g3 aga |1 bgf g2 d :|2 bgf g3 |]" }
  //   ]
  // },
  {
    id: "practice-one",
    title: "Practice One",
    titleZh: "练习曲一",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=76",
    meterLabel: "4/4",
    quarterBpm: 76,
    beatFactor: 1,
    publicDomain: true,
    degreeMode: 1,
    zh: {
      credit: "原创练习曲，为哨笛的筒音作一（全按作 1）编写。",
      keyLabel: "筒音作 1（随哨笛移调）",
      level: "入门",
      why: "筒音作一的音阶练习。全曲 32 小节，覆盖调内全部音级、三度与五度跳进、分解和弦、高低音的来回切换，以及高音区的长音；换哨时谱面会自动移调，指法关系保持不变。",
      tip: "先慢速把每个音吹准，再用节拍器逐渐加速。第 3–8 小节是分解和弦，注意手指起落要同步；第 17–24 小节是高低音切换，低音到高音时气息立刻加快，高音回低音时不要停气；第 25–30 小节是长音，用腹部支撑气息，句尾不要掉音。结尾几处长音标了吐音 T、上切、短滚、滑音、下落，低音 D 上的 cr 是克兰。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Original practice tune for the whistle's all-closed-is-1 system.",
      keyLabel: "All closed = 1 (transposes with the whistle)",
      level: "Beginner",
      why: "A scale study for the all-closed-is-1 system. The 32 bars cover every degree, third and fifth leaps, arpeggios, octave switching between the low and high registers, and long notes in the upper register; the score transposes with the whistle so the finger patterns stay the same.",
      tip: "Start slowly and tune every note, then raise the metronome. Bars 3–8 are arpeggios: move the fingers together; bars 17–24 switch between low and high registers, so speed up the air on the way up and keep it moving on the way down; bars 25–30 are long tones, so support the air from the diaphragm and keep the pitch steady at phrase ends. A few of those long notes are marked: T for a tongue, an upper cut, a short roll, a slide, a fall, and cr for a crann on low D. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "D E F G A B c d | d c B A G F E \"^@b\"D |" },
      { label: "", abc: "D2 F2 A2 d2 | d2 A2 F2 \"^@b\"D2 |" },
      { label: "", abc: "D G B d B G D2 | d B G D G B \"^@b\"d2 |" },
      { label: "", abc: "D A d A D A d A | A2 d2 A2 \"^@b\"D2 |" },
      { label: "B", abc: "E F G A G F E D | F G A B A G F \"^@b\"E |" },
      { label: "", abc: "G A B c B A G F | A B c d c B A \"^@b\"G |" },
      { label: "", abc: "D F E G F A G B | A c B d c A B \"^@b\"G |" },
      { label: "", abc: "F A G B A c B d | d2 c2 B2 \"^@b\"A2 |" },
      { label: "C", abc: "D d D d D d D d | E e E e E e E \"^@b\"e |" },
      { label: "", abc: "F f F f F f F f | G g G g G g G \"^@b\"g |" },
      { label: "", abc: "D E F G d e f g | g f e d G F E \"^@b\"D |" },
      { label: "", abc: "\"^@t\"{/E}D4 !roll!d4 | \"^@f\"G4 \"^@b\"!slide!{f}g4 |" },
      { label: "D", abc: "G4 A4 | B4 \"^@b\"c4 |" },
      { label: "", abc: "d6 D2 | A4 \"^@b\"G4 |" },
      { label: "", abc: "F4 E4 | \"^@c\"D4 z4 |" },
      { label: "", abc: "D E F G A B c d | d8 |]" }
    ]
  },
  {
    id: "practice-two",
    title: "Practice Two",
    titleZh: "练习曲二",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=72",
    meterLabel: "4/4",
    quarterBpm: 72,
    beatFactor: 1,
    publicDomain: true,
    degreeMode: 5,
    zh: {
      credit: "原创练习曲，为哨笛的筒音作五（全按作 5）编写。",
      keyLabel: "筒音作 5（随哨笛移调）",
      level: "进阶",
      why: "筒音作五的练习。全曲 32 小节，从低音 5（全按）开始，经过 1、3、5 的分解和弦，再加入低音 5 与高音 5、低音 1 与高音 1 的八度切换，最后走到高音长音；换哨时整份谱自动移调，全按仍作 5。",
      tip: "低音 5 就是全按，起音时气要轻；第 13–20 小节是高低音切换，低音 5 到高音 5 的八度跳进要提前加速气流；第 21–24 小节的长音在高音区，气息要收细、送快。换哨后不用改指法，谱面会跟着移调。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Original practice tune for the whistle's all-closed-is-5 system.",
      keyLabel: "All closed = 5 (transposes with the whistle)",
      level: "Intermediate",
      why: "A study for the all-closed-is-5 system. The 32 bars start on the low 5 (all holes closed), move through 1–3–5 arpeggios, add octave switches between the low and high 5 and between the low and high 1, and finish with long notes in the upper register; the whole score transposes with the whistle while the bell stays on 5.",
      tip: "The low 5 is all holes closed: start it gently. Bars 13–20 switch between low and high registers, so speed up the air for the octave leap from low 5 to high 5; the long notes in bars 21–24 sit high, so use a thinner, faster airstream. When you change whistles the fingering stays the same and the score moves with it. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "A,2 D2 F2 A2 | A2 F2 D2 \"^@b\"A,2 |" },
      { label: "", abc: "D4 E4 | F4 \"^@b\"G4 |" },
      { label: "", abc: "A4 B4 | c4 \"^@b\"d4 |" },
      { label: "", abc: "D E F G A B c d | d c B A G F E \"^@b\"D |" },
      { label: "B", abc: "D F A d A F D2 | A, D F A F D \"^@b\"A,2 |" },
      { label: "", abc: "D G B d B G D2 | A, D G B G D \"^@b\"A,2 |" },
      { label: "C", abc: "A, A A, A A, A A, A | D d D d D d D \"^@b\"d |" },
      { label: "", abc: "E e E e E e E e | F f F f F f F \"^@b\"f |" },
      { label: "", abc: "A, D E F G A B c | d c B A G F E \"^@b\"D |" },
      { label: "", abc: "A,4 A4 | D4 \"^@b\"d4 |" },
      { label: "D", abc: "G4 A4 | B4 \"^@b\"c4 |" },
      { label: "", abc: "d6 D2 | A,4 z4 |" },
      { label: "E", abc: "D E F G A B c d | d c B A G F E \"^@b\"D |" },
      { label: "", abc: "A,2 D2 G2 B2 | d2 B2 G2 \"^@b\"A,2 |" },
      { label: "", abc: "D G B d B G D2 | d6 \"^@b\"A,2 |" },
      { label: "", abc: "D E F G A B c d | d8 |]" }
    ]
  },
  {
    id: "practice-three",
    title: "Practice Three",
    titleZh: "练习曲三",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=66",
    meterLabel: "4/4",
    quarterBpm: 66,
    beatFactor: 1,
    publicDomain: true,
    degreeMode: 2,
    zh: {
      credit: "原创练习曲，为哨笛的筒音作二（全按作 2）编写。",
      keyLabel: "筒音作 2（随哨笛移调）",
      level: "进阶",
      why: "筒音作二的练习。全按的音是 2，主音 1 在它上方，所以主旋律在高音区；32 小节覆盖重复音、级进、三度跳进，并用低音区（2–7）与高音区（1–2）的来回切换来练气息，换哨时谱面自动移调。",
      tip: "本练习使用高八度的 2（全按的指法加上超吹）。开头两小节每个双音的后一个：上行时用打音，最后一对 d 用上切。第 9–16 小节是邻音与分解和弦，手指提前准备；第 17–24 小节在低音区与高音区之间来回切换，低音 2 就是全按，高音 2 是全按超吹，切换时气流要立刻调整；第 25–32 小节的长音是气息重点。其余重复音用舌尖轻点，不要靠停气断开。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Original practice tune for the whistle's all-closed-is-2 system.",
      keyLabel: "All closed = 2 (transposes with the whistle)",
      level: "Intermediate",
      why: "A study for the all-closed-is-2 system. All holes closed give 2, and the tonic 1 sits above it, so the main melody lives in the upper register; the 32 bars cover repeated notes, steps, third leaps, and octave switching between the low register (2–7) and the high register (1–2), and the score transposes with the whistle.",
      tip: "This study uses the upper 2 (the all-closed fingering with overblow). In the first two bars, the second of each pair is a tap where the line ascends, and the last pair of ds takes an upper cut. Bars 9–16 are neighbour-note and arpeggio figures, so prepare the fingers early; bars 17–24 switch between the low and high registers, where the low 2 is all holes closed and the high 2 is the same fingering overblown, so adjust the air immediately; bars 25–32 are the breath-control focus. Tongue the other repeated notes, rather than stopping the air. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "D \"^@s\"{C}D E \"^@s\"{D}E F \"^@s\"{E}F G \"^@s\"{F}G | A \"^@s\"{G}A B \"^@s\"{A}B c \"^@s\"{B}c d \"^@b\"{/e}d |" },
      { label: "", abc: "d d c c B B A A | G G F F E E \"^@b\"D2 |" },
      { label: "", abc: "D2 E2 F2 G2 | A2 B2 c2 \"^@b\"d2 |" },
      { label: "", abc: "d2 c2 B2 A2 | G2 F2 E2 \"^@b\"D2 |" },
      { label: "B", abc: "E F E F G A G A | B c B c d c B \"^@b\"A |" },
      { label: "", abc: "G A G A B c B c | d c B A G F E \"^@b\"D |" },
      { label: "", abc: "D F E G F A G B | A c B d c A B \"^@b\"G |" },
      { label: "", abc: "F A G B A c B d | d2 c2 B2 \"^@b\"A2 |" },
      { label: "C", abc: "E, E E, E E, E E, E | F, F F, F F, F F, \"^@b\"F |" },
      { label: "", abc: "A, A A, A A, A A, A | B, B B, B B, B B, \"^@b\"B |" },
      { label: "", abc: "E, F, G, A, B, C D E | E D C B, A, G, F, \"^@b\"E, |" },
      { label: "", abc: "E,4 E4 | D4 \"^@b\"d4 |" },
      { label: "D", abc: "G4 A4 | B4 \"^@b\"c4 |" },
      { label: "", abc: "d6 E2 | G4 \"^@b\"F4 |" },
      { label: "", abc: "E4 D4 | E4 z4 |" },
      { label: "", abc: "D E F G A B c d | d8 |]" }
    ]
  },
  {
    id: "always-with-me",
    title: "Always with Me",
    titleZh: "永远同在",
    meter: "6/8",
    unit: "1/8",
    key: "G",
    tempoQ: "3/8=76",
    meterLabel: "6/8",
    quarterBpm: 114,
    beatFactor: 1.5,
    publicDomain: false,
    zh: {
      credit: "木村弓 作曲，觉和歌子 作词，出自《千与千寻》（2001）。",
      keyLabel: "G 大调",
      level: "进阶",
      why: "6/8 拍的慢歌。改写成 G 大调后落在 D 调哨笛最舒服的一段，只有 C 还原音要用交叉指法。",
      tip: "按 6/8 的“一二三、二二三”数拍，每小节两组三个八分音符。C 还原音用交叉指法：最上面第一孔打开，第二、三孔按住。长音处换气，别把乐句吹断。休止后的起音用吐音。同音连打只加在最后一遍：第二个上切、第三个打音，紧挨上方音时用打音。G3 和 G6 保持平直，全曲最后的 G6 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Music by Youmi Kimura, lyrics by Wakako Kaku, from Spirited Away (2001). Copyrighted; this is a simplified arrangement for personal study.",
      keyLabel: "G major",
      level: "Intermediate",
      why: "A slow 6/8 song. In G major it sits in the most comfortable part of a D whistle; only the C natural needs a cross-fingering.",
      tip: "Count 6/8 as two groups of three eighths. For C natural, open the top hole and keep the next two closed. Breathe on the long notes and keep each phrase connected. Tongue the note that enters after a rest. Repeated notes are separated only on the last time through: cut the second, tap the third, and tap when the next note is the one just above. The G3 and G6 stay plain, and the final G6 is a fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z5 \"^@t\"G/2 A/2 | B/2 G/2 d3/2 B/2 A d A |" },
      { label: "", abc: "G/2 E/2 B3/2 G/2 F2 G/2 F/2 | E F G/2 A/2 D G A/2 \"^@b\"B/2 |" },
      { label: "", abc: "c c/2 B/2 A/2 G/2 A2 G/2 A/2 | B/2 G/2 d3/2 B/2 A d A |" },
      { label: "", abc: "G/2 E/2 E F/2 G/2 D3 | E F G/2 A/2 D G A/2 B/2 |" },
      { label: "", abc: "c c/2 B/2 A/2 G/2 G3 |" },
      { label: "B", abc: "z2 \"^@t\"B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B B/2 c/2 B/2 A/2 G G G/2 F/2 | E F F/2 G/2 A A/2 B/2 A/2 \"^@b\"B/2 |" },
      { label: "", abc: "A2 B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B/2 c/2 B/2 A/2 G/2 F/2 z/2 \"^@t\"E/2 E/2 F/2 G/2 A/2 | D G A/2 B/2 A3/2 A/2 A/2 G/2 |" },
      { label: "", abc: "G3 z3 |" },
      { label: "A2", abc: "z2 \"^@t\"G/2 A/2 B/2 G/2 d3/2 B/2 | A d A G/2 E/2 B3/2 G/2 |" },
      { label: "", abc: "F2 G/2 F/2 E F G/2 A/2 | D G A/2 B/2 c c/2 B/2 A/2 \"^@b\"G/2 |" },
      { label: "", abc: "A2 G/2 A/2 B/2 G/2 d3/2 B/2 | A d A G/2 E/2 E F/2 G/2 |" },
      { label: "", abc: "D2 D E F G/2 A/2 | D G A/2 B/2 c c/2 B/2 A/2 G/2 |" },
      { label: "", abc: "G3 z3 |" },
      { label: "B2", abc: "z2 \"^@t\"B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B B/2 c/2 B/2 A/2 G G G/2 F/2 | E F F/2 G/2 A A/2 B/2 A/2 \"^@b\"B/2 |" },
      { label: "", abc: "A2 B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B/2 c/2 B/2 A/2 G/2 F/2 z \"^@t\"E/2 F/2 G/2 A/2 | D G A/2 B/2 A3/2 A/2 A/2 G/2 |" },
      { label: "", abc: "\"^@b\"G6 |" },
      { label: "A3", abc: "G3 z2 \"^@t\"G/2 A/2 | B/2 G/2 d3/2 B/2 A d A |" },
      { label: "", abc: "G/2 E/2 B3/2 G/2 F2 G/2 F/2 | E F G/2 A/2 D G A/2 \"^@b\"B/2 |" },
      { label: "", abc: "c c/2 B/2 A/2 G/2 A2 G/2 A/2 | B/2 G/2 d3/2 B/2 A d A |" },
      { label: "", abc: "G/2 E/2 E F/2 G/2 D2 D | E F G/2 A/2 D G A/2 B/2 |" },
      { label: "", abc: "c c/2 B/2 A/2 G/2 G3 |" },
      { label: "B3", abc: "z2 \"^@t\"B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B B/2 c/2 B/2 A/2 G G G/2 F/2 | E F F/2 G/2 A A/2 B/2 A/2 \"^@b\"B/2 |" },
      { label: "", abc: "A2 B/2 c/2 d d d | d d/2 e/2 d/2 c/2 B B B |" },
      { label: "", abc: "B/2 c/2 B/2 A/2 G/2 F/2 E E/2 F/2 G/2 A/2 | D G A/2 B/2 A3/2 A/2 A/2 G/2 |" },
      { label: "", abc: "G3 z3 |" },
      { label: "A4", abc: "z2 \"^@t\"G/2 A/2 B/2 G/2 d3/2 B/2 | A d A G/2 E/2 B3/2 G/2 |" },
      { label: "", abc: "F2 G/2 F/2 E F G/2 A/2 | D G A/2 B/2 c {/d}c/2 B/2 A/2 \"^@b\"G/2 |" },
      { label: "", abc: "A2 G/2 A/2 B/2 G/2 d3/2 B/2 | A d A G/2 E/2 E F/2 G/2 |" },
      { label: "", abc: "D2 \"^@s\"{C}D E F G/2 A/2 | D G3/2 F/2 E F G/2 A/2 |" },
      { label: "", abc: "D2 G/2 F/2 E F G/2 A/2 | D G A/2 B/2 c {/d}c/2 B/2 A/2 G/2 |" },
      { label: "", abc: "G6 |" },
      { label: "B4", abc: "z5 \"^@t\"B/2 c/2 | d {/e}d \"^@s\"{c}d {/e}d \"^@s\"{c}d/2 e/2 d/2 c/2 |" },
      { label: "", abc: "B {/c}B \"^@s\"{A}B {/c}B \"^@s\"{A}B/2 c/2 B/2 A/2 | G {/A}G {/A}G/2 F/2 E F G/2 A/2 |" },
      { label: "", abc: "A \"^@s\"{G}A/2 B/2 A/2 \"^@b\"B/2 A2 B/2 c/2 | d {/e}d \"^@s\"{c}d {/e}d \"^@s\"{c}d/2 e/2 d/2 c/2 |" },
      { label: "", abc: "B {/c}B \"^@s\"{A}B \"^@s\"{A}B/2 c/2 B/2 A/2 G/2 F/2 | z \"^@t\"E/2 F/2 G/2 A/2 D G A/2 B/2 |" },
      { label: "", abc: "A3/2 {/B}A/2 {/B}A/2 G/2 G3 | \"^@f\"G6 |" },
    ]
  },
  {
    id: "concerning-hobbits",
    title: "Concerning Hobbits",
    titleZh: "关于霍比特人",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=108",
    meterLabel: "4/4",
    quarterBpm: 108,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "Howard Shore 作曲，出自《指环王：护戒使者》（2001）。本页为哨笛改编，供个人学习。",
      keyLabel: "D 大调",
      level: "进阶",
      why: "《指环王》里的夏尔主题。已按所给指法谱核对为 A–B–C 三段，音域 D4–A5，全程没有变化音。原图没有节奏标记，本站保留 4/4 简化记谱与少量滚音。",
      tip: "4/4 拍，每小节四拍。低音区的句子要收细气息；B 段最高到 A5，高音区气要送得更快、更稳。长音上的 ~ 是滚音，第一句的 F3 保持单音。B 段成对的四分音符后一个上切；c 后面紧挨 d 时改成打音。结尾的低音 D 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Music by Howard Shore, from The Lord of the Rings: The Fellowship of the Ring (2001). This is a whistle arrangement for personal study. Copyrighted; this is a simplified arrangement.",
      keyLabel: "D major",
      level: "Intermediate",
      why: "The Shire theme from The Lord of the Rings, checked against the supplied fingering chart and arranged in three sections, A–B–C. It spans D4–A5 with no accidentals. The chart gives no rhythm, so this page keeps a simplified 4/4 setting with a few rolls.",
      tip: "Count 4/4 as four beats per bar. Use a thin airstream in the low register and faster, steady air up to A5 in the B section. A ~ marks a roll on a long note, and the opening F3 stays plain. In B, the second of a repeated quarter takes an upper cut, or a tap when c is followed by d. The closing low D is a fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z6 D E | F3 A F3 E |" },
      { label: "", abc: "D6 F A | ~B3 d c3 A |" },
      { label: "", abc: "F4 E2 D E | ~F3 A F3 E |" },
      { label: "", abc: "D6 F A | B4 A2 F2 |" },
      { label: "", abc: "E8 | \"^@b\"D8 |" },
      { label: "B", abc: "d2 e2 f2 {/g}f2 | {/g}f2 a2 e2 d2 | \"^@b\"e8 |" },
      { label: "", abc: "A2 B2 c2 \"^@s\"{B}c2 | d2 A2 F2 A2 | \"^@b\"E8 |" },
      { label: "", abc: "d2 e2 f4 | f2 a2 f2 e2 |" },
      { label: "", abc: "e2 f2 e2 d2 | {/e}d2 {/e}d2 f2 d2 |" },
      { label: "", abc: "e2 f2 e2 d2 | e8 |" },
      { label: "C", abc: "z6 D E | F3 F B3 c |" },
      { label: "", abc: "d6 c A | F4 E2 D E |" },
      { label: "", abc: "F3 F B3 c | d6 c B |" },
      { label: "", abc: "A4 E4 | \"^@f\"D8 |" }
    ]
  },
  {
    id: "slopes-of-the-blessure",
    title: "The Slopes of the Blessure",
    titleZh: "鲍克兰的缓坡",
    meter: "2/4",
    unit: "1/8",
    key: "Em",
    tempoQ: "1/4=70",
    meterLabel: "2/4",
    quarterBpm: 70,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "Piotr Musiał 作曲，出自《巫师3：狂猎——血与酒》（2016）。本页依据一份 1=F、2/4 的简谱整理，为适合 D 调哨笛整体上移一个大二度到 E 小调，供个人学习。",
      keyLabel: "E 小调",
      level: "进阶",
      why: "《血与酒》陶森特主城的抒情主题。2/4 慢速，全曲 32 小节，分前后两段、各 16 小节。原谱记作 1=F，为落在 D 调哨笛最自然的位置上移一个大二度变成 E 小调，音域 D4–G5，全部是本调音阶音，不需要变化音。原谱里几处下探的走句，最低音低于哨笛的 D4，已就近提高八度记写。",
      tip: "2/4 拍，慢速，每小节两拍，按八分音符数。第一段从 B–E 起句，在 E 附近回转，句尾停在长音 B；两个长音 B 里，第二个是长滚，第一个保持单音。句峰的 g3 是长滚，最后的 e4 是下落。第二段从高音 G 起句，是全曲的高点，句尾回落到 E。长音处换气，乐句要连起来。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。低音走句 E–F#–G–B、D–E–F# 贴着低音区吹，气息放松；其中最低一个音已上提八度以免超出哨笛音域。"
    },
    en: {
      credit: "Music by Piotr Musiał, from The Witcher 3: Wild Hunt - Blood and Wine (2016). This page follows a 1=F, 2/4 numbered transcription and moves it up a whole step to E minor for the D whistle. For personal study.",
      keyLabel: "E minor",
      level: "Intermediate",
      why: "The lyrical Toussaint theme from Blood and Wine: a slow 2/4 air of 32 bars in two 16-bar halves. The source is written in 1=F; it is moved up a whole step to E minor so it sits in the most natural part of the D whistle, spanning D4-G5 with no accidentals. A couple of dips in the source go below the whistle's D4, so the lowest note is written an octave higher.",
      tip: "Slow 2/4, two beats per bar, count in eighths. The first half opens B-E and turns around E, each phrase resting on a long B; of the two long Bs, the second is a long roll and the first stays plain. The peak g3 is a long roll, and the final e4 is a fall. The second half starts high on G, the peak of the tune, and settles back to E. Breathe on the long notes and keep the phrases connected. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again. The low runs (E-F#-G-B, D-E-F#) sit in the bottom register, so relax the air; the single lowest note is lifted an octave to stay within the whistle's range."
    },
    lines: [
      { label: "A", abc: "B2 e2 | d e f d | B4 | \"^@b\"~B4 |" },
      { label: "", abc: "E F G B | A2 d A | B4 | \"^@b\"~B4 |" },
      { label: "", abc: "B2 e2 | d e f d | ~g3 f | \"^@b\"e4 |" },
      { label: "", abc: "E F G B | A2 G F | \"^@b\"E4 | E2 e f |" },
      { label: "B", abc: "g2 B A | B2 e2 | G F E B | D2 E F |" },
      { label: "", abc: "g2 B A | B2 e2 | \"^@b\"e4 | e2 e f |" },
      { label: "", abc: "g2 B A | B2 e2 | G F E B | D2 E F |" },
      { label: "", abc: "g2 B A | B2 e2 | e4 | \"^@f\"e4 |" }
    ]
  },
  {
    id: "minuet-in-g",
    title: "Minuet in G",
    titleZh: "G 大调小步舞曲",
    meter: "3/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=120",
    meterLabel: "3/4",
    quarterBpm: 120,
    beatFactor: 1,
    zh: {
      credit: "Christian Petzold（旧题 J.S. Bach），约 1725 年，出自《安娜·玛格达莱娜的键盘小曲集》。公有领域。",
      keyLabel: "G 大调",
      level: "入门",
      why: "巴洛克小步舞曲最著名的主旋律，3/4 拍。音域 G4–G5，正好落在 D 调哨笛最舒服的一段，只有 C 自然音需要交叉指法。",
      tip: "小步舞曲是宫廷三拍子，按“强—弱—弱”的律动数拍，第一拍稍重，每小节第一拍用吐音。C 自然音（简谱的 4）用交叉指法：最上面第一孔打开，第二、三孔按住。成对的 G 后一个上切；终止前的 A 后面就是 B，所以用打音。最后的 G 保持单音。乐句在长音处换气，结尾回到主音 G。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Attributed to Christian Petzold (long credited to J. S. Bach), about 1725, from the Notebook for Anna Magdalena Bach. Public domain.",
      keyLabel: "G major",
      level: "Beginner",
      why: "The best-known tune of the Baroque minuet, in 3/4. Its range, G4 to G5, sits right in the comfortable part of a D whistle; only C natural needs a cross-fingering.",
      tip: "A courtly triple metre: count a strong-weak-weak pulse and lean slightly on beat one. Tongue the first beat of each bar. C natural (the 4 in movable do) uses a cross-fingering: open the top hole and keep the next two closed. The second of a pair of Gs takes an upper cut; the A before the final bar is a tap, because B follows it. The last G stays a plain note. Breathe at the long notes; the phrase settles on the tonic G. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: \"^@t\"d2 GABc | \"^@t\"d2 G2 {/A}G2 | \"^@t\"e2 cdef | \"^@t\"g2 G2 \"^@b\"{/A}G2 |" },
      { label: "", abc: "\"^@t\"c2 dcBA | \"^@t\"B2 cBAG | \"^@t\"F2 GABG | \"^@ts\"{G}A2 BAGF | \"^@b\"G6 :|" }
    ]
  },
  {
    id: "the-level-plain",
    title: "The Level Plain",
    titleZh: "辽阔的平原",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=64",
    meterLabel: "4/4",
    quarterBpm: 64,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "Gerard Fahy 作曲；Joanie Madden 在专辑《Song of the Irish Whistle》（1996）中的低音哨笛演奏是最广为人知的版本。本页依照该录音整理，供个人学习。",
      keyLabel: "G 大调",
      level: "进阶",
      why: "爱尔兰抒情慢曲（slow air），原名 Magh Sheola，意为“辽阔的平原”。原曲为 G 大调，正好落在 D 调哨笛最自然的音阶上，没有变化音，音域 G4–B5。保留了原录音里的级进旋律、句尾长音、附点节奏，以及切音、滚音等装饰；A 段反复时逐遍增加装饰，B 段有一句快速上行，再现句装饰最丰富。",
      tip: "4/4 拍，慢速，按八分音符数拍。这是一首慢曲，气息要稳，乐句吹连贯，长音处换气。~ 是滚音，标在长音上；主音前面花括号里的小字是切音（上方音快速带过）或滑音（下方音贴着主音滑上来），装饰音不占额外拍子。e3/2 d/2 是附点节奏，第一音稍长、第二音很短，吹出摇曳的感觉。最后一句的长音 G 带下落。B 段结尾的高音 B5 要把气送稳。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Composed by Gerard Fahy; the best-known version is Joanie Madden's low-whistle recording on the album Song of the Irish Whistle (1996). This page follows that recording, for personal study.",
      keyLabel: "G major",
      level: "Intermediate",
      why: "An Irish slow air, originally Magh Sheola — 'the level plain'. In G major it sits entirely in the D whistle's natural scale with no accidentals, spanning G4 to B5. The stepwise lines, long breathing notes, dotted rhythms and the cuts and rolls of the original are kept; the repeated A section gains more ornaments each pass, the B section has a quick ascending run, and the return is the most decorated.",
      tip: "Slow 4/4, count in eighths. This is an air, so keep the breath steady, the phrases connected, and breathe on the long notes. A ~ is a roll on a long note; small notes in braces in front of a note are cuts (a quick note from above) or slides (a note from below leading onto the main note) and take no extra beat. e3/2 d/2 is a dotted figure — long-short — for a lilting feel. Hold the high B5 at the end of the B section with steady air. The long G at the end of the last phrase takes a fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "B2 c d d2 B A | ~G3 G B c d \"^@b\"G |" },
      { label: "", abc: "e3 d c B A G | B3 c {B}A3 \"^@b\"e |" },
      { label: "A2", abc: "d2 B2 g2 f g | e3 d B2 A \"^@b\"B |" },
      { label: "", abc: "G2 B2 A3 G | G4- \"^@b\"G4 |" },
      { label: "A", abc: "B2 c d d2 B A | ~G3 G B c d \"^@b\"G |" },
      { label: "", abc: "~e3 d c B A G | B3 c {B}A3 \"^@b\"e |" },
      { label: "A2", abc: "d2 B2 ~g2 f g | ~e3 d B2 A \"^@b\"B |" },
      { label: "", abc: "G2 B2 ~A3 G | G4- \"^@b\"G4 |" },
      { label: "B", abc: "B c {B}A G d3 {f}g | e3/2 d/2 c d {e}d2 g \"^@b\"a |" },
      { label: "", abc: "b e g b a g f d | d c B c A2 \"^@b\"e2 |" },
      { label: "A2", abc: "{e}d2 B2 ~g2 {a}f g | ~e3 d B2 {c}A \"^@b\"B |" },
      { label: "", abc: "G2 B2 ~A3 {B}G | ~G4- \"^@f\"G4 |" }
    ]
  },  {
    id: "eyes-on-me",
    title: "Eyes on Me",
    titleZh: "凝视我",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=84",
    meterLabel: "4/4",
    quarterBpm: 84,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "植松伸夫 作曲，染谷和美 作词，王菲 演唱，出自《最终幻想 VIII》（1999）。",
      keyLabel: "G 大调",
      level: "进阶",
      why: "4/4 的抒情慢歌。改写成 G 大调后音域是 D4–G5，只有 C 还原音要用交叉指法；完整收录主歌、副歌与间奏，间奏按低八度记写并保留了原曲的快速装饰音。",
      tip: "先慢速把旋律唱顺再吹。C 还原音（简谱 4）用交叉指法：最上面第一孔打开，第二、三孔按住。花括号里的小音符是装饰音：贴着主音快速带过；从下方级进的小音符可以当成滑音来吹。各段结尾的长音 G 带下落。副歌里重复的句子旋律相同，第二遍可以吹得更连贯。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Music by Nobuo Uematsu, lyrics by Kako Someya, performed by Faye Wong, from Final Fantasy VIII (1999). Copyrighted; this is a simplified arrangement for personal study.",
      keyLabel: "G major",
      level: "Intermediate",
      why: "A slow 4/4 ballad. In G major it spans D4–G5, and only C natural needs a cross-fingering. The full song is included — verses, choruses and the interlude, with the interlude written an octave lower and its fast ornaments kept.",
      tip: "Sing the line slowly first, then play. For C natural (number 4), open the top hole and keep the next two closed. Small notes in braces are ornaments: flick through them quickly onto the main note; a stepwise grace from below can be played as a slide. The long G at the end of a section takes a fall. The repeated chorus phrases are the same, so let the second pass flow more. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "D G2 A2 B2 d | B8 |" },
      { label: "", abc: "z A B G4 E | G {G}\"^@b\"A7 |" },
      { label: "", abc: "D G2 z/2 A3/2 B2 d | {e}f8 |" },
      { label: "", abc: "z3/2 f/2 g e2 z d e | d8 |" },
      { label: "", abc: "z/2 d/2 g3 g g2 f | e2 d4 z B |" },
      { label: "", abc: "d e3 e3 d- | d c A B5 |" },
      { label: "", abc: "z/2 B5/2 A B c2 B | A2 G4 z E |" },
      { label: "", abc: "F G4 z A B | d2 \"^@b\"A6 |" },
      { label: "A2", abc: "D G2 A2 B2 d | B8 |" },
      { label: "", abc: "z A B G4 E | G {G}\"^@b\"A7 |" },
      { label: "", abc: "D G2 z/2 A3/2 B2 d | {e}f8 |" },
      { label: "", abc: "z f g e2 z d e | d7 z |" },
      { label: "", abc: "d g3 g g2 f | e2 d4 z B |" },
      { label: "", abc: "d e3 e e d G | B2 A6 |" },
      { label: "", abc: "z G2 A2 z B c | {^c}d6 d c |" },
      { label: "", abc: "G {A}B6 A- | A G7- |" },
      { label: "", abc: "\"^@f\"G3 z5 |" },
      { label: "B", abc: "G2 B d f3 e | {f}e7 e- |" },
      { label: "", abc: "e2 f g e3 d- | d8 |" },
      { label: "", abc: "z B c d d3 c | {^c}c7 c |" },
      { label: "", abc: "c3/2 d e3/2 e3 d | {e}d7 G- |" },
      { label: "", abc: "G z/2 B d3/2 f3 e | {f}e7 c |" },
      { label: "", abc: "e3/2 f g3/2 f2 d2 | B2 f e5- |" },
      { label: "", abc: "e3 d d c g c- | c2 z B5- |" },
      { label: "", abc: "B A2 G5- | \"^@fb\"G8 |" },
      { label: "Solo", abc: "B2 d2 e4- | e f2 {e}d2 B3- |" },
      { label: "", abc: "B2 {B}A/2 A/2 G E2 G B | A2 G A2 B3- |" },
      { label: "", abc: "B z B d e4- | e b2 {g}a/2 a3/2 d3- |" },
      { label: "", abc: "d2 c B d4- | d c B G2 {B}A/2 A5/2- |" },
      { label: "", abc: "A8- | A4 z4 |" },
      { label: "A3", abc: "G2 A2 B2 d B- | B7 z |" },
      { label: "", abc: "A B G3 z E G | {G}A7 D |" },
      { label: "", abc: "G2 A2 B2 d {e}f- | f7 f |" },
      { label: "", abc: "f g e3 d e d- | d7 d |" },
      { label: "", abc: "g3 g f2 e e- | e d5 {B}G {B}d |" },
      { label: "", abc: "e3 e e d G B- | B A6 z |" },
      { label: "", abc: "G2 A3 B c d- | d4 z d c G |" },
      { label: "", abc: "B5 z A2 | \"^@fb\"G8 |" },
      { label: "B2", abc: "G2 B d f3 e | {f}e7 e- |" },
      { label: "", abc: "e2 f g e3 d- | d8 |" },
      { label: "", abc: "z B c d d3 c | {^c}c7 c |" },
      { label: "", abc: "c3/2 d e3/2 e3 d | {e}d7 G- |" },
      { label: "", abc: "G z/2 B d3/2 f3 e | {f}e7 c |" },
      { label: "", abc: "e3/2 f g3/2 f2 d2 | B2 f e5- |" },
      { label: "", abc: "e3 d d c g c- | c2 z B5- |" },
      { label: "", abc: "B A2 G5- | \"^@fb\"G8 |" },
      { label: "B3", abc: "G2 B d f3 e | {f}e7 e- |" },
      { label: "", abc: "e2 f g e3 d- | d8 |" },
      { label: "", abc: "z B c d d3 c | {^c}c7 c |" },
      { label: "", abc: "c3/2 d e3/2 e3 d | {e}d7 G- |" },
      { label: "", abc: "G z/2 B d3/2 f3 e | {f}e7 c |" },
      { label: "", abc: "e3/2 f g3/2 f2 d2 | B2 f e5- |" },
      { label: "", abc: "e3 d d c g c- | c2 z B5- |" },
      { label: "", abc: "B2 z6 |" },
      { label: "Coda", abc: "A G F A5- | A3 G5- |" },
      { label: "", abc: "\"^@f\"G8 |" },
    ]
  },
  // {
  //   id: "rain-all-night",
  //   title: "Rain All Night",
  //   titleZh: "雨下一整晚",
  //   meter: "2/4",
  //   unit: "1/8",
  //   key: "G",
  //   tempoQ: "1/4=80",
  //   meterLabel: "2/4",
  //   quarterBpm: 80,
  //   beatFactor: 1,
  //   publicDomain: false,
  //   zh: {
  //     credit: "周杰伦 作曲，方文山 作词，钟兴民 编曲，出自《跨时代》（2010）。本页只收录间奏段，供个人学习。",
  //     keyLabel: "G 大调",
  //     level: "进阶",
  //     why: "《雨下一整晚》的间奏。2/4 拍的中国风五声音阶，改写到 G 大调后音域是 D4–B5，只有开头的 4（C 还原）用交叉指法。保留了原谱的起句、快速回转和句尾换气。",
  //     tip: "按 2/4 每小节两拍来数。开头的 4 是 C 还原音：最上面第一孔打开，第二、三孔按住。第 10 小节的快速音符是回转装饰，贴着主音快速带过；句尾的 0 是换气点。最后停在低音 D。"
  //   },
  //   en: {
  //     credit: "Music by Jay Chou, lyrics by Vincent Fang, arranged by Zhong Xingmin, from The Era (2010). This page contains the interlude only, for personal study. Copyrighted; this is a simplified arrangement.",
  //     keyLabel: "G major",
  //     level: "Intermediate",
  //     why: "The interlude of 'Rain All Night': a 2/4 Chinese-style pentatonic line. In G major it sits between D4 and B5 on a D whistle, and only the opening 4 (C natural) needs a cross-fingering. The lead-in, quick turn figures and breathing pauses of the original are kept.",
  //     tip: "Count 2/4 as two beats per bar. The opening 4 is C natural: open the top hole and keep the next two closed. The quick notes in bar 10 are a turn to flick through onto the main note; rests at phrase ends are places to breathe. The piece lands on low D."
  //   },
  //   lines: [
  //     { label: "", abc: "c2 B A | B4 | e2 d z/2 B/2 | A B d e |" },
  //     { label: "", abc: "b2 a e | d2 B A | B3 z/2 B/2 | A B d e |" },
  //     { label: "", abc: "b2 a e | d2 B/2 A/2 d/2 z/2 | B4 | A B d e |" },
  //     { label: "", abc: "G4 | A B d e | A4 | G A B d |" },
  //     { label: "", abc: "A G3 | G4 | G z D2 | D4 |" }
  //   ]
  // },
  // {
  //   id: "michishirube",
  //   title: "Michishirube",
  //   titleZh: "路标",
  //   meter: "4/4",
  //   unit: "1/8",
  //   key: "D",
  //   tempoQ: "1/4=76",
  //   meterLabel: "4/4",
  //   quarterBpm: 76,
  //   beatFactor: 1,
  //   publicDomain: false,
  //   zh: {
  //     credit: "茅原実里 作词并演唱，菊田大介（Elements Garden）作曲、编曲，电视动画《紫罗兰永恒花园》片尾曲（2018）。本页为 D 调哨笛简化改编，供个人学习。",
  //     keyLabel: "D 大调",
  //     level: "进阶",
  //     why: "《紫罗兰永恒花园》的片尾曲。原调为 A 大调，为适合 D 调哨笛下移纯五度到 D 大调，全曲落在哨笛的本调音阶上，没有变化音，音域 D4–A5。完整结构为前奏–主歌–预副歌–副歌–主歌二–预副歌二–副歌二–桥段–最终副歌，保留了主歌的级进主题、预副歌的逐句上行，以及副歌的起伏和句尾长音。",
  //     tip: "4/4 拍，按八分音符数拍。主歌在低音区，气息要收细；预副歌一句句往上走，副歌最高到 A5，气要送得更快、更稳。长音处换气，乐句要连起来。花括号里的小音符是切音，~ 是滚音。结尾回到低音 D。"
  //   },
  //   en: {
  //     credit: "Lyrics and vocals by Minori Chihara, music and arrangement by Daisuke Kikuta (Elements Garden), ending theme of the TV anime Violet Evergarden (2018). This is a simplified whistle arrangement for personal study; the song is copyrighted.",
  //     keyLabel: "D major",
  //     level: "Intermediate",
  //     why: "The ending theme of Violet Evergarden. Originally in A major, it is moved down a perfect fifth to D major for the D whistle, so the whole tune uses the whistle's natural scale with no accidentals, spanning D4–A5. The full form runs intro–verse–pre-chorus–chorus–verse 2–pre-chorus 2–chorus 2–bridge–final chorus, keeping the stepwise verse theme, the climbing pre-chorus, and the rise and long phrase-ends of the chorus.",
  //     tip: "Count 4/4 in eighths. The verse sits low, so use a thin airstream; the pre-chorus climbs phrase by phrase, and the chorus reaches A5, where the air should be faster and steady. Breathe on the long notes and keep the phrases connected. Small notes in braces are cuts, and ~ marks a roll. The piece ends on low D."
  //   },
  //   lines: [
  //     { label: "Intro", abc: "d2 d2 d2 e2 | d2 e2 ~f4 |" },
  //     { label: "", abc: "d2 d2 d2 e2 | d2 e2 d4 |" },
  //     { label: "A", abc: "D2 D2 D2 E2 | D2 E2 F4 |" },
  //     { label: "", abc: "A2 F2 ~E4 | ~D8 |" },
  //     { label: "", abc: "D2 D2 D2 E2 | D2 E2 F4 |" },
  //     { label: "", abc: "G2 F2 E2 D2 | D2 D2 E2 A2 |" },
  //     { label: "B", abc: "F2 E2 D4 | D2 D2 D2 E2 |" },
  //     { label: "", abc: "D2 E2 F4 | A2 F2 E2 D2 |" },
  //     { label: "", abc: "D2 D2 D2 E2 | D2 E2 D4 |" },
  //     { label: "", abc: "d2 c2 A2 F2 | E2 F2 E2 D2 |" },
  //     { label: "C", abc: "~F6 A2 | B2 A2 e2 d2 |" },
  //     { label: "", abc: "A2 e2 ~d4 | d2 e2 f4 |" },
  //     { label: "", abc: "~F6 A2 | B2 A2 e2 d2 |" },
  //     { label: "", abc: "A2 e2 ~d4 | d2 c2 A4 |" },
  //     { label: "A2", abc: "D2 D2 D2 E2 | D2 E2 F4 |" },
  //     { label: "", abc: "A2 F2 ~E4 | ~D8 |" },
  //     { label: "", abc: "D2 D2 D2 E2 | D2 E2 F4 |" },
  //     { label: "", abc: "G2 F2 E2 D2 | D2 D2 E2 A2 |" },
  //     { label: "B2", abc: "F2 E2 D4 | D2 D2 D2 E2 |" },
  //     { label: "", abc: "D2 E2 F4 | A2 F2 E2 D2 |" },
  //     { label: "", abc: "D2 D2 D2 E2 | D2 E2 D4 |" },
  //     { label: "", abc: "d2 c2 A2 F2 | E2 F2 E2 D2 |" },
  //     { label: "C2", abc: "~F6 A2 | B2 A2 e2 d2 |" },
  //     { label: "", abc: "A2 e2 ~d4 | d2 c2 A4 |" },
  //     { label: "", abc: "~F6 A2 | B2 A2 e2 d2 |" },
  //     { label: "", abc: "A2 e2 ~d4 | e2 e2 f4 |" },
  //     { label: "D", abc: "A2 A2 G2 G2 | F2 F2 E2 E2 |" },
  //     { label: "", abc: "d2 d2 d2 e2 | d2 e2 f4 |" },
  //     { label: "", abc: "A2 A2 G2 G2 | F2 F2 E2 E2 |" },
  //     { label: "", abc: "d2 d2 d2 e2 | e2 f2 e4 |" },
  //     { label: "C3", abc: "A2 a2 f2 e2 | d2 d2 d2 e2 |" },
  //     { label: "", abc: "d2 e2 d4 | a2 f2 e2 d2 |" },
  //     { label: "", abc: "f2 e2 d4 | F2 A2 {E}D4 |" }
  //   ]
  // },
  {
    id: "a-story-you-wont-believe",
    title: "A Story You Won't Believe",
    titleZh: "难以置信的故事",
    meter: "4/4",
    unit: "1/8",
    key: "C",
    tempoQ: "1/4=131",
    meterLabel: "4/4",
    quarterBpm: 131,
    beatFactor: 1,
    publicDomain: false,
    bell: 60,
    zh: {
      credit: "Marcin Przybyłowicz、Mikołaj Stroiński、Percival Schuttenbach 作曲，出自《巫师3：狂猎》原声带（2015，CD Projekt RED）。本页为 C 调哨笛简化改编，供个人学习。",
      keyLabel: "C 大调（C 调哨笛，全按作 1）",
      level: "进阶",
      why: "《巫师3：狂猎》酒馆场景里的鲁特琴小调。原曲是 C 大调，旋律几乎都落在 C4–A4 这段自然音里，正好用 C 调哨笛、全按作 1 来吹。这一版按原曲结构整理为前奏、A 段、B 段（含反复）、C 段固定音型、D 段和尾声，共 48 小节；前奏保留了原曲的低音 D 动机，尾声保留了断奏式的音型。",
      tip: "用 C 调哨笛：六个孔全部按住就是 1（do）。这支笛子的自然音阶正好覆盖全曲，不需要半孔，也没有变化音。4/4 拍按八分音符数拍，长音处换气；~ 是滚音。C 段是 D A F 的固定音型，保持单音，反复时气息要稳。前奏连着的 D、D 段成对的 F F 与 G G、以及尾声的断奏音都用吐音，更像原曲的鲁特琴。结尾停在 D（2）。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。",
      warn: "指法已按这支哨笛重算。这首曲子用 C 调哨笛、全按作 1 最顺手，换哨之后会出现半孔或超出音域。"
    },
    en: {
      credit: "Music by Marcin Przybyłowicz, Mikołaj Stroiński and Percival Schuttenbach, from the soundtrack of The Witcher 3: Wild Hunt (2015, CD Projekt RED). This is a simplified C-whistle arrangement for personal study; the music is copyrighted.",
      keyLabel: "C major (C whistle, all holes closed = 1)",
      level: "Intermediate",
      why: "A lute tune heard in the taverns of The Witcher 3: Wild Hunt. The original is in C major and the melody stays almost entirely on the naturals between C4 and A4, which fits a C whistle with all holes closed as 1. This 48-bar study version follows the original form: intro, A, B with its repeat, the C ostinato, D, and an outro. The intro keeps the low D pedal, and the outro keeps the staccato figures.",
      tip: "Use a C whistle: all six holes closed give 1 (do). Its natural scale covers the whole tune, so there are no half-holes or accidentals. Count 4/4 in eighths and breathe on the long notes; ~ is a roll. The C section is a D-A-F ostinato and stays plain, so keep the air steady. Tongue the repeated Ds in the intro, the paired Fs and Gs in D, and every detached note in the outro, like a lute. The piece ends on D (2). A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again.",
      warn: "Fingerings follow this whistle. The tune is written for a C whistle with all holes closed as 1; another whistle brings in half-holes or notes outside the range."
    },
    lines: [
      { label: "Intro", abc: "z4 \"^@t\"D2 \"^@t\"D2 | \"^@t\"D2 z6 |" },
      { label: "", abc: "z4 \"^@t\"D \"^@t\"D \"^@t\"D \"^@t\"D | \"^@t\"D2 z6 |" },
      { label: "A", abc: "D A F G F E C D | D A F G F E C z |" },
      { label: "", abc: "D A F G F E C D | D E F G F E \"^@b\"D z |" },
      { label: "", abc: "D A F G F E C D | D A F G F E C z |" },
      { label: "", abc: "D A F G F E C D | F E D C D2 \"^@b\"D z |" },
      { label: "B", abc: "~D8 | D4 D A F G |" },
      { label: "", abc: "\"^@b\"~D8 | A A F G F E C z |" },
      { label: "", abc: "D A F G F E C D | D E F G F E \"^@b\"D z |" },
      { label: "", abc: "D A F G F E C D | F G F E D C \"^@b\"D2 |" },
      { label: "B2", abc: "D A F G F E C D | D E F G F E \"^@b\"D z |" },
      { label: "", abc: "D A F G F E C D | F G F E D C \"^@b\"D2 |" },
      { label: "C", abc: "D A F2 D A F2 | D A F2 D A D2 |" },
      { label: "", abc: "D A F2 D A F2 | D A F2 D A G \"^@b\"D |" },
      { label: "", abc: "D A F2 D A F2 | D A F2 D A F2 |" },
      { label: "", abc: "D A F2 D A F2 | D4 D C \"^@b\"D2 |" },
      { label: "D", abc: "D A F G F E C D | F G F E D C D z |" },
      { label: "", abc: "D A F G F E C D | \"^@t\"F \"^@t\"F \"^@t\"G \"^@t\"G F E \"^@b\"D z |" },
      { label: "", abc: "\"^@t\"A \"^@t\"A \"^@t\"G \"^@t\"G \"^@t\"F \"^@t\"F E D | D C D E F G F E |" },
      { label: "", abc: "\"^@t\"A \"^@t\"A \"^@t\"G \"^@t\"G \"^@t\"F \"^@t\"F E D | D C D E F E \"^@b\"D2 |" },
      { label: "Outro", abc: "\"^@t\"D z \"^@t\"D z \"^@t\"E z \"^@t\"E z | \"^@t\"F z \"^@t\"F z \"^@t\"G z \"^@t\"G z |" },
      { label: "", abc: "A F G F E D C D | E F G F E C \"^@b\"D z |" },
      { label: "", abc: "\"^@t\"D z \"^@t\"D z \"^@t\"E z \"^@t\"E z | \"^@t\"F z \"^@t\"F z \"^@t\"G z \"^@t\"G z |" },
      { label: "", abc: "A F G F E C D E | F G F E D C D2 |]" }
    ]
  },
  {
    id: "my-heart-will-go-on",
    title: "My Heart Will Go On",
    titleZh: "我心永恒",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=76",
    meterLabel: "4/4",
    quarterBpm: 76,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "James Horner 作曲，Will Jennings 作词，Celine Dion 演唱，出自《泰坦尼克号》（1997）。本页为哨笛简化改编，供个人学习。",
      keyLabel: "G 大调",
      level: "进阶",
      why: "《泰坦尼克号》的主题曲，4/4 慢板。音域 D4–E5，正好落在 D 调哨笛最舒服的一段；除 G 大调音阶外，只有 C 自然音（简谱 4）要用交叉指法。全曲 42 小节，保留了原曲的弱起、句尾长音和段落之间的呼吸。",
      tip: "先慢速把旋律唱顺再吹。C 还原音（简谱 4）用交叉指法：最上面第一孔打开，第二、三孔按住。开头是三个空拍后的弱起，数满四拍再进；长音用腹部支撑气息，句尾不要掉音。连着的 G 里，第二个上切，第三个打音；最后一个 G 后面是 F，所以改回上切。高音 E 从前面的 D 滑入。最后的 G8 是下落。高音 E5（第 8、32 小节）气要收细、送快。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Music by James Horner, lyrics by Will Jennings, performed by Celine Dion, from Titanic (1997). Copyrighted; this is a simplified whistle arrangement for personal study.",
      keyLabel: "G major",
      level: "Intermediate",
      why: "The love theme from Titanic, a slow 4/4 ballad. Its range, D4 to E5, sits in the comfortable part of a D whistle; apart from the G-major scale only C natural needs a cross-fingering. The 42-bar setting keeps the pickup, the long phrase-end notes and the breaths between sections of the original.",
      tip: "Sing the line slowly first, then play. For C natural (number 4), open the top hole and keep the next two closed. The tune opens with three beats of rest and a two-note pickup, so count the full bar before entering. Support the long notes from the diaphragm and keep the pitch steady at phrase ends. In a run of Gs, cut the second and tap the third; the last G is a cut again because F follows it. The high E slides up from the D before it, and the final G8 is a fall. For the high E5 in bars 8 and 32 use a thin, fast airstream. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z6 G A | B6 A \"^@b\"G |" },
      { label: "", abc: "A d- d4 c B | G2 \"^@b\"E6 |" },
      { label: "A2", abc: "D6 G A | B6 A \"^@b\"G |" },
      { label: "", abc: "A d- d4 B d | !slide!{d}e4 \"^@b\"d4 |" },
      { label: "B", abc: "\"^@b\"A8 | G3 {/A}G \"^@s\"{F}G2 {/A}G2 |" },
      { label: "", abc: "F2 G4 G2 | F2 G4 z A |" },
      { label: "", abc: "B3 c/2 B/2 \"^@b\"A4 | G3 {/A}G \"^@s\"{F}G2 {/A}G2 |" },
      { label: "C", abc: "F2 G4 G2 | \"^@b\"D8 |" },
      { label: "", abc: "D6 z2 | G3 {/A}G \"^@s\"{F}G2 {/A}G2 |" },
      { label: "", abc: "F2 G4 z G | F2 G4 A B |" },
      { label: "", abc: "B3 c/2 B/2 \"^@b\"A4 | G3 {/A}G \"^@s\"{F}G2 {/A}G2 |" },
      { label: "D", abc: "F2 G4 z G | \"^@b\"D8 |" },
      { label: "", abc: "D8 | \"^@b\"G8 |" },
      { label: "E", abc: "A6 D2 | d4 c2 B \"^@b\"A |" },
      { label: "", abc: "A4 B3 c/2 B/2 | B4 A3 \"^@b\"G |" },
      { label: "", abc: "F2 G4 G F | E6 E F/2 \"^@b\"E/2 |" },
      { label: "F", abc: "D8 | \"^@b\"G8 |" },
      { label: "", abc: "A6 D2 | d4 c2 B \"^@b\"A |" },
      { label: "", abc: "A4 B2 c2 | B4 A2 \"^@b\"G2 |" },
      { label: "Coda", abc: "F2 G2- G3 F | F2 G4 \"^@b\"A2 |" },
      { label: "", abc: "B2 c B/2 A/2 A2 G2 | \"^@f\"G8 |]" }
    ]
  },
  {
    id: "blind-mary",
    title: "Blind Mary",
    titleZh: "盲玛丽",
    meter: "2/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=72",
    meterLabel: "2/4",
    quarterBpm: 72,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰作曲家 Turlough O'Carolan（1670–1738）所作。本页为 G 大调教学简化版，曲谱属公有领域。",
      keyLabel: "G 大调",
      level: "入门",
      why: "一首悠扬的爱尔兰抒情小曲（air），G 大调，2/4 拍。D 调哨笛上没有变化音，音域 G4–B5。A、B 两段都以弱起开头，附点八分（如 5.）和十六分音符（如 34）营造摇曳的律动感；B 段按 O'Carolan 的旋律写在哨笛能吹的音区里，最高到 B5，指法谱管子下方会出现 +。",
      tip: "按八分音符数拍。每段开头是弱起，先把前面的空拍数满再进。附点节奏 5. 6 要吹出前长后短；十六分 34 要快而清楚。g2 后面的 g、以及 B 后面的 B 带上切；两段结尾的 G3 是长滚，高音 B 保持单音。B 段碰到 B5 时气要收细、送快，高音要稳住不要掉。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "By Turlough O'Carolan (1670–1738). This simplified G-major setting is in the public domain.",
      keyLabel: "G major",
      level: "Beginner",
      why: "A lyrical Irish air in G major, 2/4. On a D whistle it uses no accidentals, with a range of G4 to B5. Both the A and B sections begin with a pickup; dotted eighths (e.g. 5.) and sixteenths (34) give a lilting lift. The B section follows O'Carolan's melody in the whistle's playable range and reaches B5, shown by a + under the tube.",
      tip: "Count in eighths. Each section opens with a pickup, so count the preceding rest fully before entering. Play dotted figures like 5. 6 long-short and keep the sixteenths 34 clean and even. The g after g2, and the B after B, take an upper cut; the G3 at the end of each section is a long roll, and the high B stays plain. When the B section reaches B5, use a thinner, faster airstream and keep that high note steady. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: d | g2 {/a}g3/2 f/2 | e2 d B/2 c/2 | d3/2 e d B/2 | A2 B \"^@b\"c | d B {/c}B3/2 A/2 | g e d G/2 A/2 | B3/2 c/2 A3/2 G/2 | \"^@b\"~G3 :|" },
      { label: "B", abc: "|: g/2 a/2 | b3/2 c/2 b e | a3/2 f/2 d e/2 f/2 | g3/2 G/2 G A/2 B/2 | A3 d/2 \"^@b\"c/2 | B3/2 c/2 d g | b3/2 a/2 g G/2 A/2 | B3/2 c/2 A3/2 G/2 | \"^@b\"~G3 :|" }
    ]
  },
  {
    id: "john-ryans-polka",
    title: "John Ryan's Polka",
    titleZh: "约翰·瑞安的波尔卡",
    meter: "2/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=116",
    meterLabel: "2/4",
    quarterBpm: 116,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统波尔卡舞曲，佚名。本页为 D 大调教学简化版，曲谱属公有领域。",
      keyLabel: "D 大调",
      level: "入门",
      why: "一首欢快的 2/4 波尔卡，D 大调，正好是 D 调哨笛最自然的调，没有变化音，音域 D4–A5。节奏型很典型：两个八分加四个十六分（i i 6716），以及三个八分加两个十六分（5 3 5 i 2），弹跳感强。",
      tip: "按八分音符数拍，每个四分音符数两拍。十六分音符要吹得快而匀，i i 6716 里 6716 四个音不能拖；句尾的 i i 是两个四分音符，要吹满。两个同音 d 的后一个带上切；后一个 d 紧挨着 e 时改成打音。A、B 段各自反复一遍，注意反复时从段首第一个音直接进。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish polka, anonymous. This simplified D-major setting is in the public domain.",
      keyLabel: "D major",
      level: "Beginner",
      why: "A lively 2/4 polka in D major — the D whistle's home key, with no accidentals and a range of D4 to A5. The rhythm is classic: two eighths plus four sixteenths (i i 6716), and three eighths plus two sixteenths (5 3 5 i 2), giving a bouncy lift.",
      tip: "Count in eighths; a quarter note gets two beats. Keep the sixteenths fast and even — the four notes 6716 must not drag. The phrase-ending i i are two quarter notes, held full. The second of two repeated ds takes an upper cut, or a tap when that d is followed by e. Each section repeats once; on the repeat come straight in on the first note. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: d {/e}d B/2 c/2 d/2 B/2 | A F A F | d {/e}d B/2 c/2 d/2 B/2 | A F E \"^@b\"D | d {/e}d B/2 c/2 d/2 B/2 | A F A d/2 e/2 | f d e c | d2 \"^@b\"d2 :|" },
      { label: "B", abc: "|: f d \"^@s\"{c}d e/2 f/2 | G F E d/2 e/2 | f d A d | f g a3/2 \"^@b\"g/2 | f d \"^@s\"{c}d e/2 f/2 | G F E d/2 e/2 | f d e c | d2 \"^@b\"d2 :|" }
    ]
  },
  {
    id: "rolling-in-the-ryegrass",
    title: "Rolling in the Ryegrass",
    titleZh: "黑麦草中翻滚",
    meter: "2/2",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=110",
    meterLabel: "2/2",
    quarterBpm: 110,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统曲调，佚名。本页为 D 大调教学简化版，曲谱属公有领域。",
      keyLabel: "D 大调",
      level: "入门",
      why: "一首 2/2（cut time）的爱尔兰舞曲，D 大调，D 调哨笛上没有变化音，音域 D4–F#5。每小节 8 个八分音符，多为两两成组的八分（5 6），偶尔出现四分音符（4）拉长，律动感强。B 段移到高音区，指法谱管子下方带 +。",
      tip: "2/2 拍按八分音符数拍，每小节数 8 个。注意四分音符 4 要数两拍、吹满，不要跟着前面的八分越吹越快。A 段拍上的四分 G、B 段拍上的四分 f 是短滚；紧跟着的同音八分带上切。B 段高音区用更细更快的气流，高音 f 要站稳。结尾的 i 是全音符，起音带上切，数满 8 拍再收。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish tune, anonymous. This simplified D-major setting is in the public domain.",
      keyLabel: "D major",
      level: "Beginner",
      why: "An Irish dance tune in cut time (2/2), D major — no accidentals on a D whistle, range D4 to F#5. Each bar holds eight eighths, mostly in beamed pairs (5 6) with the occasional quarter note (4) held longer, giving a strong lift. The B section moves to the upper octave, marked with a + under the tube.",
      tip: "In 2/2 count in eighths — eight to the bar. Hold the quarter-note 4 for two full beats and don't let the surrounding eighths pull you faster. The on-beat quarter G in A and the on-beat quarter f in B are short rolls; an eighth of the same pitch right after takes an upper cut. In the upper octave use a thinner, faster airstream and keep the high f steady. The final i is a whole note with an upper cut; hold all eight beats before releasing. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: A B A F D F A F | !roll!G2 B G d G B \"^@b\"G | A B A F D F A F | G B A F E F D \"^@b\"F :|" },
      { label: "B", abc: "|: A B d e !roll!f2 {/g}f d | g2 {/a}g e f e d \"^@b\"B | A B d e !roll!f2 d f | A f d f e f d \"^@b\"B :| {/e}d8 |]" }
    ]
  },
  {
    id: "the-britches-full-of-stitches",
    title: "The Britches Full of Stitches",
    titleZh: "满是补丁的裤子",
    meter: "2/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=100",
    meterLabel: "2/4",
    quarterBpm: 100,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统舞曲，佚名。本页为 G 大调教学简化版，曲谱属公有领域。",
      keyLabel: "G 大调",
      level: "入门",
      why: "一首欢快的 G 大调 2/4 舞曲，D 调哨笛上没有变化音，音域 D4–E5。节奏型很有特点：附点八分加十六分（1· 2）接两个八分（3 1），像小跑一样弹跳；B 段移到高音区（5 6 带 +），和低八度的 A 段形成呼应。",
      tip: "按八分音符数拍，每小节数 4 个。1· 2 要吹出前长后短（附点八分 + 十六分），3 1 两个八分要均匀。B 段的 5 6 是高音区 D5、E5，指法谱管子下方带 +，气要收细、送快。段尾两个低音 D 用吐音分开。反复记号 :| 表示 A、B 两段各自反复一遍。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish tune, anonymous. This simplified G-major setting is in the public domain.",
      keyLabel: "G major",
      level: "Beginner",
      why: "A lively G-major 2/4 dance tune with no accidentals on a D whistle, range D4 to E5. The signature rhythm is a dotted eighth plus sixteenth (1· 2) followed by two eighths (3 1), giving a bouncy, trotting feel. The B section moves into the upper octave (5 6 marked +), answering the low-octave A section.",
      tip: "Count in eighths — four to the bar. Play 1· 2 long-short (dotted eighth + sixteenth) and keep 3 1 even. In the B section, 5 and 6 are the upper-octave D5 and E5 (a + under the tube); use a thinner, faster airstream. Tongue the two low Ds at the end of each section so they stay separate. The :| marks mean each section repeats once. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: G3/2 A/2 B G | A G B G | G3/2 A/2 B G | A G \"^@b\"E2 | G3/2 A/2 B G | A G B d | G3/2 A/2 G E | \"^@t\"D2 \"^@tb\"D2 :|" },
      { label: "B", abc: "|: d3/2 e/2 d B | A G A B | d3/2 e/2 d B | A G \"^@b\"E2 | d3/2 e/2 d B | A G A B | G3/2 A/2 G E | \"^@t\"D2 \"^@tb\"D2 :|" }
    ]
  },
  {
    id: "the-irish-washer-woman",
    title: "The Irish Washerwoman",
    titleZh: "爱尔兰洗衣妇",
    meter: "6/8",
    unit: "1/8",
    key: "G",
    tempoQ: "3/8=100",
    meterLabel: "6/8",
    quarterBpm: 150,
    beatFactor: 1.5,
    publicDomain: true,
    zh: {
      credit: "传统爱尔兰吉格舞曲，作者佚名，公有领域。",
      keyLabel: "G 大调",
      level: "进阶",
      why: "一首经典的 6/8 拍吉格舞曲，G 大调。A 段在中低音区跑动，B 段跃到高音区（指法带 +），最后接一段 To Finish 收尾。每小节两组三连音律动，是练习 6/8 摇摆感的好曲子。",
      tip: "按 6/8 的“哒-哒-哒、哒-哒-哒”数拍，每小节两大拍。成对同音的后一个带上切，收尾的长音 G 是长滚。注意 A、B 两段结尾的一房子（1.）和二房子（2.）：一房子反复，二房子接下一段；一房子和二房子保持单音。B 段二房子写着 Back to [A]，吹完回到 A，最后接 To Finish 收尾。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish jig, anonymous. Public domain.",
      keyLabel: "G major",
      level: "Intermediate",
      why: "A classic 6/8 jig in G major. The A section runs in the mid-low register, the B section leaps into the upper octave (fingerings marked +), then settles into a To Finish coda. Each bar has two groups of three eighths — good practice for the lilting 6/8 feel.",
      tip: "Count 6/8 as two beats of three eighths each. The second of a repeated pair takes an upper cut, and the closing long G is a long roll. Watch the first (1.) and second (2.) endings at the end of A and B: the first ending repeats, the second leads on, and both endings stay plain. The B section's second ending says Back to [A]; after that pass, jump to To Finish to end. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: B G {/A}G D G {/A}G | B G B d c B | c A {/B}A E A {/B}A | c A c e d \"^@b\"c | B G {/A}G D G {/A}G | B G B d c B | c B c A d c | |1 B G F G \"^@b\"A2 :|2 B G F G \"^@b\"d2 |" },
      { label: "B", abc: "|: g d g {/a}g d g | g d g b a g | f d f {/g}f d f | f d f a g \"^@b\"f | e g {/a}g d g {/a}g | c g {/a}g B g {/a}g | c B c A d c | |1 B G F G \"^@b\"d2 :|2 B G F G \"^@b\"A2 |" },
      { label: "Coda", abc: "B G F ~G3 |]" }
    ]
  },
  {
    id: "the-last-rose-of-summer",
    title: "The Last Rose of Summer",
    titleZh: "夏日最后的玫瑰",
    meter: "3/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=66",
    meterLabel: "3/4",
    quarterBpm: 66,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统曲调，托马斯·摩尔（Thomas Moore，1779–1852）填词。本页为 G 大调教学简化版，曲谱属公有领域。",
      keyLabel: "G 大调",
      level: "入门",
      why: "一首著名的 3/4 拍抒情曲（air），G 大调，D 调哨笛上只有 B 段一个升五级 #5（D#）是变化音，音域 G4–G5。A 段从弱起 1·2 开始，反复出现“3 加 i·7 6·5”的下行音型；B 段先停在长音 1—（G4），再逐句爬高，最后收在 1——（G4）。",
      tip: "3/4 拍按“强—弱—弱”数拍，第一拍稍重。全曲要吹得连贯绵长，长音（1—、1——）数满不要提前收。A 段第一处句尾的 G4 是长滚，全曲最后的 G6 是下落。B 段第 4 小节的 #5 是升五级 D#5，用半孔或交叉指法吹出，这个音不加装饰；如果觉得难，可先跳过这个音只听、只练节奏。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish air, words by Thomas Moore (1779–1852). This simplified G-major setting is in the public domain.",
      keyLabel: "G major",
      level: "Beginner",
      why: "A famous 3/4 air (song) in G major. On a D whistle the only accidental is the raised fifth #5 (D#) in the B section; the range is G4 to G5. The A section opens on the pickup 1·2 and keeps returning to a falling 3 followed by i·7 6·5; the B section holds a long 1— (G4), climbs phrase by phrase, and closes on 1—— (G4).",
      tip: "Count 3/4 as strong-weak-weak and lean slightly on beat one. Play the whole tune smoothly and let the long notes (1—, 1——) ring for their full value. The first cadential G4 in A is a long roll, and the final G6 is a fall. The #5 in bar 4 of the B section is D#5 — reach it with a half-hole or cross-fingering and leave it plain; if that is hard at first, skip the note and practise the rhythm. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "G3/2 A/2 | B2 g3/2 f/2 e3/2 d/2 | d2 B2 G3/2 \"^@b\"A/2 | B2 d B A3/2 G/2 | ~G4 G3/2 \"^@b\"A/2 | B2 g3/2 f/2 e3/2 d/2 | d2 B2 G3/2 \"^@b\"A/2 | B2 d B A3/2 G/2 | \"^@b\"G4 |" },
      { label: "B", abc: "G4 d3/2 B/2 | g3 f e3/2 \"^@b\"d/2 | d2 B2 d3/2 B/2 | g3 f e3/2 ^d/2 | e3/2 f/2 g2 G3/2 \"^@b\"A/2 | B2 g3/2 f/2 e3/2 d/2 | d2 B2 G3/2 \"^@b\"A/2 | B2 d B A3/2 G/2 | \"^@f\"G6 |]" }
    ]
  },
  {
    id: "the-leg-of-duck",
    title: "The Leg of Duck",
    titleZh: "鸭腿",
    meter: "6/8",
    unit: "1/8",
    key: "D",
    tempoQ: "3/8=100",
    meterLabel: "6/8",
    quarterBpm: 150,
    beatFactor: 1.5,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统吉格舞曲，佚名。本页为 D 大调教学简化版，曲谱属公有领域。",
      keyLabel: "D 大调",
      level: "进阶",
      why: "一首 6/8 拍的吉格舞曲，D 大调——正好是 D 调哨笛的本调，全曲没有变化音，音域 B4–A5。绝大多数音都在高音区（指法谱管子下方带 +），每小节六组八分音符，按“两拍三连音”的律动走。B 段整体比 A 段再高一层，最高到 A5。",
      tip: "6/8 按“哒-哒-哒、哒-哒-哒”数两大拍，每三音一组。成对同音的后一个带上切；连着三个同音时，第二个上切、第三个打音，紧挨上方音的那个用打音。各段结尾的长音 d 是长滚。全曲都在高音区，气流要细、要快，音色才不破；高音 A5 尤其要稳住，宁可弱一点也不要吹爆。B 段结束反复后接 End 小节收尾，最后的长滚要吹满。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish jig, anonymous. This simplified D-major setting is in the public domain.",
      keyLabel: "D major",
      level: "Intermediate",
      why: "A 6/8 jig in D major — the D whistle's home key, with no accidentals anywhere and a range of B4 to A5. Almost every note sits in the upper octave (shown by a + under the tube), six eighths to the bar in the usual two-beat jig pulse. The B section sits a step higher still, topping out on A5.",
      tip: "Feel 6/8 as two beats of three eighths. The second of a repeated pair takes an upper cut; in a group of three, cut the second and tap the third, and use the tap when the next note is the one just above. Each section's closing long d is a long roll. The whole tune lives in the second octave, so keep a thin, fast airstream or the tone will break; the high A5 especially needs to stay steady — softer is better than overblown. After the B repeat, finish with the End bar and hold the last roll full. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: f d \"^@s\"{c}d e d {/e}d | f e f d B A | B e {/f}e \"^@s\"{d}e2 d | B e {/f}e \"^@s\"{d}e f \"^@b\"g | f d \"^@s\"{c}d e d {/e}d | f e f d B A | B d {/e}d \"^@s\"{c}d2 A | B d {/e}d \"^@b\"~d3 :|" },
      { label: "B", abc: "|: f g a e f g | f e f d B A | B e {/f}e \"^@s\"{d}e2 d | B e {/f}e \"^@s\"{d}e f \"^@b\"g | f g a e f g | f e f d B A | B d {/e}d \"^@s\"{c}d2 A | B d {/e}d \"^@b\"~d3 :|" },
      { label: "End", abc: "B d c ~d3 |]" }
    ]
  },
  {
    id: "the-south-wind",
    title: "The South Wind",
    titleZh: "南风",
    meter: "3/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=92",
    meterLabel: "3/4",
    quarterBpm: 92,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统华尔兹，又名 An Ghaoth Aneas，作者佚名。本页为 G 大调教学简化版，曲谱属公有领域。",
      keyLabel: "G 大调",
      level: "入门",
      why: "一首温柔的爱尔兰 3/4 华尔兹，G 大调，D 调哨笛上没有变化音，音域 G4–A5。旋律以附点四分（3·、2·）加两个短音（如 2 1）为核心音型，一句一顿，很像歌唱。B 段整体上移一个八度，指法谱管子下方出现 +。",
      tip: "3/4 按“强—弱—弱”数拍，第一拍稍重，附点四分要吹足三拍时值。A 段句峰的 e3、B 段开头的 g3 是长滚，最后的 G4 是下落，其余附点四分保持平直。A、B 两段都以两拍的弱起进入，先把空拍数满再进。B 段在高音区，气流收细；高音 A5 不要吹爆。原谱跨两页，B 段从第一页第三行一直连到第二页结束。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish waltz, also known as An Ghaoth Aneas, anonymous. This simplified G-major setting is in the public domain.",
      keyLabel: "G major",
      level: "Beginner",
      why: "A gentle Irish 3/4 waltz in G major with no accidentals on a D whistle, range G4 to A5. The melody turns on a dotted quarter (3·, 2·) answered by two short notes (such as 2 1) — very song-like, one phrase at a time. The B section moves up an octave, marked with a + under the tube.",
      tip: "Count 3/4 as strong-weak-weak, leaning slightly on beat one, and give every dotted quarter its full three beats. The peak e3 in A and the opening g3 in B are long rolls; the final G4 is a fall, and the other dotted quarters stay plain. Both sections enter on a two-beat pickup, so count the empty beats before coming in. The B section sits high: keep the airstream thin and don't overblow the high A5. The printed tune runs across two pages — the B section continues from row 3 of page one to the end of page two. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "c2 | B3 A2 G | B3 c2 \"^@b\"d | A3 B2 A | \"^@b\"A4 c2 | B3 A2 G | ~e3 d2 \"^@b\"e | G3 A2 G | \"^@b\"G4 |" },
      { label: "B", abc: "d2 | ~g3 a2 g | g3 f2 \"^@b\"e | d3 e2 d | d4 \"^@b\"c2 | B3 A2 G | B3 c2 \"^@b\"d | A3 B2 A | \"^@b\"A4 d2 | g3 a2 g | g3 f2 \"^@b\"e | d3 e2 d | d4 \"^@b\"c2 | B3 A2 G | A B c \"^@b\"d3 | G3 A2 G | \"^@f\"G4 |]" }
    ]
  },
  {
    id: "toss-the-feathers",
    title: "Toss the Feathers",
    titleZh: "抛羽毛",
    meter: "4/4",
    unit: "1/8",
    key: "Edor",
    tempoQ: "1/4=104",
    meterLabel: "4/4",
    quarterBpm: 104,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统里尔舞曲，佚名。本页为 E 多利亚教学简化版，曲谱属公有领域。",
      keyLabel: "E 多利亚",
      level: "进阶",
      why: "一首 4/4 拍的里尔（reel），E 多利亚，用的就是 D 调哨笛的自然音，没有额外变化音。A 段从低音 E 起句，绕着主音 E 走；B 段在中高音区来回，冲到高音 B5 之后收回主音 E。音域 E4–B5。",
      tip: "里尔按“两拍一组、每组四个十六分音符”的感觉走，速度快但每个音都要清楚。三个同音时第二个上切、第三个打音；只有两个同音时，后一个上切。B 段 e2 d e 里拍上的四分 e 是短滚，结尾的长音 E 保持单音。A 段第一小节 E B B B 的跳进要先慢练，把低音 E 和 B 的手指切换练顺。B 段的三个高音 B5（指法谱带 + 的那三个）要用最细最急的气流，吹不上去就先降八度练熟再冲高。全曲收在主音 E。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish reel, anonymous. This simplified E-dorian setting is in the public domain.",
      keyLabel: "E dorian",
      level: "Intermediate",
      why: "A 4/4 reel in E dorian, using only the D whistle's natural notes. The A section opens on low E and circles the tonic; the B section runs in the upper middle register, touches high B5, and the tune settles on E. Range E4 to B5.",
      tip: "Feel the reel in pairs of beats, four sixteenths to a beat: quick, but every note clean. In a group of three repeated notes, cut the second and tap the third; a pair takes a cut on the second. The on-beat quarter E in the B-section figure e2 d e is a short roll, and the final long E stays plain. Learn the E to B leap at the start of the A section slowly until the finger change is smooth. The three high B5s in the B section (the ones marked + under the tube) need the thinnest, fastest airstream; if they will not sound, practise the passage an octave down first. The tune ends on the tonic E. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "|: E B {/c}B \"^@s\"{A}B d B {/c}B \"^@s\"{A}B | E B {/c}B A F D F \"^@b\"A | B E {/F}E \"^@s\"{D}E B A B c |1 d2 f e d B A \"^@b\"F :|2 d2 f e d B A \"^@b\"d |" },
      { label: "B", abc: "B e {/f}e d !roll!e2 d e | f e d e f e {/f}e \"^@sb\"{d}e | f e B e f e B e | f e d e f e {/f}e \"^@sb\"{d}e | B e {/f}e d !roll!e2 d e | f e d e f a {/b}a \"^@sb\"{g}a | b {/c'}b \"^@s\"{a}b f a {/b}a \"^@s\"{g}a f | e g f e d B A \"^@b\"F |" },
      { label: "To Finish", abc: "e8 |]" }
    ]
  },
  {
    id: "down-by-the-salley-gardens",
    title: "Down by the Salley Gardens",
    titleZh: "莎莉花园",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=72",
    meterLabel: "4/4",
    quarterBpm: 72,
    beatFactor: 1,
    publicDomain: true,
    zh: {
      credit: "爱尔兰传统曲调（又名 The Maids of Mourne Shore），叶芝（W. B. Yeats）1889 年为它填词。曲调属公有领域。",
      keyLabel: "D 大调",
      level: "入门",
      why: "一首 4/4 拍的爱尔兰抒情曲（air），D 大调，D 调哨笛上没有变化音，音域 D4–D5。A 段（8 小节）从 1 2 3 2 1 2 3 5 的级进上行开始，句尾落在长音 6—5 1̇ 5；B 段（3 小节）先走到高音 1̇，再用 6 5 3 5 6 1̇ 2̇ 一句爬上去；最后 A 段在低音区再现，收在全曲最长的 1——。",
      tip: "4/4 拍，慢速、连贯地吹，像唱歌一样一句一口气。开头两个八分音符 1 2 是弱起，数满一拍再进。长音（1——、1̇——、7—）要把时值吹足，句尾自然收弱。每处附点四分 E 是长滚。B 段开头的 d 从 c 滑上来。前面几次句尾低音 D 用吐音，最后那个最长的低音 D 是克兰。2. 是附点四分音符，后面接的 1 是短音，一长一短要交代清楚。B 段的高音 1̇、2̇ 在指法谱里管子下方有 +，气流要收细、送稳。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional Irish air, also known as The Maids of Mourne Shore; W. B. Yeats wrote the words in 1889. The tune is in the public domain.",
      keyLabel: "D major",
      level: "Beginner",
      why: "A 4/4 Irish air in D major with no accidentals on a D whistle, range D4 to D5. The A section (8 bars) opens with the rising step figure 1 2 3 2 1 2 3 5 and closes on the long 6—5 1̇ 5; the B section (3 bars) reaches the upper 1̇ and climbs on through 6 5 3 5 6 1̇ 2̇; then the A music returns and the tune ends on its longest note, 1——.",
      tip: "Slow, flowing 4/4 — sing it, one breath per phrase. The opening two eighths (1 2) are a pickup: count the beat before coming in. Give every long note (1——, 1̇——, 7—) its full value and let the phrase fade at the end. Each dotted-quarter E is a long roll. The d that opens B slides up from c. Tongue the earlier phrase-end low Ds; the last and longest low D is a crann. A 2. is a dotted quarter followed by a short 1, so make the long-short pair clear. The upper 1̇ and 2̇ in the B section carry a + under the tube: thin, steady air. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "D E | F2 E D E2 F A | B4 A2 d \"^@b\"A |" },
      { label: "", abc: "B2 A F ~E3 D | \"^@tb\"D6 D E |" },
      { label: "", abc: "F2 E D E2 F A | B4 A2 d \"^@b\"A |" },
      { label: "", abc: "B2 A F ~E3 D | \"^@tb\"D6 A2 |" },
      { label: "B", abc: "!slide!{c}d2 c A B2 c d | c4 A2 F \"^@b\"A |" },
      { label: "", abc: "B2 A F A B d e | \"^@b\"d6 D E |" },
      { label: "A", abc: "F2 E D E2 F A | B4 A2 d \"^@b\"A |" },
      { label: "", abc: "B2 A F ~E3 D | \"^@c\"D6 |]" }
    ]
  },
  {
    id: "greensleeves",
    title: "Greensleeves",
    titleZh: "绿袖子",
    meter: "6/8",
    unit: "1/8",
    key: "Am",
    tempoQ: "3/8=56",
    meterLabel: "6/8",
    quarterBpm: 84,
    beatFactor: 1.5,
    publicDomain: true,
    zh: {
      credit: "英国传统民谣，曲调见于 16 世纪末的文献（1580 年前后），作者佚名。曲调属公有领域。",
      keyLabel: "A 小调（1=C，全按作 2）",
      level: "进阶",
      why: "这首 6/8 拍的英国古谣用 1=C 记谱、D 调哨笛全按作 2，实际落在 A 小调上，音域 E4–G5。旋律里有 F# 与 G# 两个变化音，还有 1̇· #4̇ 3̇ 这种“附点八分 + 十六分 + 八分”的装饰音型，是练半孔和气息的好材料。A 段（前两行）与 B 段（后两行）的开头几乎一样，结尾一句才分开。",
      tip: "6/8 拍按“两拍、每拍三个八分”数。附点八分（3̇·、5̇·、#5·）后面的十六分要贴着吹，像一个小装饰。G#（#5）和 F#（#4）是变化音：G# 用半孔，F# 是 D 调哨笛的天然音孔（第六孔下方那个交叉指法），先把这两处单独慢练，这两个音不加装饰。B 段第一个 g3 是长滚，第二个留给后面的回音。B 段只在每句开头的 5̇（G5，指法谱管子下方有 +）走到高音，随后回到和 A 段一样的音区，高音处气流收细。结尾是两个分开的 6·，不要连成一个长音。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Traditional English tune, first found in late 16th-century sources (around 1580), composer unknown. The tune is in the public domain.",
      keyLabel: "A minor (1=C, all closed = 2)",
      level: "Intermediate",
      why: "This old English tune in 6/8 is written in 1=C for a D whistle with all closed = 2, so it sounds in A minor across E4–G5. It carries two accidentals, F# and G#, and the dotted-eighth-plus-sixteenth figure (1̇· #4̇ 3̇) that makes a good study for half-holing and breath control. The A section (first two lines) and the B section (last two lines) open almost alike and only part at the final phrase.",
      tip: "Count 6/8 as two beats of three eighths. A dotted eighth (3̇·, 5̇·, #5·) is followed by a sixteenth tucked right against it, like a small ornament. G# (#5) and F# (#4) are the accidentals: G# takes a half-hole, while F# is at home on a D whistle, so practise those two spots slowly on their own and leave them plain. The first g3 in B is a long roll; the second is left for the turn that follows. Only the opening 5̇ of each B phrase (G5, with a + under the tube) sits in the upper octave; the rest of the phrase returns to the same register as the A section, so thin the air just for that high note. The ending is two separate dotted 6s, not one long note. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "A | c2 d e3/2 ^f/2 e | d2 B G3/2 A/2 B |" },
      { label: "", abc: "c2 A A3/2 ^G/2 A | B2 ^G E2 \"^@b\"A |" },
      { label: "", abc: "c2 d e3/2 ^f/2 e | d2 B G3/2 A/2 B |" },
      { label: "", abc: "c3/2 B/2 A ^G3/2 ^F/2 G | A3 \"^@b\"A3 |" },
      { label: "B", abc: "~g3 g3/2 ^f/2 e | d2 B G3/2 A/2 B |" },
      { label: "", abc: "c2 A A3/2 ^G/2 A | B2 ^G \"^@b\"E3 |" },
      { label: "", abc: "g3 g3/2 ^f/2 e | d2 B G3/2 A/2 B |" },
      { label: "", abc: "c3/2 B/2 A ^G3/2 ^F/2 G | A3 A3 |]" }
    ]
  },
  {
    id: "susan-said",
    title: "Susan Said",
    titleZh: "Susan说（前奏）",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=92",
    meterLabel: "4/4",
    quarterBpm: 92,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "陶喆《Susan说》前奏。原谱为 A 调哨笛全按作 1，此处按同一套指法移到 D 调哨笛上（全按仍作 1），实际音高比原谱低纯四度。依教材简谱整理，仅供个人学习。",
      keyLabel: "D 大调（全按作 1）",
      level: "进阶",
      why: "流行曲前奏改编，4/4 拍，全曲只有 9 小节，主要在高音区（D5–A5）活动。节奏是这首曲子的难点：附点八分接十六分（3̇. 2̇）、连续十六分（3̇2̇）和切分式的长音交替出现，句尾常停在 5—、1̇——— 这样的长音上。",
      tip: "开头三拍是休止，第四拍才进 5 6，数准拍子再起音。附点八分（1̇.、3̇.）要吹足，跟在后半拍的十六分（5、2̇）要轻、要贴。高音 5̇（指法谱管子下方 +）是全曲最高音，气流收细、别用蛮力。第 5 小节的 5——— 是两拍长音加延长，气要留住。休止后的起音用吐音，第一次长音 A 从 G 滑入，最后的 d 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "The intro of David Tao's 'Susan Said'. The book writes it for an A whistle with all closed = 1; here the same fingering is played on a D whistle (all closed still = 1), so it sounds a perfect fourth lower. Transcribed from the book's numbered score for personal study only.",
      keyLabel: "D major (all closed = 1)",
      level: "Intermediate",
      why: "A pop intro arrangement in 4/4 and only 9 bars long, living mostly in the upper register (D5–A5). Rhythm is the challenge: dotted-eighth-plus-sixteenth figures (3̇. 2̇), pairs of sixteenths (3̇2̇) and syncopated long notes alternate, and phrases often settle on long notes such as 5— and 1̇———.",
      tip: "The first three beats are rests, so count them and enter on beat four with 5 6. Give the dotted eighths (1̇., 3̇.) their full length and keep the sixteenths that follow (5, 2̇) light and close. The upper 5̇ (with a + under the tube) is the top note: thin the air instead of pushing. In bar 5 the 5——— is a two-beat note plus a hold, so keep the air supported. Tongue the note that enters after the rests, slide into the first long A from G, and let the final d fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z2 z2 z2 \"^@t\"A B | d3 e f3 a | e f/2 e/2 d B \"^@b\"!slide!{G}A4 |" },
      { label: "", abc: "f3/2 A/2 B e d2 B2 | A6 A B | e3 e f3 a |" },
      { label: "B", abc: "e f/2 e/2 d B \"^@b\"A4 | f3/2 A/2 B e d2 B e | \"^@f\"d8 |]" }
    ]
  },
  {
    id: "primrose-theme",
    title: "Primrose's Theme",
    titleZh: "舞娘的主题（八方旅人）",
    meter: "3/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=120",
    meterLabel: "3/4",
    quarterBpm: 120,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "游戏《八方旅人》（Octopath Traveler）中舞娘普莉姆罗洁的主题曲，作曲西木康智。原谱 1=F 转 1=Bb，C 调哨笛全按作 5 转全按作 2；此处按同一套指法移到 D 调哨笛（全按作 5 / 作 2），B 段整体移低一个八度以便在 D 调哨笛上演奏。依教材简谱整理，仅供个人学习。",
      keyLabel: "G 大调（全按作 5），B 段转 C（全按作 2）",
      level: "进阶",
      why: "一首 3/4 拍的圆舞曲。A 段（1=G，全按作 5）以 3 6 7、1̇ 2̇1̇、7 3̇ 7 这样的三音组来回摆动，第 5 行还有 4̇3̇2̇ 的十六分回音和 #5 的变化音；B 段（1=C，全按作 2）旋律转到中低音区，最后在 7——— 上反复收尾。全曲基本是一小节三个音，很适合练三拍子的律动。",
      tip: "3/4 拍按“强、弱、弱”数。附点与连音线的长音（6———、1̇———、7———）要吹满三拍，下一小节换气。6 76 5 这一组是“八分、两个十六分、八分”的回音，手指要轻快、贴键。A 段的高音 3̇、4̇、5̇（指法谱管子下方 +）要收细气流；B 段的 #5 是变化音，用半孔，这个音不加装饰。第一处 g4 从 f 滑入，中间整小节的 e6 是长滚，最后的 B 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Primrose's theme from Octopath Traveler, composed by Yasunori Nishiki. The book writes it in F then Bb for a C whistle with all closed = 5, then = 2; here the same fingerings are used on a D whistle (all closed = 5 / = 2), with the B section taken an octave lower so it fits a D whistle. Transcribed from the book's numbered score for personal study only.",
      keyLabel: "G major (all closed = 5), B section in C (all closed = 2)",
      level: "Intermediate",
      why: "A 3/4 waltz. The A section (1=G, all closed = 5) rocks between three-note cells such as 3 6 7, 1̇ 2̇1̇ and 7 3̇ 7; the fifth line adds the sixteenth turn 4̇3̇2̇ and a #5 accidental. The B section (1=C, all closed = 2) moves to the middle register and closes by repeating 7———.",
      tip: "Count 3/4 as strong, weak, weak. The tied long notes (6———, 1̇———, 7———) last a whole bar, so breathe at the barline. The 6 76 5 figure is eighth, two sixteenths, eighth: keep the fingers light and close. In the A section the upper 3̇, 4̇ and 5̇ (with a + under the tube) need a thin airstream; the #5 in the B section takes a half-hole and stays plain. The first g4 slides up from f, the whole-bar e6 in the middle is a long roll, and the final B is a fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z2 z B e f | !slide!{f}g4 a g | f2 b2 f2 | e2 e f/2 e/2 d2 |" },
      { label: "", abc: "B4 A B | c B c d e2 | f2 g2 f2 | e2 e f/2 e/2 d2 |" },
      { label: "", abc: "\"^@b\"~e6 | z2 z B e f | g4 a g | f2 b2 f2 |" },
      { label: "", abc: "e2 e f/2 e/2 d2 | B4 A B | c2 c d e2 | f2 g2 a2 |" },
      { label: "", abc: "B2 b c'/2 b/2 a2 | B2 b ^d e f | g2 g a b2 | d'2 b2 f2 |" },
      { label: "", abc: "e2 e f/2 e/2 d2 | B4 A B | c B c d e2 | f2 g2 f2 |" },
      { label: "B", abc: "A2 A B/2 A/2 G2 | A2 z E A B | c4 d c | B2 e2 B2 |" },
      { label: "", abc: "A2 A B/2 A/2 G2 | \"^@b\"E6 | =F E =F G A2 | E2 A2 c2 |" },
      { label: "", abc: "B2 B A/2 ^G/2 A2 | B2 B E A B | \"^@b\"c6 | B6 |" },
      { label: "", abc: "\"^@b\"A6 | G6 | =F E =F G A2 | E2 A2 c2 |" },
      { label: "", abc: "\"^@b\"c6 | c4 d c | B6 | \"^@b\"B6 |" },
      { label: "", abc: "B6 | \"^@f\"B4 z2 |]" }
    ]
  },
  {
    id: "kaer-morhen",
    title: "Kaer Morhen",
    titleZh: "凯尔莫罕（巫师 3）",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=66",
    meterLabel: "4/4",
    quarterBpm: 66,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "游戏《巫师 3：狂猎》中的凯尔莫罕主题，作曲 Marcin Przybyłowicz。原谱 1=F，C 调哨笛全按作 5；此处按同一套指法移到 D 调哨笛（全按作 5）。依教材简谱整理，仅供个人学习。",
      keyLabel: "G 大调（全按作 5）",
      level: "进阶",
      why: "4/4 拍的慢板，全曲只有 16 小节，是全库最短的曲子之一。旋律反复用「6. 3̇2̇ 7」和「1̇ 7 6 5」两个动机，句尾大量停在整小节的 6——— 上；第 2、3 行末尾各出现一次 6712 的四连十六分，是唯一的快速音型。",
      tip: "慢吹，长音占总时值的一大半，气要稳、不要抖。开头 6. 是附点四分音符，后面 3̇ 2̇ 要接得轻。高音 3̇（B5）和 1̇（G5）在指法谱里管子下方有 +，是全曲最需要控制的地方：气流收细、别顶。6712 四个十六分要平均，先慢练成一组再加速。四分音符 f 上的滚音是短滚。第一处整小节的 e 是长滚，最后的 e 是下落，中间的长音 e 保持平直。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "The Kaer Morhen theme from The Witcher 3: Wild Hunt, composed by Marcin Przybyłowicz. The book writes it in F for a C whistle with all closed = 5; here the same fingerings are used on a D whistle (all closed = 5). Transcribed from the book's numbered score for personal study only.",
      keyLabel: "G major (all closed = 5)",
      level: "Intermediate",
      why: "A slow 4/4 tune of only 16 bars, one of the shortest here. The melody keeps returning to two cells, 6. 3̇2̇ 7 and 1̇ 7 6 5, and phrases usually settle on a full bar of 6———; the 6712 sixteenth run at the end of lines 2 and 3 is the only fast figure.",
      tip: "Play it slowly: long notes take up most of the tune, so keep the air steady. The opening 6. is a dotted quarter and the 3̇ 2̇ after it should be light. The upper 3̇ (B5) and 1̇ (G5) carry a + under the tube and are the real test here: thin the airstream rather than push. Make the four sixteenths of 6712 even, practising them slowly as a group first. The roll on the quarter-note f is a short roll. The first whole-bar e is a long roll, the final e is a fall, and the long es in between stay plain. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "e3 b a2 f2 | g3 a \"^@b\"e4 | ~e8 | e4 z2 z d |" },
      { label: "", abc: "e3 b a2 f2 | g2 f e \"^@b\"d4 | e8 | e4 z2 e/2 f/2 g/2 a/2 |" },
      { label: "B", abc: "b3 a/2 g/2 !roll!f2 d2 | g2 ~f e d2 \"^@b\"B2 | e8 | e4 z2 e/2 f/2 g/2 a/2 |" },
      { label: "", abc: "b3 a/2 g/2 !roll!f2 d2 | g2 ~f e d2 \"^@b\"B2 | e8 | \"^@f\"e8 |]" }
    ]
  },
  {
    id: "hymn-to-the-sea",
    title: "Hymn to the Sea",
    titleZh: "大海的咏叹",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=60",
    meterLabel: "4/4",
    quarterBpm: 60,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "电影《泰坦尼克号》配乐《Hymn to the Sea》，作曲 James Horner。原谱 1=Ab，Eb 调哨笛全按作 5；此处按同一套指法移到 D 调哨笛（全按作 5）。依教材简谱整理，仅供个人学习。",
      keyLabel: "G 大调（全按作 5）",
      level: "入门",
      why: "4/4 拍的慢板，旋律几乎只围绕 1 2 3 5 6 几个音，音域只在低音 5 到高音 3 之间，是这份教材里最容易上手的曲子之一。前半段每句都是「长音 + 两个短音」的呼吸型，后半段（第 17 小节起）用到 6, 5, 这样的低音，最后以 3432 1.2 3.1 的下行小句子收尾。",
      tip: "非常慢，一句一口气。每个「x — —」是两拍长音加延长，吹满再把气放掉，不要提前断。低音 5,（全按，指法谱管子下方有 + 号的是高音，没有的是低音）和 6, 要轻，气太猛会翻高八度。4321、3321、3432 这些四连音是十六分，要平均、不要赶。前半的长音保持平直。后半第一次从 A 进到 B 时用滑音，最后的 E6 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Hymn to the Sea from the Titanic score, composed by James Horner. The book writes it in Ab for an Eb whistle with all closed = 5; here the same fingerings are used on a D whistle (all closed = 5). Transcribed from the book's numbered score for personal study only.",
      keyLabel: "G major (all closed = 5)",
      level: "Beginner",
      why: "A slow 4/4 tune built almost entirely from 1 2 3 5 6, never going below the low 5 or above the upper 3, which makes it one of the easiest pieces in the book. The first half breathes in long-note-plus-two-short-note phrases; the second half (from bar 17) adds the low 6, and 5, and ends on the descending 3432 1.2 3.1 figure.",
      tip: "Very slow: one breath per phrase. Each x — — is a two-beat note plus a hold, so fill it and release only at the barline. The low 5, (all holes closed) and 6, need a gentle airstream or they jump an octave. The four-note groups 4321, 3321 and 3432 are sixteenths: keep them even and unhurried. Leave the long notes in the first half plain. In the second half, slide into the first B from A, and let the final E6 fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "G A | B6 c/2 B/2 A/2 G/2 | A d d4 B \"^@b\"A | G2 E6 |" },
      { label: "", abc: "D6 G A | B6 B/2 B/2 A/2 \"^@b\"G/2 | A d d4 B d | e6 d \"^@b\"B |" },
      { label: "", abc: "A6 e f | G6 f \"^@b\"d | B6 c d | e6 d \"^@b\"B |" },
      { label: "B", abc: "A6 G A | !slide!{A}B2 A2 G2 \"^@b\"E2 | E4 D4 | D6 G \"^@b\"A |" },
      { label: "", abc: "B c B A G3/2 A/2 B3/2 G/2 | A2 G2 F2 \"^@b\"E2 | \"^@f\"E6 |]" }
    ]
  },
  {
    id: "littleroot-town",
    title: "Littleroot Town",
    titleZh: "未白镇（宝可梦）",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=88",
    meterLabel: "4/4",
    quarterBpm: 88,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "游戏《宝可梦 红宝石／蓝宝石／绿宝石》中未白镇（Littleroot Town）的主题曲，作曲一之濑刚。原谱 1=F，C 调哨笛全按作 5；此处按同一套指法移到 D 调哨笛（全按作 5），实际音高比原谱高一个大二度。依教材简谱整理，仅供个人学习。",
      keyLabel: "G 大调（全按作 5）",
      level: "进阶",
      why: "4/4 拍，25 小节。旋律几乎全部在主音上方的高音区（1̇ 以上）活动，低音只用到 5, 6, 7, 这几个。A 段（前 10 小节）以「0 5, 1 2 3 3 2」起句，随后 32345、321713 这样的级进音型反复出现；B 段（后 15 小节）从 1 7, 1 2 2 3 开始上行，经过 #5 与高音 2̇ 3̇，最后停在 3 2 的短句上。",
      tip: "大部分音在指法谱里管子下方有 +，属于超吹区，气流要收细、速度要稳，不要用蛮力顶。第 2 小节的 5 上方有一个小 5，是倚音，轻点一下再落到 6。0 是休止，数满一拍再进。附点与延长线（5 —）要吹满两拍。B 段两次出现 #5，用半孔，先把这一处单独慢练，半孔音上不加装饰。成对同音的后一个上切；后面紧挨上方音时改成打音。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Littleroot Town from Pokémon Ruby, Sapphire and Emerald, composed by Go Ichinose. The book writes it in F for a C whistle with all closed = 5; here the same fingerings are used on a D whistle (all closed = 5), a major second higher. Transcribed from the book's numbered score for personal study only.",
      keyLabel: "G major (all closed = 5)",
      level: "Intermediate",
      why: "4/4, 25 bars. The tune lives almost entirely above the tonic in the upper register, dipping only to the low 5, 6, and 7. The A section (first 10 bars) opens on the figure 0 5, 1 2 3 3 2 and keeps returning to stepwise cells such as 32345 and 321713; the B section (last 15 bars) climbs from 1 7, 1 2 2 3 through #5 and the upper 2 and 3, closing on the short 3 2 figure.",
      tip: "Most notes carry a + under the tube, so they are overblown: use a thin, fast airstream and do not force them. In bar 2 the small 5 above the 6 is a grace note, so touch it lightly before landing on the 6. A 0 is a rest, so count the beat before entering. Dotted and held notes (5 —) last two beats. The #5 appears twice in the B section: half-hole it, practise those two spots slowly on their own, and leave the half-hole plain. The second of a repeated pair takes an upper cut, or a tap when the next note is the one just above. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z D G A B2 {/c}B A |: B A B c d2 \"^@s\"{c}d e | B2 {/c}B ^d e2 f2 | e2 B A G f G B | e2 \"^@s\"{d}e f \"^@b\"G4 |" },
      { label: "", abc: "d c {/d}c B \"^@b\"G4 | {d}e B {/c}B A \"^@b\"G4 | G2 f e F2 f G | A d {/e}d c B2 {/c}B A | B A B c z d \"^@s\"{c}d e |" },
      { label: "B", abc: "B A B ^d e2 f2 | g2 B A G f G B | e2 \"^@s\"{d}e f \"^@b\"G4 | d c {/d}c B \"^@b\"G4 | {d}e B {/c}B A \"^@b\"G4 |" },
      { label: "C", abc: "G2 F G A2 \"^@s\"{G}A B | c2 B c d4 | ^d2 c B A G {/A}G F | E2 G B A4 | A G E G F \"^@s\"{E}F2 G |" },
      { label: "", abc: "A2 B c d4 | d B ^d f a g f g | e2 g b a4 | a g e g f \"^@s\"{e}f2 g | a2 d A B2 {/c}B \"^@b\"A :|" }
    ]
  },
  {
    id: "isara",
    title: "Isara",
    titleZh: "伊萨拉",
    meter: "4/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=84",
    meterLabel: "4/4",
    quarterBpm: 84,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "曲名「Isara」，教材未标注作曲者与出处。原谱为 D 调哨笛全按作 1 编写，此处照原谱整理，仅供个人学习。",
      keyLabel: "D 大调（全按作 1）",
      level: "进阶",
      why: "4/4 拍，13 小节。这是一首几乎没有长音的练习型旋律：整首由一个两小节的动机反复组成，十六分音符连成串，句尾才落到 6 3̇ 或 6 7̇ 上。第 5–8 小节带反复记号，第 9–12 小节把动机换到 4̇5̇4̇3̇ 与 4̇3̇2̇1̇ 上，最后以全音符 6 收束。",
      tip: "全曲大部分是十六分音符，先按两小节一组慢练，把它当成「1 2 3 4」的四连音来数。高音 1̇ 2̇ 3̇ 4̇ 5̇ 7̇（指法谱管子下方有 +）要用细而快的气，注意 7̇ 是 C♯6，音很高，别吹破。第 10 小节是十六个十六分音符一口气串下来，手指要提前准备，速度宁可慢也不要赶。跑句保持单音；每两小节动机的第一个音带上切，最后的 B8 是长滚。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "The tune is titled 'Isara'; the book gives no composer or source. It is written for a D whistle with all closed = 1, and is transcribed here as printed, for personal study only.",
      keyLabel: "D major (all closed = 1)",
      level: "Intermediate",
      why: "4/4, 13 bars. A study-like melody with almost no long notes: one two-bar motive repeats throughout in running sixteenths, landing at phrase ends on 6 3̇ or 6 7̇. Bars 5–8 carry repeat marks, bars 9–12 move the motive onto 4̇5̇4̇3̇ and 4̇3̇2̇1̇, and the piece closes on a whole-note 6.",
      tip: "Most of the tune is sixteenths, so practise two bars at a time and count them as four-note groups. The upper 1̇ 2̇ 3̇ 4̇ 5̇ 7̇ (with a + under the tube) need a thin, fast airstream; the 7̇ is C♯6 and very high, so do not force it. Bar 10 is sixteen sixteenths in one run: prepare the fingers early and choose a slower tempo rather than rushing. Leave the runs plain. The first note of each two-bar motive takes an upper cut, and the final B8 is a long roll. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "{/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 f/2 | g g g/2 a/2 g/2 f/2 g/2 f/2 e/2 d/2 B/2 e/2 e/2 \"^@b\"f/2 |" },
      { label: "", abc: "{/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 c'/2 | d d d/2 e/2 d/2 c'/2 d/2 c'/2 B/2 A/2 F/2 B/2 c/2 \"^@b\"d/2 |" },
      { label: "B", abc: "|: {/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 f/2 | g g g/2 a/2 g/2 f/2 g/2 f/2 e/2 d/2 B/2 e/2 e/2 \"^@b\"f/2 |" },
      { label: "", abc: "{/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 c'/2 | d d d/2 e/2 d/2 c'/2 d/2 c'/2 B/2 A/2 F/2 B/2 c/2 \"^@b\"d/2 :|" },
      { label: "C", abc: "{/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 f/2 | g/2 a/2 g/2 f/2 g/2 f/2 e/2 f/2 g/2 f/2 e/2 d/2 B/2 e/2 e/2 \"^@b\"f/2 |" },
      { label: "", abc: "{/c}B/2 e/2 e/2 d/2 e B/2 e/2 e/2 d/2 B/2 A/2 B B/2 c'/2 | d d d/2 e/2 d/2 c'/2 d/2 c'/2 B/2 A/2 F/2 B/2 c/2 \"^@b\"d/2 |" },
      { label: "", abc: "~B8 |]" }
    ]
  },
  {
    id: "tori-no-uta",
    title: "Tori no Uta",
    titleZh: "鸟之诗（AIR）",
    meter: "4/4",
    unit: "1/8",
    key: "C",
    tempoQ: "1/4=76",
    meterLabel: "4/4",
    quarterBpm: 76,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "游戏及同名动画《AIR》的主题曲《鸟之诗》，作曲折户伸治。原谱 1=Bb，C 调哨笛全按作 2；此处按同一套指法移到 D 调哨笛（全按作 2），实际音高比原谱高一个大二度。依教材简谱整理，仅供个人学习。",
      keyLabel: "C 大调（全按作 2）",
      level: "进阶",
      why: "4/4 拍。旋律以「0 0 6 7 1̇ 5̇」这个动机贯穿全曲：低音停在 6 上，然后跳进到 1̇ 5̇，再落到 3̇ 与 2̇ 3̇ 构成的回音。第二、四句把动机移到 2̇ 3̇ 5̇ 上，句尾用高音 7̇。最后两小节是 7̇ 与 6̇ 的两个全音符，把整首收干净。",
      tip: "全按作 2 时主音 1̇ 在高音区，指法谱里带 + 的音要收细气流。开头的两个 0 是休止，第一个占一拍、第二个占半拍，数准再进 6。第 2 小节的「3̇ 2̇3̇」是十六分回音，贴键轻点。高音 7̇（6̇ 上的 7）是全曲最高音，别用力顶，用细而快的气。e2 后面的 e 带上切。结尾的 b8 是长滚，a8 是下落。回音保持原样。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Tori no Uta, the theme of the game and anime AIR, composed by Shinji Orito. The book writes it in Bb for a C whistle with all closed = 2; here the same fingerings are used on a D whistle (all closed = 2), a major second higher. Transcribed from the book's numbered score for personal study only.",
      keyLabel: "C major (all closed = 2)",
      level: "Intermediate",
      why: "4/4. One motive, 0 0 6 7 1̇ 5̇, runs through the whole piece: it rests low on 6, leaps to 1̇ and 5̇, then settles on 3̇ and the 2̇ 3̇ turn. The second and fourth phrases move the motive onto 2̇ 3̇ 5̇ and end high on 7̇. The last two bars are whole notes on 7̇ and 6̇ that close the tune.",
      tip: "With all closed = 2 the tonic 1̇ sits high, so notes marked + under the tube need a thin airstream. The opening two 0s are rests, one of a beat and one of half a beat: count them before entering on 6. The 3̇ 2̇3̇ in bar 2 is a sixteenth turn, so keep the fingers close and light. The upper 7̇ is the highest note: use fast, thin air rather than force. The e after e2 takes an upper cut. The closing b8 is a long roll and the a8 is a fall. Leave the turns as written. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "z2 z A2 B c g | e2 {/f}e d/2 e/2 \"^@b\"e4 | z2 d e g d B c | B2 B A/2 E/2 \"^@b\"E4 |" },
      { label: "", abc: "z2 z A2 B c g | e2 {/f}e d/2 e/2 e4 | e2 d e g e g c | b3/2 a/2 a e4 \"^@b\"d |" },
      { label: "B", abc: "e2 g2 a2 b2 | e2 {/f}e d/2 e/2 \"^@b\"e4 | z2 d e g d B c | B2 B A/2 E/2 \"^@b\"E4 |" },
      { label: "", abc: "z2 z A2 B c g | e2 {/f}e d/2 e/2 e4 | e2 d e g e g c | ~b8 | \"^@f\"a8 |]" }
    ]
  },
  {
    id: "the-rake-hornpipe",
    title: "The Rake Hornpipe",
    titleZh: "耙子角笛舞曲（海绵宝宝）",
    meter: "4/4",
    unit: "1/8",
    key: "G",
    tempoQ: "1/4=96",
    meterLabel: "4/4",
    quarterBpm: 96,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "动画《海绵宝宝》中的《The Rake Hornpipe》。原谱 1=G，D 调哨笛全按作 5，Swing 节奏；依教材简谱整理，仅供个人学习。",
      keyLabel: "G 大调（全按作 5）",
      level: "进阶",
      why: "三段体的角笛舞曲，共 27 小节。A 段（第 1–9 小节）由三连音「5 #4 ♮4」起句，随后围绕 1–3–5 的骨干音模进，并在第 9 小节以 :| 反复；B 段（第 10–18 小节）从低音 7、5 的长音起唱，用 (3DFA 分解和弦与八度跳进推进；C 段（第 19–27 小节）把 A 段的材料与高音区的 (3gab 三连音再现后收束。三连音是贯穿全曲的动机。",
      tip: "Swing 节奏把每对八分音符奏成前长后短，但三连音的三个音要绝对均匀，别被 swing 带成「长短短」。三连音保持原样。B 段开头的二分 A 是长滚，G2 A G 里拍上的四分 G 是短滚，成对的 G 后一个上切。#4 与 ♮4 相邻出现，用半孔指法先慢练把音准对好；带点的高音（如 1̇ 7̇ 1̇）在管子下方标了 +，用收紧、加快的气流吹高音区；低音 5 就是全按，起音时气要轻。第 9 小节的收尾只占三拍，正好接回开头的一拍弱起。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "The Rake Hornpipe from SpongeBob SquarePants. The book writes it in G for a D whistle with all closed = 5, with a swing feel; transcribed for personal study only.",
      keyLabel: "G major (all closed = 5)",
      level: "Intermediate",
      why: "A three-part hornpipe in 27 bars. The A section (bars 1–9) opens with the triplet \"5 #4 ♮4\" and then sequences around the 1–3–5 skeleton, closing with the :| repeat at bar 9; the B section (bars 10–18) starts from long low 7 and 5 and drives on the (3DFA arpeggio triplet and octave leaps; the C section (bars 19–27) brings back the A material and ends with the (3gab triplet in the upper register. Triplets are the motive running through the whole tune.",
      tip: "Swing the eighth-note pairs long-short, but keep the three notes of each triplet perfectly even so the swing feel does not drag them out of shape. Leave the triplets as written. The half-note A that opens B is a long roll, the on-beat quarter G in G2 A G is a short roll, and the second of a pair of Gs takes an upper cut. The #4 and ♮4 sit next to each other, so practise the half-hole fingering slowly and check the tuning. Dotted upper notes such as 1̇ 7̇ 1̇ carry a + under the tube, so use a tighter, faster airstream up there. The low 5 is all holes closed: start it gently. The truncated three-beat bar 9 leads straight back into the one-beat pickup. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "(3d^cc | B G D G B G d B | (3gfg (3agf g d B G |" },
      { label: "", abc: "F E F G A B (3cBA | d ^c d e f d c \"^@b\"A | B G D G B G d B |" },
      { label: "", abc: "(3gfg (3agf g d B G | (3Bcd g d c A F G | A G {/A}G F \"^@b\"G2 :|" },
      { label: "B", abc: "~A4 G4 | F2 D2 (3DFA d c | B G {/A}G F !roll!G2 A G |" },
      { label: "", abc: "F2 D2 d ^c e \"^@b\"d | f e d ^c d2 A B | F2 D2 (3DFA d c |" },
      { label: "C", abc: "B G {/A}G F !roll!G2 A G | F2 A d f e ^c e | d4 c2 (3d^cc |" },
      { label: "", abc: "B G D G B G d \"^@b\"B | (3gfg (3agf g d B G | F E F G A B (3cBA |" },
      { label: "", abc: "d ^c d e f d c A | B G D G B G d \"^@b\"B | (3gfg (3agf g d B G |" },
      { label: "", abc: "(3Bcd g d c A F G | A G {/A}G F G2 z2 | (3gab a b g d g z |]" }
    ]
  },
  {
    id: "stonefire",
    title: "Stonefire",
    titleZh: "酒馆小调",
    meter: "3/4",
    unit: "1/8",
    key: "D",
    tempoQ: "1/4=108",
    meterLabel: "3/4",
    quarterBpm: 108,
    beatFactor: 1,
    publicDomain: false,
    zh: {
      credit: "曲名「酒馆小调」，教材未标注作曲者与出处。原谱为 D 调哨笛全按作 1 编写，依教材简谱整理，仅供个人学习。",
      keyLabel: "D 大调（全按作 1）",
      level: "进阶",
      why: "全曲 82 小节，3/4 拍，D 大调但六声色彩很重。开头四小节（第 1–4 小节）由低音 2、6 起句，落到 B 的长音上收住；第 13–16 小节第一次整句爬上高音区（4̇ 3̇ 2̇ 一带），第 45–48 小节又用 6̇ 4̇ 2̇ 把旋律顶到最高；结尾（第 73–82 小节）落回中音区，最后两小节在小字一组的 2（E）上停住。",
      tip: "高音区的 2̇ 3̇ 4̇、6̇ 4̇（第 9–16、45–48 小节）要把气收细、送快，不要用低音的气量硬顶；{67} {34} {23} 这些倚音只占极短时间，指头轻轻带过，落到主音再稳住音准；附点四分音符（第 3 小节的 1·、第 5 小节的 6·、第 33 小节的 2̇·）要真的数满一拍半，整小节的 6 — — 用腹部撑住，句尾别掉音。A 段和 A2 段还没有倚音的终止长音 B 是长滚，全曲最后的 E6 是下落。音后面的逗号是换气：短收这个音的尾巴再吸气，休止够长的地方不再另标。"
    },
    en: {
      credit: "Tune titled “Stonefire”; the tutor gives no composer or source. The score is written for a D whistle with all holes closed = 1, transcribed from the tutor's numbered notation for personal study.",
      keyLabel: "D major (all closed = 1)",
      level: "Intermediate",
      why: "Eighty-two bars of 3/4, in D major with a strong six-note, folk flavour. The opening four bars (bars 1–4) start on the low 2 and 6 and settle on a held B; bars 13–16 are the first full phrase in the upper register (around 4̇ 3̇ 2̇), and bars 45–48 push the melody to its highest point with 6̇ 4̇ 2̇; the last ten bars come back down to the middle register and finish on a held low 2 (E).",
      tip: "In the upper register (bars 9–16 and 45–48) thin the airstream and speed it up instead of pushing the low-register volume; the grace notes {67} {34} {23} should take almost no time — flick the fingers and land cleanly on the main note; count the dotted quarters (1· in bar 3, 6· in bar 5, 2̇· in bar 33) for a full beat and a half, and support the whole-bar 6 — — from the diaphragm so the phrase does not sag at the end. The cadential B6 in A and A2, which has no grace already, is a long roll, and the final E6 is a fall. A comma after a note is a breath: shorten its tail and breathe. A rest that is already long enough is the breath, so it is not marked again."
    },
    lines: [
      { label: "A", abc: "E2 B2 {Bc} B A | B4 B c |" },
      { label: "", abc: "d3 e d c | \"^@b\"~B6 |" },
      { label: "B", abc: "E2 B2 {Bc} B A | B3 E G B |" },
      { label: "", abc: "A3 {FG} G F E | \"^@b\"F6 |" },
      { label: "C", abc: "E2 B2 {Bc} B A | B3 E B c |" },
      { label: "", abc: "d3 e f g | {ef} f e \"^@b\"B4 |" },
      { label: "D", abc: "g f g {fg} g f e | {ef} f e d2 e f |" },
      { label: "", abc: "{ef} e6 | \"^@b\"e6 |" },
      { label: "A2", abc: "E2 B2 {Bc} B A | B4 B c |" },
      { label: "", abc: "d3 e d c | \"^@b\"~B6 |" },
      { label: "B2", abc: "E2 B2 {Bc} B A | B3 B d B |" },
      { label: "", abc: "A3 {FG} G F E | \"^@b\"F6 |" },
      { label: "C2", abc: "E2 B2 {Bc} B A | B3 E B c |" },
      { label: "", abc: "d3 e f g | {ef} f e \"^@b\"B4 |" },
      { label: "D2", abc: "g f g {fg} g f e | {ef} f e d2 e f |" },
      { label: "", abc: "{ef} e6 | \"^@b\"e6 |" },
      { label: "E", abc: "A2 e3 f | d2 B4 |" },
      { label: "", abc: "E2 B2 A G | F E \"^@b\"D4 |" },
      { label: "F", abc: "A2 e3 f | d2 B2 B d |" },
      { label: "", abc: "c3 e d e | c4 z2 |" },
      { label: "E2", abc: "A2 e3 f | d2 B4 |" },
      { label: "", abc: "E2 B2 A G | F E \"^@b\"D4 |" },
      { label: "G", abc: "e f g f g a | b g e g f2 |" },
      { label: "", abc: "f6 | \"^@b\"f6 |" },
      { label: "A3", abc: "E2 B2 {Bc} B A | B4 B c |" },
      { label: "", abc: "d3 e d c | \"^@b\"B6 |" },
      { label: "B3", abc: "E2 B2 {Bc} B A | B3 E G B |" },
      { label: "", abc: "A3 {FG} G F E | \"^@b\"F6 |" },
      { label: "C3", abc: "E2 B2 {Bc} B A | B3 E B c |" },
      { label: "", abc: "d3 e f g | {ef} f e \"^@b\"B4 |" },
      { label: "D3", abc: "g f g {fg} g f e | {ef} f e d2 e f |" },
      { label: "", abc: "{ef} e6 | \"^@b\"e6 |" },
      { label: "H", abc: "z2 z2 e d | e d B4 |" },
      { label: "", abc: "A G F2 G D | B3 {FE} d \"^@b\"D2 |" },
      { label: "I", abc: "B3 D E F | G B e f g2 |" },
      { label: "", abc: "f e d2 e2 | B4 B/2 c/2 B/2 A/2 |" },
      { label: "J", abc: "B4 B/2 c/2 B/2 A/2 | B4 G F |" },
      { label: "", abc: "G4 F E | D4 z2 |" },
      { label: "K", abc: "E F G2 F E | D4 E F |" },
      { label: "", abc: "e3 e d2 | D2 E D \"^@b\"E2 |" },
      { label: "L", abc: "E6 | \"^@f\"E6 |" }
    ]
  }
];
