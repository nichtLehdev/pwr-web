import type { ChoraleSource } from "./types";

/**
 * Melodien für das Choräle-Raten: nur die Oberstimme gemeinfreier Lieder, keine Sätze.
 * Mit `eg` stehen sie im Stammteil des Evangelischen Gesangbuchs; `eg: null` sind
 * Weihnachtslieder ohne EG-Nummer, die im Spiel zuschaltbar sind.
 *
 * Schreibweise von `notes` (gelesen von `parse-melody.ts`): Takte durch `|` getrennt,
 * je Note Tonhöhe + Dauer. Kleinbuchstabe = Oktave 4, Großbuchstabe = Oktave 5,
 * `_` davor = Oktave 3, `r` = Pause. Vorzeichen der Tonart gelten automatisch, dazu
 * `#`, `&` (b) und `=` (Auflösung). Dauer `w h q e s` (Ganze bis Sechzehntel), `.` punktiert,
 * `~` Haltebogen zur nächsten Note, `'` Atemzeichen.
 * `(:` und `:` Wiederholung, `%` Doppelstrich, `[3/4]` Taktwechsel, `{1`/`{2` Klammern,
 * `!fine`, `!finex` (Fine ohne Schlussstrich) und `!dc` (D.C. al Fine).
 */
export const CHORALES: readonly ChoraleSource[] = [
  {
    id: "eg-1",
    eg: 1,
    title: "Macht hoch die Tür",
    source: "Halle 1704",
    key: "Eb",
    time: "6/4",
    aliases: ["Macht hoch die Tür, die Tor macht weit"],
    notes:
      "gq | bh aq gh fq | eq fq gq fh' bq | ah aq gh gq | fq eq fq eh' gq | fh fq gq a=q bq | bq Cq a=q bh' fq | gh fq gq a=q bq | bq Cq a=q bh' bq | Ch bq Ch bq | Cq bq aq gh' bq | Ch bq Ch bq | Cq bq aq gh' bq | eh eq ah gq | fh.~ fh' bq | ah gq fq eq fq | eh.~ eh",
  },
  {
    id: "eg-3",
    eg: 3,
    title: "Gott, heilger Schöpfer aller Stern",
    source: "Kempten um 1000",
    key: "Eb",
    time: "3/2",
    notes:
      "gq | eq gq bq bq Cq aq | [3/4] bh' bq | [3/2] Cq aq bq aq gq fq | [2/2] gh rq bq | [3/2] aq fq gq aq gq fq | [3/4] eh' eq | [4/2] gq aq bq aq gq fq gh % | gq aq gq fq gw",
  },
  {
    id: "eg-4",
    eg: 4,
    title: "Nun komm, der Heiden Heiland",
    source: "Einsiedeln 12. Jh., Martin Luther 1524",
    key: "F",
    time: "4/4",
    notes:
      "gq gq fq bq | ae ge aq gh' | gq bq Cq. be | Cq Dq bh' | bq Cq Dq bq | Cq be ae gh' | gq gq fq bq | ae ge aq gh",
  },
  {
    id: "eg-5",
    eg: 5,
    title: "Gottes Sohn ist kommen",
    source: "Hohenfurt 1410",
    key: "Eb",
    time: "2/2",
    notes:
      "eq eq gq aq | bh bh' | Cq Dq Eq bq | gq a=q bh' | aq fq gq aq | gq fq eh' | dq eq fq gq | fq eq dq cq | _bw' | eq eq gq eq | bq Cq bh' | eq fq gq aq | gh fh | ew",
  },
  {
    id: "eg-7",
    eg: 7,
    title: "O Heiland, reiß die Himmel auf",
    source: "Köln 1638; Augsburg 1666",
    key: "C",
    time: "6/4",
    notes:
      "dq fh gq | ah dq fq eh | dh.' aq aq bq | Ch fq aq gh | fh.' Cq Cq Cq | Ch aq Dh Dq | Ch.' aq aq gq | ah fq gq eh | dh",
  },
  {
    id: "eg-8",
    eg: 8,
    title: "Es kommt ein Schiff, geladen",
    source: "Köln 1608",
    key: "C",
    time: "6/4",
    notes:
      "dq | dh dq eh eq | fq gq aq ah' aq | gh gq dh eq | [4/4] fh rq fq | aq Cq Dq Dq | Ce b&e ae ge fq' gq | aq gq fq eq | dw",
  },
  {
    id: "eg-9",
    eg: 9,
    title: "Nun jauchzet, all ihr Frommen",
    source: "Johann Crüger 1640",
    key: "F",
    time: "2/2",
    notes:
      "Cq | Dq. Ce bq aq | gh gq' aq | bq aq gq. ae | fh rq : | aq | aq aq gq fq | eh rq aq | aq. ge aq b=q | Ch aq' fq | aq. ge aq b=q | Ch aq' aq | gq fq fq eq | fh.",
  },
  {
    id: "eg-10",
    eg: 10,
    title: "Mit Ernst, o Menschenkinder",
    source: "Lyon 1557",
    key: "F",
    time: "4/4",
    aliases: ["Von Gott will ich nicht lassen"],
    sameMelody: [
      {
        eg: 365,
        title: "Von Gott will ich nicht lassen",
      },
    ],
    notes:
      "gq | gq aq bq gq | ah fq' fq | gq gq aq aq | dh rq : | Dq | Cq bq bq aq | bh rq aq | bq Cq Dq bq | Ch aq' aq | bq aq gq gq | ah fq' eq | dq gq gq f#q | gh.",
  },
  {
    id: "eg-11",
    eg: 11,
    title: "Wie soll ich dich empfangen",
    source: "Johann Crüger 1653",
    key: "D",
    time: "4/4",
    notes:
      "dq | fq gq aq aq | gh fq' gq | fq dq eq eq | dh rq : | aq | Dh Ch | bq aq aq g#q | ah rq fq | aq aq gq fq | eh rq fq | dq dq eq fq | gh fq' aq | gq fq eq eq | dh.",
  },
  {
    id: "eg-12",
    eg: 12,
    title: "Gott sei Dank durch alle Welt",
    source: "Frankfurt/Main 1659, Halle 1704, bei Johann Georg Stötzel 1744",
    key: "C",
    time: "4/4",
    notes:
      "cq ee fe | gq gq aq bq | Ch' bq Dq | ge ae bq aq aq | gh' gq Ce be | aq gq fq eq | dh' gq cq | fq eq dq dq | ch",
  },
  {
    id: "eg-13",
    eg: 13,
    title: "Tochter Zion, freue dich",
    source: "Georg Friedrich Händel 1747",
    key: "Eb",
    time: "2/2",
    aliases: ["Siegesmarsch"],
    notes:
      "bh gq. ae | bh eh | fe ge ae be aq gq | fw' | ge ae be Ce bq bq | Eh bh | aq gq fq. ee | ew !fine | ge fe ge ae gq gq | fh eh | aq gq fq eq | dw' | ee de ee fe eq eq | Ch a=h | bq Ce be a=q. be | bw !dc",
  },
  {
    id: "eg-14",
    eg: 14,
    title: "Dein König kommt in niedern Hüllen",
    source: "Johannes Zahn 1853",
    key: "F",
    time: "4/2",
    notes:
      "ch | fh gh aq Cq bq aq | gh fh rh gh | gh ah gq eq fq eq | dh ch rh ch | fq gq aq Dq Ch b=h | Cw rh Ch | fh gh aq Cq bq aq | gh fh rh gh | gh ah gq eq fq eq | dh ch rh ch | fh gh aq. be Cq Dq | Cq be ae gq gq fh",
  },
  {
    id: "eg-19",
    eg: 19,
    title: "O komm, o komm, du Morgenstern",
    source: "Frankreich 15. Jh., bei Helmore 1856",
    key: "G",
    time: "2/2",
    aliases: ["Veni, veni, Emmanuel", "O komm, o komm, Emmanuel"],
    notes:
      "eq | gq bq bq bq | aq Cq bq aq | gh.' aq | bq gq eq gq | aq fq eq dq | eh rq aq | aq eq eq fq | gh fq eq | dh.' gq | aq bq bq bq | aq Cq bq aq | gh rq Dq | Dh. bq | bh. bq | aq Cq bq aq | gh rq aq | bq gq eq gq | aq fq eq dq | eh.",
  },
  {
    id: "eg-23",
    eg: 23,
    title: "Gelobet seist du, Jesu Christ",
    source: "Medingen um 1460, Wittenberg 1524",
    key: "Bb",
    time: "4/4",
    notes:
      "fe fq fq | gq fq bq Cq | bh' aq Cq | Dq Cq bq gq | fq re fe bq aq | Cq gq fq dq | cq re ce gq gq | gq aq bq gq | fq gq' ee fe gq | fq.",
  },
  {
    id: "eg-24",
    eg: 24,
    title: "Vom Himmel hoch, da komm ich her",
    source: "Martin Luther 1539",
    key: "C",
    time: "4/4",
    sameMelody: [
      {
        eg: 42,
        title: "Dies ist der Tag, den Gott gemacht",
      },
    ],
    notes:
      "Ce bq aq | bq gq aq bq | Cq re Ce Cq gq | gq eq gq fq | eq re ee aq aq | gq bq Cq aq | gq re Ce bq aq | gq gq fe ee dq | cq.",
  },
  {
    id: "eg-25",
    eg: 25,
    title: "Vom Himmel kam der Engel Schar",
    source: "15. Jh., geistlich Wittenberg 1535",
    key: "F",
    time: "4/4",
    notes:
      "fe Cq Cq | Dq Cq aq be ge | aq re fe Cq Cq | Cq ae be Ce ae gq | fq re fe fq gq | aq aq fq gq | aq re fe Cq Cq | Cq ae be Ce ae gq | fq.",
  },
  {
    id: "eg-26",
    eg: 26,
    title: "Ehre sei Gott in der Höhe",
    source: "Ludwig Ernst Gebhardi um 1830",
    key: "Bb",
    time: "2/2",
    notes:
      "fh gq aq | bh aq bq | Ch fh | Dh rh | Eh Dq Cq | Dh Cq bq | bh ah | bh' bq gq | fh fq fq | _bh cq dq | eh fh | _bh' bh~ | bq aq bq Cq | bh fh | gh fh | fh rh :",
  },
  {
    id: "eg-27",
    eg: 27,
    title: "Lobt Gott, ihr Christen alle gleich",
    source: "Nikolaus Herman 1554",
    key: "F",
    time: "2/2",
    sameMelody: [
      {
        eg: 73,
        title: "Auf, Seele, auf und säume nicht",
      },
    ],
    notes:
      "fq | Cq Cq Cq Cq | Dq Ce be aq' aq | bq Cq Dq Dq | Ch rq Cq | Cq Cq Cq aq | Cq be ae gq' Cq | aq ge fe gq gq | fh' ah | Cq be ae gq gq | fh.",
  },
  {
    id: "eg-29",
    eg: 29,
    title: "Den die Hirten lobeten sehre",
    source: "Hohenfurt um 1450, Prag 1541, bei Valentin Triller 1555",
    key: "F",
    time: "6/4",
    aliases: ["Quem pastores laudavere"],
    notes:
      "fh aq Ch aq | bq Cq Dq Cq gh' | aq bq Cq bq aq gq | fh dq eq ch' | ah bq Ch Dq | Ch gq aq fh' | bh bq aq gq fq | fq dq eq fh. % | fq fq aq Cq bq aq | bq Cq Dq Ch' aq | Cq gq aq fh' aq | gq eq fq dh gq | gh aq fh.' | fq fq aq Cq bq aq | bq Cq Dq Ch' aq | Cq gq aq fh' aq | gq eq fq dh gq | gh aq fh.' | eh fq gh fq | gq aq fq fh' gq | aq gq aq fq eq fq | dh. dh' dq | fh aq Ch fq | fq eq fq dh gq | gh aq fh. % | Ch aq fh aq | Ch Dq Ch aq | Ch Dq Ch.' | fh gq ah bq | Ch bq ah bq | gh gq fh.",
  },
  {
    id: "eg-30",
    eg: 30,
    title: "Es ist ein Ros entsprungen",
    source: "16. Jh., Köln 1599",
    key: "F",
    time: "2/2",
    aliases: ["Es ist ein Ros"],
    notes:
      "Ch | Cq Cq Dq Cq | Ch ah' | bh aq gq~ | gq fh eq | fh : | rq aq | gq eq fq dq | ch rq Cq | Cq Cq Dq Cq | Ch ah' | bh aq gq~ | gq fh eq | fw",
  },
  {
    id: "eg-32",
    eg: 32,
    title: "Zu Bethlehem geboren",
    source: "Paris 1599; geistlich Köln 1638",
    key: "F",
    time: "4/4",
    notes:
      "cq | fq. ge aq gq | fh eq fq | gq fe ge aq gq | fh rq Cq | Cq aq bq Cq | Dh bq bq | aq bq Cq be ae | gh. rq | Ch gh | ah gq aq | Cq fe ge aq gq | fh.",
  },
  {
    id: "eg-33",
    eg: 33,
    title: "Brich an, du schönes Morgenlicht",
    source: "Johann Schop 1641, bei Wolfgang Carl Briegel 1687",
    key: "D",
    time: "6/4",
    notes:
      "dq dq eq fq. ge aq | ah g#q ah' fq | gh fq eh dq | dh cq dh. : | eq eq fq gh gq | fq. ee fq eh.' | fq fq fq gq. ae bq | bh a#q bh' Cq | Dh fq gh fq | eh. eh' aq | bh aq gh fq | eh. dh.",
  },
  {
    id: "eg-34",
    eg: 34,
    title: "Freuet euch, ihr Christen alle",
    source: "Andreas Hammerschmidt 1646",
    key: "F",
    time: "6/4",
    notes:
      "ah aq | Dh Cq bh fq | gh aq fh fq | gh aq bq aq aq | gh rq ah aq | Dh Cq bh fq | gh aq gh gq | ah b=q Cq b=q b=q | ah rq ah aq | Dh Cq bh fq | gh aq fh fq | bh aq Dq Dq C#q | Dh rq % | [4/4] aq aq gq fq | eq eq dq dq' | fq gq aq aq | gq gq fh' | eq fq gq fq | eq eq dh' | aq aq bq bq | gq gq aq aq' | fq fq bq bq | aq aq gh' | eq fq gq fq | eq eq dh' | Dq Dq Cq Cq | b=q b=q aq aq' | aq aq bq aq | gq gq fq fq' | fq fq bq bq | gq gq Cq Cq' | aq aq Dq Dq | C#q C#q Dq Dq",
  },
  {
    id: "eg-35",
    eg: 35,
    title: "Nun singet und seid froh",
    source: "Wittenberg 1529 (In dulci jubilo)",
    key: "F",
    time: "6/4",
    aliases: ["In dulci jubilo"],
    notes:
      "fq | fh fq ah bq | Ch Dq Ch' Cq | fh fq ah bq | Ch Dq Ch rq | Ch Dq Ch bq | ah. fh' fq | gh gq ah gq | fh gq ah' aq | Ch Dq Ch bq | ah. fh' fq | gh gq ah gq | fh gq ah rq | dh dq eh eq | fh. Ch rq | ah aq gh gq | fh.~ fh",
  },
  {
    id: "eg-36",
    eg: 36,
    title: "Fröhlich soll mein Herze springen",
    source: "Johann Crüger 1653",
    key: "D",
    time: "2/2",
    notes:
      "dh eh | [3/2] fh. aq gq fq | [2/2] eh dh' | gq fq eh | fq g#q ah' | gq aq bq eq | fh eh' | ah fh | gq aq bq bq | a#h bh' | Cq Cq Dh | aq gq fh' | bq aq gq fq | eh dh",
  },
  {
    id: "eg-37",
    eg: 37,
    title: "Ich steh an deiner Krippen hier",
    source: "Johann Sebastian Bach 1736",
    key: "C",
    time: "4/4",
    notes:
      "eq | aq bq Cq aq | gq. fe eq' gq | cq. _be cq dq | eh eq : | gq | Cq gq aq gq | fq. ge eq' gq | Cq gq aq gq | fq. ge eq' eq | f#q g#q ae Ce be ae | g#h aq",
  },
  {
    id: "eg-38",
    eg: 38,
    title: "Wunderbarer Gnadenthron",
    source: "15. Jh., Böhmische Brüder 1544, Frankfurt/Main 1589",
    key: "D",
    time: "6/4",
    sameMelody: [
      {
        eg: 248,
        title: "Treuer Wächter Israel",
      },
    ],
    notes:
      "eh gq fh eq | dh eq fh.' | fh gq ah bq | gq fh eh rq | fh gq ah fq | eh eq dh.' | ah bq Ch Cq | bh a#q bh rq | bh bq ah fq | gh eq fh.' | bh bq ah fq | gh eq fh.' | fh gq ah bq | gq fh eh.",
  },
  {
    id: "eg-39",
    eg: 39,
    title: "Kommt und lasst uns Christus ehren",
    source: "15. Jh., bei Valentin Triller 1555",
    key: "F",
    time: "6/4",
    aliases: ["Hört, es singt und klingt mit Schalle"],
    notes:
      "fh aq Ch aq | bq Cq Dq Cq gh' | aq bq Cq bq aq gq | fh dq eq ch' | ah bq Ch Dq | Ch gq aq fh' | bh bq aq gq fq | fq dq eq fh.",
  },
  {
    id: "eg-40",
    eg: 40,
    title: "Dies ist die Nacht, da mir erschienen",
    source: "Langenöls 1742, bei Johann Balthasar Reimann 1747",
    key: "G",
    time: "4/4",
    notes:
      "gq | gq dq ee fe gq | aq bq ah | gq' aq bq C#q | Dq gq fq eq | dh. : | aq | bq gq Cq aq | Dq Ce be aq' dq | eq fq gq aq | bq aq gq",
  },
  {
    id: "eg-43",
    eg: 43,
    title: "Ihr Kinderlein, kommet",
    source: "Johann Abraham Peter Schulz 1794",
    key: "D",
    time: "2/4",
    notes:
      "ae | aq fe ae | aq fe ae | gq ee ge | fq re : | fe | eq ee ee | gq ge ge | fq fe fe | bq re be | aq ae ae | Dq ae fe | gq ee ce | dq.",
  },
  {
    id: "eg-44",
    eg: 44,
    title: "O du fröhliche",
    source: "Sizilien vor 1788",
    key: "D",
    time: "4/4",
    aliases: ["O sanctissima"],
    notes:
      "ah bh | aq. ge fq gq | ah bh | aq. ge fq gq' | ah ah | bh Cq Dq | Ch bh | aw' | eq. fe eq fq | gq. ae gh' | fq. ge fq gq | aq. be ah' | Dq Cq bq aq | Dq bq aq gq | fh eh | dw",
  },
  {
    id: "eg-45",
    eg: 45,
    title: "Herbei, o ihr Gläub'gen",
    source: "John Reading (?) (vor 1681) 1782",
    key: "G",
    time: "2/4",
    aliases: [
      "Adeste fideles",
      "Nun freut euch, ihr Christen",
      "O come, all ye faithful",
    ],
    notes:
      "ge | gq de ge | aq dq | be ae be Ce | bq ae' ge | gq fe ee | fe ge ae be | fq ee. ds | dq rq | Dq Ce be | Cq bq | ae be ge ae | fe ee de' ge | ge fe ge ae | gq de be | be ae be Ce | bq ae' be | Ce be ae ge | fq ge Ce | bq ae. gs | gq.",
  },
  {
    id: "eg-46",
    eg: 46,
    title: "Stille Nacht, heilige Nacht",
    source: "Franz Xaver Gruber 1818",
    key: "Bb",
    time: "6/8",
    aliases: ["Stille Nacht"],
    notes:
      "fe. gs fe dq. | fe. gs fe dq.' | Cq Ce aq. | bq be fq.' | gq ge be. as ge | fe. gs fe dq.' | gq ge be. as ge | fe. gs fe dq.' | Cq Ce Ee. Cs ae | bq. Dq.' | be. fs de fe. es ce | _bh.",
  },
  {
    id: "eg-47",
    eg: 47,
    title: "Freu dich, Erd und Sternenzelt",
    source: "Böhmen 15. Jh., Leitmeritz 1844",
    key: "F",
    time: "2/4",
    notes:
      "fe ge ae be | Ce Ce Cq | be Ce Dq | Ch' | Ce Ce be be | ae ae gq | ae be gq | fh' | ae ge ae be | Cq gq | ae ge ae be | Cq gq' | aq Dq | Ce ae gq | fh",
  },
  {
    id: "eg-48",
    eg: 48,
    title: "Kommet, ihr Hirten",
    source: "Olmütz 1847",
    key: "F",
    time: "3/4",
    notes:
      "Cq Ce ae De be | Cq Ce ae De be | Cq ae Ce ge ae | fh. : | fq ae fe ae Ce | fq ae fe ge ce' | fq ae fe ae Ce | fq ae fe ge ce' | Cq ae Ce ge ae | fh.",
  },
  {
    id: "eg-49",
    eg: 49,
    title: "Der Heiland ist geboren",
    source: "Innsbruck 1881/1883",
    key: "Eb",
    time: "6/4",
    notes:
      "eq | eq _bq gq eq _bq gq | eq Eq De Ce bh' bq | aq fq aq gq eq gq | fh.~ fq rq : | bq | bq fq bq bq gq bq | bq aq gq fh' bq | bq fq bq bq gq bq | bq aq gq fh' eq | eq _bq gq eq _bq gq | eq Eq De Ce bh' bq | aq fq bq gq eq be Ce | bq aq fq eh",
  },
  {
    id: "eg-53",
    eg: 53,
    title: "Als die Welt verloren",
    source: "Polen vor 1853",
    key: "D",
    time: "4/4",
    notes:
      "aq. fe Dq. be | bh ah' | fq fq gq. ee | eh dh : | eq ee fe gq eq | fq fe ge aq fq' | eq ee fe gq eq | fq fe ge aq fq' | aq. ae ah | bq. be bh | Cq. Ce Ch' | Dq aq bq gq | fh eh | dw",
  },
  {
    id: "eg-54",
    eg: 54,
    title: "Hört, der Engel helle Lieder",
    source: "Frankreich 18. Jh.",
    key: "F",
    time: "4/4",
    aliases: [
      "Engel auf den Feldern singen",
      "Les anges dans nos campagnes",
      "Gloria in excelsis Deo",
    ],
    notes:
      "aq aq aq ae Ce | Cq. be aq fq' | aq ae ge aq ae Ce | Cq. be ah : | (: Ch De Ce be ae | bh Ce be ae ge | ah be ae ge fe | gq. ce ch' | fq gq aq bq | {1 ah gh : | {2 ah gh | fw",
  },
  {
    id: "eg-69",
    eg: 69,
    title: "Der Morgenstern ist aufgedrungen",
    source: "geistlich bei Daniel Rumpius 1587",
    key: "F",
    time: "4/4",
    notes:
      "Cq | Cq aq fq gq | ae be Ch aq | bh ah | rq Cq Ch | aq gh fq | bq gq Ch | ah rq aq | ae ae ae be Cq Cq | Cq be ae gh | fq ee de ch | rq cq fq fq | gq gq ae be Cq~ | Cq aq aq ge fe | ah gh | fh.",
  },
  {
    id: "eg-70",
    eg: 70,
    title: "Wie schön leuchtet der Morgenstern",
    source: "Philipp Nicolai 1599",
    key: "D",
    time: "4/2",
    aliases: ["Wie schön leuchtet"],
    sameMelody: [
      {
        eg: 130,
        title: "O Heilger Geist, kehr bei uns ein",
      },
    ],
    notes:
      "dh | ah fh dh ah | [3/2] bq bq ah rq aq | bq Cq Dh Ch | bq bq ah rq aq | bh aq gh fq | [4/2] eh dh rh dh | ah fh dh ah | [3/2] bq bq ah rq aq | bq Cq Dh Ch | bq bq ah rq aq | bh aq gh fq | eh dh rh | [4/2] ah fh ah fh' | fq fq eq eq fq fq eq eq | fq fq eq dq' Dh ah | bh ah gq fq eh | dw",
  },
  {
    id: "eg-85",
    eg: 85,
    title: "O Haupt voll Blut und Wunden",
    source: "Hans Leo Haßler 1601",
    key: "C",
    time: "4/4",
    sameMelody: [
      {
        eg: 529,
        title: "Ich bin ein Gast auf Erden",
      },
      {
        eg: 531,
        title: "Noch kann ich es nicht fassen",
      },
    ],
    notes:
      "eq | aq gq fq eq | dh eq' bq | Cq Cq bq bq | ah rq : | Cq | bq gq aq bq | Ch Cq' gq | aq gq aq fq | eh rq Cq | bq Dq Cq bq | ah bq' eq | fq eq dq dq | eh.",
  },
  {
    id: "eg-103",
    eg: 103,
    title: "Gelobt sei Gott im höchsten Thron",
    source: "Melchior Vulpius 1609",
    key: "C",
    time: "6/4",
    notes:
      "Cq bq aq | gh gq ah bq | Ch rq Cq Cq Dq | gh Cq bq ah | gh rq gq eq aq | gh fq eq dh | ch rq Cq Cq bq | Cq. be aq' gq gq f#q | gq. fe eq' dq cq _bq | ch.",
  },
  {
    id: "eg-147",
    eg: 147,
    title: "Wachet auf, ruft uns die Stimme",
    source: "Philipp Nicolai 1599",
    key: "C",
    time: "4/2",
    aliases: ["Wachet auf"],
    sameMelody: [
      {
        eg: 164,
        title: "Jesu, stärke deine Kinder",
      },
      {
        eg: 220,
        title: "Herr, du wollest uns bereiten",
      },
      {
        eg: 256,
        title: "Einer ist's, an dem wir hangen",
      },
      {
        eg: 258,
        title: "Zieht in Frieden eure Pfade",
      },
    ],
    notes:
      "ch eh gh. gq | gq gq aq gq ah gh | rq gq Cq gq Cq Eq Dq Eq | Dh gh rq gq Cq gq | aq eq fq dq {1 ch rh : | {2 ch rq gq | [3/2] gh. fq eq dq | [4/2] ch rq gq gh. fq | eq dq ch' dq eq fh | eh' gh aq bq Ch | Cq Eq Dh Ch' gh | Cq gq aq eq fq dq ch",
  },
  {
    id: "eg-316",
    eg: 316,
    title: "Lobe den Herren, den mächtigen König der Ehren",
    source: "17. Jh., Halle 1741",
    key: "F",
    time: "9/4",
    aliases: ["Lobe den Herren"],
    sameMelody: [
      {
        eg: 317,
        title: "Lobe den Herren, den mächtigen König der Ehren",
      },
    ],
    notes:
      "fq fq Cq | aq. ge fq eq dq cq dq eq fq | gh. fh. : | Cq Cq Cq | Dh.' aq bq Cq Cq. be aq | gh.' cq dq eq fq gq aq | gh. fh.",
  },
  {
    id: "eg-321",
    eg: 321,
    title: "Nun danket alle Gott",
    source: "Martin Rinckart 1636",
    key: "Eb",
    time: "2/2",
    sameMelody: [
      {
        eg: 139,
        title: "Gelobet sei der Herr, mein Gott, mein Licht, mein Leben",
      },
    ],
    notes:
      "bh | bq. be Cq Cq | bh rq gq | aq gq fq gq | fh eh : | fh | fq. fe gq gq | fh rq fq | gq bq bq a=q | bh rq bq | Cq bq aq gq | ah' gh | fq eq eq dq | eh",
  },
  {
    id: "eg-331",
    eg: 331,
    title: "Großer Gott, wir loben dich",
    source: "Lüneburg 1668, Wien um 1776",
    key: "F",
    time: "3/4",
    aliases: ["Te Deum"],
    notes:
      "fh fq | fq eq fq | gq aq gq | fh rq | ah aq | aq gq fq | Cq bq aq | aq gq rq : | gh aq | bh gq | ah bq | Ch rq | Dh Dq | Cq bq aq | bq aq gq | fh.",
  },
  {
    id: "eg-362",
    eg: 362,
    title: "Ein feste Burg ist unser Gott",
    source: "Martin Luther 1529",
    key: "C",
    time: "4/4",
    aliases: ["Ein feste Burg"],
    notes:
      "Cq | Cq Cq gq bq | Ce be aq gh | rq Cq bq aq | gq aq fe ee dq | ch rq : | cq | [3/4] gq ae ge f#q | gh' cq | gq aq bq | Ch' bq | Cq bq aq | [4/4] gh rq aq | aq gq aq fq | eh rq Cq | bq aq gq aq | fe ee dq ch",
  },
  {
    id: "eg-482",
    eg: 482,
    title: "Der Mond ist aufgegangen",
    source: "Johann Abraham Peter Schulz 1790",
    key: "F",
    time: "4/4",
    notes:
      "fq | gq fq bq aq | gh fq' aq | aq aq Dq Cq | bh aq' aq | aq aq bq aq | gh rq fq | gq fq bq aq | gh fq' aq | aq aq Dq Cq | bh aq' aq | aq aq bq aq | gq gq fq",
  },
  {
    id: "eg-503",
    eg: 503,
    title: "Geh aus, mein Herz, und suche Freud",
    source: "August Harder vor 1813",
    key: "D",
    time: "4/4",
    aliases: ["Geh aus, mein Herz"],
    notes:
      "aq | aq. ge fq fq | fe ge fe ee dq' aq | Dq Ce be aq fq | ee fe ge ae fq' fq | eq. ae Ce be ae g#e | bh aq' _aq | gq. fe eq eq | ae be ae ge fq' _aq | gq. fe eq eq | ae be ae ge fq' fe ge | aq fe ge aq fe ge | ah fq' aq | Dq. be ae ge fe ee | eh dq",
  },
  {
    id: "eg-516",
    eg: 516,
    title: "Christus, der ist mein Leben",
    source: "bei Melchior Vulpius 1609",
    key: "D",
    time: "4/4",
    sameMelody: [
      {
        eg: 207,
        title: "Nun schreib ins Buch des Lebens",
      },
      {
        eg: 347,
        title: "Ach bleib mit deiner Gnade",
      },
    ],
    notes:
      "dh | fq eq fq gq | ah fq' bq | aq gq fq eq | fh.' aq | bq bq Cq Dq | bh aq' fq | eq dq dq cq | dh",
  },
  {
    id: "wh-5",
    eg: null,
    title: "Es ist für uns eine Zeit angekommen",
    source: "Sterndreherlied aus der Schweiz",
    key: "F",
    time: "4/4",
    notes:
      "re fe fe ge | aq ae ge aq ae ge | aq ae ge aq bq | Cq De Ce Cq. be | ah : | Cq Cq | Dq. Ce be ae be De | Ch' aq. Ce | gh' aq. Ce | gh' aq bq | Cq De Ce Cq. be | ah",
  },
  {
    id: "wh-7",
    eg: null,
    title: "Freue dich, Welt",
    source: "Georg Friedrich Händel (1685–1759)",
    key: "Eb",
    time: "2/2",
    aliases: ["Joy to the world"],
    notes:
      "Eh Dq. Ce | bh. aq | gh fh | eh.' bq | Ch. Cq | Dh. Dq | Eh.' Eq | Eq Dq Cq bq | bq. ae gq Eq | Eq Dq Cq bq | bq. ae gq' gq | gq gq gq ge ae | bh. ae ge | fq fq fq fe ge | ah.' ge fe | eq Eh Cq | bq. ae gq aq | gh fh | ew",
  },
  {
    id: "wh-8",
    eg: null,
    title: "Freut euch, ihr lieben Christen",
    source: "Magdeburger Gesangbuch 1540, bei Leonhart Schröter",
    key: "F",
    time: "2/2",
    notes:
      "fh | fq fq gq aq | bh aq aq | gq fq fq eq | fh rq fq | fq fq gq aq | bh aq aq | gq fq gq gq | ah rq aq | Cq Cq Cq b=q | Ch Cq' Cq | b=q Cq Cq b=q | Ch rq Cq | Cq Cq bq bq | ah gq gq | aq bq Cq. be | aq bq gh | fh rq Cq | Cq Cq bq bq | ah gq gq | aq bq Cq. be | aq bq gh | fw~ | fw~ | fw",
  },
  {
    id: "wh-11",
    eg: null,
    title: "Go, tell it on the mountains",
    source: "Afro-amerikanisches Spiritual, 19. Jh.",
    key: "F",
    time: "4/4",
    aliases: ["Go tell it on the mountain", "Komm, sag es allen weiter"],
    notes:
      "ah ae ge fe de | ch fh | ee gq fe gq fq | ae ge fq de cq. | ah ae ge fe de | ch fq bq | ae aq. ge fe gq | fh.' fq !finex | aq Cq Cq. De | Cq ah fq | gq gq fq gq | ah.' fq | aq Cq Cq. De | Cq ah fq | gq gq fq dq | cw !dc",
  },
  {
    id: "wh-13",
    eg: null,
    title: "Hark! the herald-angels sing",
    source: "Felix Mendelssohn Bartholdy (1809–1847)",
    key: "F",
    time: "4/4",
    aliases: ["Hört, die Engelsboten singen"],
    notes:
      "cq fq fq. ee | fq aq aq gq | Cq Cq Cq. be | aq gq ah' | cq fq fq. ee | fq aq aq gq | Cq gq gq. ee | eq dq ch' | Cq Cq Cq fq | bq aq aq gq | Cq Cq Cq fq | bq aq aq gq' | Dq Dq Dq Cq | bq aq bh | gq ae be Cq. fe | fq gq ah | Dq Dq Dq Cq | bq aq bh | gq ae be Cq. fe | fq gq fh",
  },
  {
    id: "wh-17",
    eg: null,
    title: "Jetzt fangen wir zum Singen an",
    source: "aus Salzburg",
    key: "Eb",
    time: "3/4",
    notes:
      "_bq | ee fe gq eq | Ce Ce bh | bq gq fq | eh' _bq | ee fe gq eq | Ce Ce bh | Eq bq aq | gh' bq | be ge bq Eq | ge be eq fq | ge ae bq gq | fh' _bq | ee fe gq eq | Ce Ce bh | bq gq fq | eh",
  },
  {
    id: "wh-31",
    eg: null,
    title: "Vom Himmel hoch, o Engel, kommt",
    source: "Paderborn 1616 / Köln 1623",
    key: "F",
    time: "6/4",
    notes:
      "aq | aq gq fq Ch aq | fq gq aq fh.' | Ch. ah. | Ch. ah.' | fq gq aq Cq bq aq | fh eq fh' Cq | Ch bq ah Dq | Cq bq aq gh' Cq | gq aq bq Ch fq | fh eq fh' bq | bq aq gq aq bq Cq | ah gq fh",
  },
  {
    id: "wh-37",
    eg: null,
    title: "Alle Jahre wieder",
    source: "Friedrich Silcher (1789–1860)",
    key: "Eb",
    time: "4/4",
    notes:
      "bq. Ce bq aq | gh fh | eq fe ge aq gq | fw | gq bq Cq bq | Eh Dq Cq | bq ae ge aq bq | gw",
  },
  {
    id: "wh-38",
    eg: null,
    title: "Als ich bei meinen Schafen wacht'",
    source: "Köln 1623",
    key: "Bb",
    time: "4/4",
    notes:
      "bq ae ge fq. fe | gq aq bh' | bq ae ge fq. fe | gq aq bh' | bh aq aq | gh' aq aq | gh' bq Cq | Dh' bq Cq | Dh' Dq Ce be | aq gq aq f#q | gh' Dq Ce be | aq gq aq f#q | gw",
  },
  {
    id: "wh-39",
    eg: null,
    title: "Am Weihnachtsbaume",
    source: "Volksweise",
    key: "Eb",
    time: "3/4",
    notes:
      "ee ee ge | bq ge be Ee Ce | bq ge be Ce be | aq fq be be | gq re ge ge be | aq fe ae ae Ce | bq ge ge ge be | aq fq be be | gq.",
  },
  {
    id: "wh-40",
    eg: null,
    title: "Andachtsjodler",
    source: "aus Südtirol, Sterzing um 1830",
    key: "Eb",
    time: "4/8",
    notes:
      "gq ge be | fh | aq ae Ce | gh' | bq bq | Eq. Ds Cs | be ae fe ae | gh",
  },
  {
    id: "wh-41",
    eg: null,
    title: "Auf Heu und auf Stroh",
    source: "James Murray (1841–1905)",
    key: "F",
    time: "3/4",
    notes:
      "Cq | Cq. be aq | aq gq fq | fq eq dq | ch' cq | cq. de cq | cq gq eq | dq cq fq | ah' Cq | Cq. be aq | aq gq fq | fq eq dq | ch' cq | bq. ae gq | aq gq fq | gq dq eq | fh",
  },
  {
    id: "wh-42",
    eg: null,
    title: "Der Christbaum ist der schönste Baum",
    source: "Georg Eisenbach 1842",
    key: "F",
    time: "4/4",
    notes:
      "cq | fq cq bq gq | Cq. be aq' gq | fq cq bq aq | aq gq rq Cq | Cq aq Dq. Ce | Ce be be ae bq' gq | bq gq Cq. be | be ae ae ge aq' cq | dq eq fq gq | ah fq eq | fq gq aq bq | Ch aq Dq | Ch bh | ah.",
  },
  {
    id: "wh-43",
    eg: null,
    title: "Es wird scho glei dumpa",
    source: "Volkslied aus Tirol",
    key: "Ab",
    time: "3/4",
    notes:
      "eq | aq aq bq | Ce Ee Eq. De | Cq Cq bq | ah : | Eq | Eq Cq Eq | Ee De bq. be | Cq aq Cq | bh' eq | aq aq bq | Ce Ee Eq. De | Cq Cq bq | ah' De ge | ah be ee | ah' ae Ce | Eq Ce ae be ee | ah",
  },
  {
    id: "wh-44",
    eg: null,
    title: "Fröhliche Weihnacht überall",
    source: "aus England, 19. Jh.",
    key: "F",
    time: "4/4",
    aliases: ["Fröhliche Weihnacht"],
    notes:
      "Ce be ae be Cq aq | fq gq ah | ae ge fe ge aq fq | cq eq fh | gq Cq Ch | aq Cq Ch | gq Dq Cq aq | Cq be ae gh | Ce be ae be Cq aq | fq gq ah | ae ge fe ge aq fq | cq eq fh !fine | gq. ae bq gq | aq bq Ch | Dq Cq bq aq | bw | gq. ae bq gq | aq bq Ch | cq aq aq gq | fw !dc",
  },
  {
    id: "wh-45",
    eg: null,
    title: "Joseph, lieber Joseph mein",
    source: "14. Jh. (Resonet in laudibus), Wittenberg 1544",
    key: "F",
    time: "3/4",
    aliases: ["Resonet in laudibus"],
    notes:
      "Ch aq | fh aq | Cq aq Dq | Ch.' | Ch aq | fq fq aq | Cq aq Dq | Ch.' | bh bq | bh Cq | bh aq | gh aq | Ch aq | fh aq | gh fq | gh aq | fq. es ds eq | fh. % | (: Ch. | ah.' | Ch. | ah.' | [4/4] fq. fe gq gq | aq bq Ch' | aq. fe gq gq | aq bq Ch' | fe ge ae be Cq aq | ae be Ce De Cq aq | fe ge ae be Cq aq | gq fq fq eq | [3/4] fh. : | fh gq | ah bq | ah gq | ah.' | fh gq | ah bq | ah gq | ah aq | fh eq | [4/4] fh' ah | bq Cq Dq Eq | Fq Eq Dq Cq | bh bh | aw",
  },
  {
    id: "wh-46",
    eg: null,
    title: "Kling, Glöckchen",
    source: "Volksweise",
    key: "Bb",
    time: "4/4",
    aliases: ["Kling, Glöckchen, klingelingeling"],
    notes:
      "fh dq eq | fe ge fe ge fh | eh cq fq | dw' | cq cq dq _bq | dh ch | eq eq fq cq | eh dh' | cq cq dq e=q | fh ch | dq gq fq e=q | gh fh' | fh dq eq | fe ge fe ge fh | eh cq fq | dw",
  },
  {
    id: "wh-47",
    eg: null,
    title: "Lasst uns froh und munter sein",
    source: "Nikolauslied aus dem Rheinland",
    key: "Eb",
    time: "4/4",
    notes:
      "bq bq be Ce be ae | gq gq gh | aq aq ae be ae ge | fq fq fh | eq fq gq aq | be Ce be Ce bh | Eq bq be Ce be ae | gq fq bh | Eq bq be Ce be ae | gq fq eh",
  },
  {
    id: "wh-48",
    eg: null,
    title: "Leise rieselt der Schnee",
    source: "Eduard Ebel (1839–1905) zugeschrieben",
    key: "F",
    time: "3/4",
    notes:
      "ah aq | gq aq gq | fh.~ | fh rq | fh dq | fq eq dq | ch.~ | ch rq | gq f#q gq | bq aq gq | fh.~ | fh rq | gq. de dq | eq dq eq | fh.~ | fh rq",
  },
  {
    id: "wh-49",
    eg: null,
    title: "Lieb Nachtigall, wach auf",
    source: "Bamberger Gesangbuch 1670",
    key: "F",
    time: "4/4",
    notes:
      "cq | fq fq gq gq | ah rq cq | fq fq gq gq | aq aq gq' cq | fq fq gq gq | aq aq gq' Cq | Ce be aq gq fe ge | ah. aq | ah gq fq | gw | aq ae be Cq Cq' | gq ge ae bq bq | fq fe ge aq aq' | gh aq bq | Ch. bq | aq be ge fq eq | fh.",
  },
  {
    id: "wh-50",
    eg: null,
    title: "Maria durch ein Dornwald ging",
    source: "Volkslied aus dem Eichsfeld",
    key: "Bb",
    time: "4/4",
    aliases: ["Maria durch ein' Dornwald ging"],
    notes:
      "dq | gq. ae bq Dq | bq ae ge ah' | bq be be Ch | Dh rq be Ce | Dq. Ce Dq Ee De | Cq. be Cq De Ce | bq. ae bq Ce be | aq. ge aq rq | gq. ae bq Dq | be ae gq rq",
  },
  {
    id: "wh-51",
    eg: null,
    title: "Morgen, Kinder, wird's was geben",
    source: "Carl Gottlieb Hering 1809",
    key: "F",
    time: "4/4",
    notes:
      "fq cq dq cq | de fe ee ge fq cq' | aq ae be Cq aq | bq aq gh : | bq bq Dq Dq | gq gq Ch' | fq fq bq bq | ae ge fe ee fh",
  },
  {
    id: "wh-52",
    eg: null,
    title: "Morgen kommt der Weihnachtsmann",
    source: "Frankreich (Ah! vous dirai-je, Maman)",
    key: "Eb",
    time: "4/4",
    aliases: ["Ah! vous dirai-je, Maman"],
    notes:
      "eq eq bq bq | Cq Cq bh | aq aq gq gq | fh eh !fine | bq bq aq aq | gq gq fh | bq bq aq aq | gq gq fh !dc",
  },
  {
    id: "wh-53",
    eg: null,
    title: "O Tannenbaum",
    source: "Volksweise, 16. Jh.",
    key: "F",
    time: "3/4",
    aliases: ["O Tannenbaum, o Tannenbaum"],
    notes:
      "cq | fe. fs fq. ge | ae. as aq. ae | ge ae bq eq | gq fq.' Ce | Ce ae Dq. Ce | Ce be bq. be | be ge Cq. be | be ae aq' cq | fe. fs fq. ge | ae. as aq. ae | ge ae bq eq | gq fq",
  },
  {
    id: "wh-54",
    eg: null,
    title: "Schneeflöckchen, Weißröckchen",
    source: "Volksweise",
    key: "Eb",
    time: "3/4",
    notes:
      "ge ae | bq bq Cq | fq fq fe ge | aq aq bq | gh' ge ae | bq bq Eq | Dq Cq be ae | gq aq fq | eh",
  },
  {
    id: "wh-55",
    eg: null,
    title: "Still, still, still, weil's Kindlein schlafen will",
    source: "Salzkammergut um 1800",
    key: "Eb",
    time: "4/4",
    aliases: ["Still, still, still"],
    notes:
      "bq Eq gq bq | eq ee ge fq fe ae | dq de fe eq re ee | fq fe ge aq fq | gq ge ae bq gq | fq fe ge aq fq | gq ge ae bq gq | bq Eq gq bq | eq ee ge fq fe ae | dq de fe eh",
  },
  {
    id: "wh-56",
    eg: null,
    title: "Süßer die Glocken nie klingen",
    source: "Thüringisches Volkslied 1808",
    key: "Eb",
    time: "6/8",
    notes:
      "ge. gs ge ge fe ge | bq. fq.' | fe. fs fe fe ee fe | gh.' | be. bs be be ge ee | Eq. Cq.' | be. Cs be be ae fe | eh.' | fe. fs fe ge ge ge | be. as fe gq.' | fe. fs fe ge ge ge | be. as fe gq.' | be. as ge ge fe ee | Eq. Cq.' | be. Cs be be ae fe | eh.",
  },
  {
    id: "wh-58",
    eg: null,
    title: "Was soll das bedeuten",
    source: "Weihnachtslied aus Schlesien",
    key: "F",
    time: "3/4",
    notes:
      "fe ge | aq aq ge ae | bq bq ae be | Cq Cq be ae | gh' fe ge | aq aq ge ae | bq bq ae be | Cq Cq be ae | gh rq | gq ge fe ge be | ah rq | aq ae ge ae be | gh' Ce be | aq Cq be ae | gq bq ae ge | fe ge aq gq | fh",
  },
  {
    id: "wh-59",
    eg: null,
    title: "Away in a manger",
    source: "William J. Kirkpatrick 1895",
    key: "Eb",
    time: "3/4",
    notes:
      "_bq | eq eq fe ge | eq eq ge ae | bq bq Cq | ah' fe ge | aq aq bq | gq gq ee ge | fq cq eq | dh' _bq | eq eq fe ge | eq eq ge ae | bq bq Cq | ah' fe ge | aq aq bq | gq gq ee ge | fq cq dq | eh",
  },
  {
    id: "wh-60",
    eg: null,
    title: "Deck the hall",
    source: "traditionell, 19. Jh.",
    key: "Eb",
    time: "2/2",
    aliases: ["Deck the halls"],
    notes:
      "bq. ae gq fq | eq fq gq eq | fe ge ae fe gq. fe | eq dq eh : | fq. ge aq fq | gq. ae bq fq | ge a=e bq Ce De Eq | Dq Cq bh | bq. ae gq fq | eq fq gq eq | Ce Ce Ce Ce bq. ae | gq fq eh",
  },
  {
    id: "wh-61",
    eg: null,
    title: "Jingle Bells",
    source: "James Lord Pierpont (1822–1893)",
    key: "F",
    time: "2/2",
    notes:
      "cq aq gq fq | ch. cq | cq aq gq fq | dh. dq | dq bq aq gq | ew | Cq Cq bq gq | ah. rq | cq aq gq fq | ch. cq | cq aq gq fq | dh. dq | dq bq aq gq | Cq Cq Cq. Ce | Dq Cq bq gq | fh. rq | aq aq ah | aq aq ah | aq Cq fq. ge | ah. rq | bq bq bq. be | bq aq aq ae ae | aq gq gq aq | gh Ch | aq aq ah | aq aq ah | aq Cq fq. ge | aw | bq bq bq. be | bq aq aq ae ae | Cq Cq bq gq | fh. rq",
  },
  {
    id: "wh-62",
    eg: null,
    title: "Ding Dong, merrily on high",
    source: "Frankreich, 16. Jh.",
    key: "Bb",
    time: "4/4",
    notes:
      "bq bq Ce be ae ge | fh. fq | gq bq bq aq | bh bh : | (: Fq. Ee De Ee Fe De | Eq. De Ce De Ee Ce | Dq. Ce be Ce De be | Cq. be ae be Ce ae | bq. ae ge ae be ge | aq. ge fq fq | gq bq bq aq | bh bh :",
  },
  {
    id: "wh-63",
    eg: null,
    title: "Once in Royal David's City",
    source: "Henry John Gauntlett (1805–1876)",
    key: "F",
    time: "4/4",
    notes:
      "cq eq fq. fe | fe ee fe ge gq fq' | fq aq Cq. ae | ae ge fe ee fh' | cq eq fq. fe | fe ee fe ge gq fq' | fq aq Cq. ae | ae ge fe ee fh' | Dq Dq Cq fq | bq bq ah' | Dq Dq Cq fq | ae ge fe ee fh",
  },
  {
    id: "wh-66",
    eg: null,
    title: "The first Nowell",
    source: "England, 17. Jh.",
    key: "Eb",
    time: "3/4",
    aliases: ["The first Noel"],
    notes:
      "ge fe | eq. fe ge ae | bh Ce De | Eq Dq Cq | bh' Ce De | Eq Dq Cq | bq Cq Dq | Eq bq aq | gh' ge fe | eq. fe ge ae | bh Ce De | Eq Dq Cq | bh' Ce De | Eq Dq Cq | bq Cq Dq | Eq bq aq | gh' ge fe | eq. fe ge ae | bh Ee De | Ch Cq | bh.' | Eq Dq Cq | bq Cq Dq | Eq bq aq | gh",
  },
  {
    id: "wh-68",
    eg: null,
    title: "Tempus adest floridum",
    source: "Piae Cantiones 1582",
    key: "Ab",
    time: "4/4",
    aliases: ["Good King Wenceslas"],
    notes:
      "aq aq aq bq | aq aq eh | fq eq fq gq | ah ah' | aq aq aq bq | aq aq eh | fq eq fq gq | ah ah' | Eq Dq Cq bq | Cq bq ah | fq eq fq gq | ah ah' | eq eq fq gq | aq aq bh | Eq Dq Cq bq | ah Dh | aw",
  },
  {
    id: "wh-72",
    eg: null,
    title: "Marsch aus „Josua“",
    source: "Georg Friedrich Händel (1685–1759)",
    key: "Ab",
    time: "4/4",
    aliases: ["Josua-Marsch", "Marsch aus Josua"],
    notes:
      "eq | ah aq. gs as | bh bq. as bs | Cq be ae Eq Fq | bh rq bq | Eh Eq. D=s Es | Fh Fq. Es Fs | Gq Fe Ee D=q. Ee | Eh. : | eq | bh Cq. bs Cs | Dh bq. as bs | Cq De Ce bq aq | bh rq eq | ah aq. gs as | bh bq. as bs | Cq be Cs Ds bq. ae | ah.' Aq | Eh Cq. bs Cs | Fh Dq. Cs Ds | Eq De Ce bq Ce De | gh rq eq | ah aq. gs as | bh bq. as bs | Cq be Cs Ds bq. ae | ah.",
  },
  {
    id: "wh-73",
    eg: null,
    title: "Tollite hostias",
    source: "Camille Saint-Saëns (1835–1921)",
    key: "F",
    time: "4/4",
    notes:
      "Ch Cq Cq | Fq. Ce Ch | Dh Cq bq | ah gh' | bq bq aq. ae | Dq. De Ch | bq Cq aq bq | gh. rq : | (: gh gq aq | fh fq gq | ah aq bq | gh ah | aq ge fe Cq Ce Ce | Cq De Ee Fq Ee De | Cq be ae gq gq | {1 fh. rq : | {2 fh. rq | rq fq fq eq | dq Dq Dq Cq | bq bq bq aq | gw~ | gq fq fq gq | aq aq b=q Cq | Dq Eq Fh~ | Fq Fq Eq Dq | Cq Cq Cq b=q | Ch rh | gh gq aq | fh fq gq | ah aq bq | gh ah' | aq ge fe Cq Ce Ce | Cq De Ee Fq Ee De | Cq be ae gq gq | fw",
  },
  {
    id: "wh-74",
    eg: null,
    title: "Heilige Nacht",
    source: "Johann Friedrich Reichardt (1752–1814)",
    key: "Bb",
    time: "2/2",
    notes:
      "fh fq fq | bw' | fh fq fq | Cw' | Dh Cq bq | bh aq gq | fh. eq | dh. rq | dh e=q e=q | fh fq gq | ah. gq | fh rh | ah aq aq | bh bq Cq | Cw | Dh Cq aq | bh rh | fh fq fq | bw",
  },
];
