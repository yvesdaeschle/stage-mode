/**
 * The 66 books of the Bible as the New World Translation spells them.
 *
 * Mirrors the book data of Bible Study Companion, so both plugins read the same
 * designations. The order is the canonical numbering (index + 1). Aliases are
 * lower case; lookup normalizes umlauts, dots and spaces anyway.
 *
 * The short forms the NWT quotes in its cross-references are listed explicitly:
 * the running-text scanner builds its pattern from this list alone, so what is
 * missing here is never found in a note.
 */
export interface BibleBook {
  number: number;
  name: string;
  shortName: string;
  chapters: number;
  abbreviations: string[];
}

const rows: [string, string, number, string[]][] = [
  ["1. Mose", "1Mo", 50, ["1mo","1.mo","1mose","gen","genesis"]],
  ["2. Mose", "2Mo", 40, ["2mo","2.mo","2mose","ex","exodus"]],
  ["3. Mose", "3Mo", 27, ["3mo","3.mo","3mose","lev","levitikus"]],
  ["4. Mose", "4Mo", 36, ["4mo","4.mo","4mose","num","numeri"]],
  ["5. Mose", "5Mo", 34, ["5mo","5.mo","5mose","dtn","deuteronomium","deut"]],
  ["Josua", "Jos", 24, ["jos","josua","josh","joshua"]],
  ["Richter", "Ri", 21, ["ri","richter","jdg","judges"]],
  ["Ruth", "Rut", 4, ["rut","ru","ruth","rth"]],
  ["1. Samuel", "1Sa", 31, ["1sa","1.sa","1sam","1samuel"]],
  ["2. Samuel", "2Sa", 24, ["2sa","2.sa","2sam","2samuel"]],
  ["1. Könige", "1Kö", 22, ["1kö","1.kö","1koe","1kön","1könige","1koenige","1ki","1kings"]],
  ["2. Könige", "2Kö", 25, ["2kö","2.kö","2koe","2kön","2könige","2koenige","2ki","2kings"]],
  ["1. Chronika", "1Ch", 29, ["1ch","1.ch","1chr","1chron","1chronika","1chronik"]],
  ["2. Chronika", "2Ch", 36, ["2ch","2.ch","2chr","2chron","2chronika","2chronik"]],
  ["Esra", "Esr", 10, ["esr","esra","ezr","ezra"]],
  ["Nehemia", "Neh", 13, ["neh","ne","nehemia"]],
  ["Esther", "Est", 10, ["est","esth","esther","ester"]],
  ["Hiob", "Hi", 42, ["hi","hiob","job"]],
  ["Psalm", "Ps", 150, ["ps","psalm","psalmen","psa"]],
  ["Sprüche", "Spr", 31, ["spr","sprüche","spruche","sprueche","prv","proverbs"]],
  ["Prediger", "Pred", 12, ["pr","pred","prediger","koh","kohelet","ecc","ecclesiastes"]],
  ["Hohes Lied", "Hoh", 8, ["hoh","hoheslied","hohes lied","hld","sng"]],
  ["Jesaja", "Jes", 66, ["jes","jesaja","isa","isaiah"]],
  ["Jeremia", "Jer", 52, ["jer","jeremia"]],
  ["Klagelieder", "Kla", 5, ["klg","kla","klag","klgl","klagelieder","lam","lamentations"]],
  ["Hesekiel", "Hes", 48, ["hes","hesekiel","ezk","ezekiel"]],
  ["Daniel", "Da", 12, ["da","dan","daniel"]],
  ["Hosea", "Hos", 14, ["ho","hos","hosea"]],
  ["Joel", "Joe", 3, ["joe","joel"]],
  ["Amos", "Am", 9, ["am","amos"]],
  ["Obadja", "Ob", 1, ["ob","obadja","oba","obadiah"]],
  ["Jona", "Jon", 4, ["jon","jona","jonah"]],
  ["Micha", "Mi", 7, ["mi","mic","micha"]],
  ["Nahum", "Na", 3, ["na","nah","nahum"]],
  ["Habakuk", "Hab", 3, ["hab","habakuk"]],
  ["Zephanja", "Zeph", 3, ["zeph","zep","ze","zephanja"]],
  ["Haggai", "Hag", 2, ["hag","haggai"]],
  ["Sacharja", "Sach", 14, ["sach","zec","sacharja"]],
  ["Maleachi", "Mal", 4, ["mal","maleachi"]],
  ["Matthäus", "Mt", 28, ["mat","mt","matthäus","matthaeus","matt","matth","matthew"]],
  ["Markus", "Mk", 16, ["mar","mk","mrk","markus","mark"]],
  ["Lukas", "Lk", 24, ["luk","lk","lukas","luke"]],
  ["Johannes", "Joh", 21, ["joh","johannes","john","jn"]],
  ["Apostelgeschichte", "Apg", 28, ["apg","act","acts","apostelgeschichte"]],
  ["Römer", "Röm", 16, ["röm","roem","rö","rom","römer","roemer","romans"]],
  ["1. Korinther", "1Ko", 16, ["1ko","1.ko","1kor","1.kor","1korinther","1cor","1corinthians"]],
  ["2. Korinther", "2Ko", 13, ["2ko","2.ko","2kor","2.kor","2korinther","2cor","2corinthians"]],
  ["Galater", "Gal", 6, ["gal","galater","galatians"]],
  ["Epheser", "Eph", 6, ["eph","epheser","ephesians"]],
  ["Philipper", "Php", 4, ["php","phil","philipper","philippians"]],
  ["Kolosser", "Kol", 4, ["kol","col","kolosser","colossians"]],
  ["1. Thessalonicher", "1Th", 5, ["1th","1.th","1thes","1thess","1thessalonicher","1thessalonians"]],
  ["2. Thessalonicher", "2Th", 3, ["2th","2.th","2thes","2thess","2thessalonicher","2thessalonians"]],
  ["1. Timotheus", "1Ti", 6, ["1ti","1.ti","1tim","1timotheus","1timothy"]],
  ["2. Timotheus", "2Ti", 4, ["2ti","2.ti","2tim","2timotheus","2timothy"]],
  ["Titus", "Tit", 3, ["tit","titus"]],
  ["Philemon", "Phm", 1, ["phm","phlm","philem","philemon"]],
  ["Hebräer", "Heb", 13, ["heb","hebr","hebräer","hebraeer","hebrews"]],
  ["Jakobus", "Jak", 5, ["jak","jas","jakobus","james"]],
  ["1. Petrus", "1Pe", 5, ["1pe","1.pe","1pet","1petr","1petrus","1peter"]],
  ["2. Petrus", "2Pe", 3, ["2pe","2.pe","2pet","2petr","2petrus","2peter"]],
  ["1. Johannes", "1Jo", 5, ["1jo","1.jo","1joh","1johannes","1john"]],
  ["2. Johannes", "2Jo", 1, ["2jo","2.jo","2joh","2johannes","2john"]],
  ["3. Johannes", "3Jo", 1, ["3jo","3.jo","3joh","3johannes","3john"]],
  ["Judas", "Jud", 1, ["jud","jude","judas"]],
  ["Offenbarung", "Off", 22, ["offb","off","rev","offenbarung","revelation"]],
];

export const BIBLE_BOOKS: BibleBook[] = rows.map(([name, shortName, chapters, abbreviations], i) => (
  { number: i + 1, name, shortName, chapters, abbreviations }));
