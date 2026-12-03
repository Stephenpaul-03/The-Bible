// Preview canon metadata. Imported translations will supply their own canon.
const entries = [
["Genesis",50],["Exodus",40],["Leviticus",27],["Numbers",36],["Deuteronomy",34],["Joshua",24],["Judges",21],["Ruth",4],["1 Samuel",31],["2 Samuel",24],["1 Kings",22],["2 Kings",25],["1 Chronicles",29],["2 Chronicles",36],["Ezra",10],["Nehemiah",13],["Esther",10],["Job",42],["Psalms",150],["Proverbs",31],["Ecclesiastes",12],["Song of Solomon",8],["Isaiah",66],["Jeremiah",52],["Lamentations",5],["Ezekiel",48],["Daniel",12],["Hosea",14],["Joel",3],["Amos",9],["Obadiah",1],["Jonah",4],["Micah",7],["Nahum",3],["Habakkuk",3],["Zephaniah",3],["Haggai",2],["Zechariah",14],["Malachi",4],
["Matthew",28],["Mark",16],["Luke",24],["John",21],["Acts",28],["Romans",16],["1 Corinthians",16],["2 Corinthians",13],["Galatians",6],["Ephesians",6],["Philippians",4],["Colossians",4],["1 Thessalonians",5],["2 Thessalonians",3],["1 Timothy",6],["2 Timothy",4],["Titus",3],["Philemon",1],["Hebrews",13],["James",5],["1 Peter",5],["2 Peter",3],["1 John",5],["2 John",1],["3 John",1],["Jude",1],["Revelation",22]
] as const;
export const books = entries.map(([name, chapters], index) => ({ name, chapters, index, testament: index < 39 ? "Old Testament" : "New Testament" }));
export function adjacentChapter(bookIndex: number, chapter: number, direction: -1 | 1) {
  const book = books[bookIndex];
  if (!book) return null;
  const next = chapter + direction;
  if (next >= 1 && next <= book.chapters) return { bookIndex, chapter: next };
  const neighbor = books[bookIndex + direction];
  return neighbor ? { bookIndex: neighbor.index, chapter: direction === 1 ? 1 : neighbor.chapters } : null;
}
export const previewVerses: Record<string, string[]> = {
  "Genesis:1": ["In the beginning God created the heaven and the earth.", "And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.", "And God said, Let there be light: and there was light.", "And God saw the light, that it was good: and God divided the light from the darkness.", "And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day."],
  "John:1": ["In the beginning was the Word, and the Word was with God, and the Word was God.", "The same was in the beginning with God.", "All things were made by him; and without him was not any thing made that was made.", "In him was life; and the life was the light of men.", "And the light shineth in darkness; and the darkness comprehended it not."]
};
