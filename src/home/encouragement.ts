// Public domain World English Bible passages, available without an installed translation.
export const encouragementVerses = [
  {
    "reference": "Psalms 46:1",
    "text": "God is our refuge and strength, a very present help in trouble."
  },
  {
    "reference": "Psalms 119:105",
    "text": "Your word is a lamp to my feet, and a light for my path."
  },
  {
    "reference": "Proverbs 3:5",
    "text": "Trust in the LORD with all your heart, and don’t lean on your own understanding."
  },
  {
    "reference": "Isaiah 41:10",
    "text": "Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness."
  },
  {
    "reference": "Matthew 11:28",
    "text": "“Come to me, all you who labor and are heavily burdened, and I will give you rest."
  },
  {
    "reference": "John 14:27",
    "text": "Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful."
  },
  {
    "reference": "Philippians 4:13",
    "text": "I can do all things through Christ who strengthens me."
  },
  {
    "reference": "1 Peter 5:7",
    "text": "casting all your worries on him, because he cares for you."
  }
] as const;
export function encouragementForDate(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return encouragementVerses[((day % encouragementVerses.length) + encouragementVerses.length) % encouragementVerses.length];
}
