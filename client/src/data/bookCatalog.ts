export type BookRecord = {
  id: string;
  title: string;
  author: string;
  kind?: "book" | "story";
  rights: "public-domain-candidate" | "rights-review" | "public-domain-us-verified";
  sourceSearch: string;
  language?: string;
  sourceUrl?: string;
};

// Doğrulanmış yeni kayıtlar Project Gutenberg'in İngilizce orijinal eser sayfalarına bağlanır.
// Gutenberg bu eserleri ABD'de kamu malı olarak işaretler; çeviriler dahil başka sürümlerin hakları ayrı değerlendirilmelidir.
export const BOOK_CATALOG: BookRecord[] = [
  { id: "define-adasi", title: "Define Adası", author: "Robert Louis Stevenson", rights: "public-domain-us-verified", sourceSearch: "Treasure Island Robert Louis Stevenson", sourceUrl: "https://www.gutenberg.org/ebooks/120" },
  { id: "80-gunde", title: "80 Günde Devri Alem", author: "Jules Verne", rights: "public-domain-us-verified", sourceSearch: "Around the World in Eighty Days Jules Verne", sourceUrl: "https://www.gutenberg.org/ebooks/103" },
  { id: "denizler-altinda", title: "Denizler Altında Yirmi Bin Fersah", author: "Jules Verne", rights: "public-domain-us-verified", sourceSearch: "Twenty Thousand Leagues Under the Sea Jules Verne", sourceUrl: "https://www.gutenberg.org/ebooks/164" },
  { id: "dunyanin-merkezi", title: "Dünyanın Merkezine Yolculuk", author: "Jules Verne", rights: "public-domain-us-verified", sourceSearch: "Journey to the Center of the Earth Jules Verne", sourceUrl: "https://www.gutenberg.org/ebooks/18857" },
  { id: "esrarli-ada", title: "Esrarlı Ada", author: "Jules Verne", rights: "public-domain-us-verified", sourceSearch: "The Mysterious Island Jules Verne", sourceUrl: "https://www.gutenberg.org/ebooks/1268" },
  { id: "robinson-crusoe", title: "Robinson Crusoe", author: "Daniel Defoe", rights: "public-domain-us-verified", sourceSearch: "Robinson Crusoe Daniel Defoe", sourceUrl: "https://www.gutenberg.org/ebooks/521" },
  { id: "tom-sawyer", title: "Tom Sawyer’ın Maceraları", author: "Mark Twain", rights: "public-domain-us-verified", sourceSearch: "The Adventures of Tom Sawyer Mark Twain", sourceUrl: "https://www.gutenberg.org/ebooks/74" },
  { id: "huckleberry-finn", title: "Huckleberry Finn’in Maceraları", author: "Mark Twain", rights: "public-domain-candidate", sourceSearch: "Adventures of Huckleberry Finn Mark Twain" },
  { id: "guliver", title: "Güliver’in Gezileri", author: "Jonathan Swift", rights: "public-domain-candidate", sourceSearch: "Gulliver's Travels Jonathan Swift" },
  { id: "demiryolu-cocuklari", title: "Demiryolu Çocukları", author: "Edith Nesbit", rights: "public-domain-candidate", sourceSearch: "The Railway Children Edith Nesbit" },
  { id: "kucuk-prens", title: "Küçük Prens", author: "Antoine de Saint-Exupéry", rights: "public-domain-candidate", sourceSearch: "Le Petit Prince Antoine de Saint-Exupery" },
  { id: "alice", title: "Alice Harikalar Diyarında", author: "Lewis Carroll", rights: "public-domain-us-verified", sourceSearch: "Alice's Adventures in Wonderland Lewis Carroll", sourceUrl: "https://www.gutenberg.org/ebooks/11" },
  { id: "peter-pan", title: "Peter Pan", author: "J. M. Barrie", rights: "public-domain-candidate", sourceSearch: "Peter Pan J. M. Barrie" },
  { id: "oz-buyucusu", title: "Muhteşem Oz Büyücüsü", author: "L. Frank Baum", rights: "public-domain-us-verified", sourceSearch: "The Wonderful Wizard of Oz L. Frank Baum", sourceUrl: "https://www.gutenberg.org/ebooks/55" },
  { id: "pinokyo", title: "Pinokyo", author: "Carlo Collodi", rights: "public-domain-us-verified", sourceSearch: "The Adventures of Pinocchio Carlo Collodi", sourceUrl: "https://www.gutenberg.org/ebooks/52484" },
  { id: "sirca-kosk", title: "Sırça Köşk", author: "Sabahattin Ali", rights: "public-domain-candidate", sourceSearch: "Sırça Köşk Sabahattin Ali" },
  { id: "afacanlar-cetesi", title: "Afacanlar Çetesi", author: "İpek Ongun", rights: "rights-review", sourceSearch: "Afacanlar Çetesi İpek Ongun" },
  { id: "pal-sokagi", title: "Pal Sokağı Çocukları", author: "Ferenc Molnár", rights: "rights-review", sourceSearch: "The Paul Street Boys Ferenc Molnar" },
  { id: "momo", title: "Momo", author: "Michael Ende", rights: "rights-review", sourceSearch: "Momo Michael Ende" },
  { id: "bitmeyen-oyku", title: "Bitmeyen Öykü", author: "Michael Ende", rights: "rights-review", sourceSearch: "The Neverending Story Michael Ende" },
  { id: "beyaz-dis", title: "Beyaz Diş", author: "Jack London", rights: "public-domain-candidate", sourceSearch: "White Fang Jack London" },
  { id: "vahsetin-cagrisi", title: "Vahşetin Çağrısı", author: "Jack London", rights: "public-domain-candidate", sourceSearch: "The Call of the Wild Jack London" },
  { id: "bambi", title: "Bambi", author: "Felix Salten", rights: "public-domain-candidate", sourceSearch: "Bambi Felix Salten" },
  { id: "siyah-inci", title: "Siyah İnci", author: "Anna Sewell", rights: "public-domain-candidate", sourceSearch: "Black Beauty Anna Sewell" },
  { id: "heidi", title: "Heidi", author: "Johanna Spyri", rights: "public-domain-candidate", sourceSearch: "Heidi Johanna Spyri" },
  { id: "pollyanna", title: "Pollyanna", author: "Eleanor H. Porter", rights: "public-domain-candidate", sourceSearch: "Pollyanna Eleanor H Porter" },
  { id: "kucuk-kadinlar", title: "Küçük Kadınlar", author: "Louisa May Alcott", rights: "public-domain-candidate", sourceSearch: "Little Women Louisa May Alcott" },
  { id: "gizli-bahce", title: "Gizli Bahçe", author: "Frances Hodgson Burnett", rights: "public-domain-candidate", sourceSearch: "The Secret Garden Frances Hodgson Burnett" },
  { id: "kucuk-lord", title: "Küçük Lord", author: "Frances Hodgson Burnett", rights: "public-domain-candidate", sourceSearch: "Little Lord Fauntleroy Frances Hodgson Burnett" },
  { id: "orman-kitabi", title: "Orman Kitabı", author: "Rudyard Kipling", rights: "public-domain-candidate", sourceSearch: "The Jungle Book Rudyard Kipling" },
  { id: "yalniz-efe", title: "Yalnız Efe", author: "Ömer Seyfettin", rights: "public-domain-candidate", sourceSearch: "Yalnız Efe Ömer Seyfettin" },
  { id: "omerin-cocuklugu", title: "Ömer’in Çocukluğu", author: "Muallim Naci", rights: "public-domain-candidate", sourceSearch: "Ömer'in Çocukluğu Muallim Naci" },
  { id: "bacaksiz-kamyon", title: "Bacaksız Kamyon Sürücüsü", author: "Rıfat Ilgaz", rights: "rights-review", sourceSearch: "Bacaksız Kamyon Sürücüsü Rıfat Ilgaz" },
  { id: "bacaksiz-okulda", title: "Bacaksız Okulda", author: "Rıfat Ilgaz", rights: "rights-review", sourceSearch: "Bacaksız Okulda Rıfat Ilgaz" },
  { id: "alagun-cocuklari", title: "Alagün Çocukları", author: "Nezihe Meriç", rights: "rights-review", sourceSearch: "Alagün Çocukları Nezihe Meriç" },
  { id: "babamin-gozleri", title: "Babamın Gözleri Kedi Gözleri", author: "Sevim Ak", rights: "rights-review", sourceSearch: "Babamın Gözleri Kedi Gözleri Sevim Ak" },
  { id: "adanin-kuslari", title: "Adanın Kuşları", author: "Demirtaş Ceyhun", rights: "rights-review", sourceSearch: "Adanın Kuşları Demirtaş Ceyhun" },
  { id: "alti-yil", title: "Altı Yıl Tam Pansiyon", author: "Tolga Gümüşay", rights: "rights-review", sourceSearch: "Altı Yıl Tam Pansiyon Tolga Gümüşay" },
  { id: "incinin-maceralari", title: "İnci’nin Maceraları", author: "Ömer Seyfettin", rights: "public-domain-candidate", sourceSearch: "İnci'nin Maceraları Ömer Seyfettin" },
  { id: "cocuk-kalbi", title: "Çocuk Kalbi", author: "Edmondo de Amicis", rights: "public-domain-candidate", sourceSearch: "Cuore Edmondo de Amicis" },
  { id: "oliver-twist", title: "Oliver Twist", author: "Charles Dickens", rights: "public-domain-candidate", sourceSearch: "Oliver Twist Charles Dickens" },
  { id: "david-copperfield", title: "David Copperfield", author: "Charles Dickens", rights: "public-domain-candidate", sourceSearch: "David Copperfield Charles Dickens" },
  { id: "gumus-patenler", title: "Gümüş Patenler", author: "Mary Mapes Dodge", rights: "public-domain-candidate", sourceSearch: "Hans Brinker or The Silver Skates Mary Mapes Dodge" },
  { id: "kacirilan-cocuk", title: "Kaçırılan Çocuk", author: "Robert Louis Stevenson", rights: "public-domain-candidate", sourceSearch: "Kidnapped Robert Louis Stevenson" },
  { id: "robin-hood", title: "Robin Hood’un Maceraları", author: "Howard Pyle", rights: "public-domain-candidate", sourceSearch: "The Merry Adventures of Robin Hood Howard Pyle" },
  { id: "don-kisot", title: "Don Kişot (Çocuklara Uyarlama)", author: "Miguel de Cervantes", rights: "rights-review", sourceSearch: "Don Quixote Miguel de Cervantes" },
  { id: "korkusuz-kaptanlar", title: "Korkusuz Kaptanlar", author: "Rudyard Kipling", rights: "public-domain-candidate", sourceSearch: "Captains Courageous Rudyard Kipling" },
  { id: "calinan-tac", title: "Çalınan Taç", author: "Mark Twain", rights: "public-domain-candidate", sourceSearch: "The Stolen White Elephant Mark Twain" },
  { id: "kucuk-ornek-kizlar", title: "Küçük Örnek Kızlar", author: "Kontes de Ségur", rights: "public-domain-candidate", sourceSearch: "Les Petites Filles Modeles Comtesse de Segur" },
  { id: "sefiller", title: "Sefiller (Çocuklara Uyarlama)", author: "Victor Hugo", rights: "rights-review", sourceSearch: "Les Miserables Victor Hugo" },
  { id: "anne-of-green-gables", title: "Anne of Green Gables", author: "L. M. Montgomery", rights: "public-domain-us-verified", sourceSearch: "Anne of Green Gables L. M. Montgomery", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/45" },
  { id: "a-little-princess", title: "A Little Princess", author: "Frances Hodgson Burnett", rights: "public-domain-us-verified", sourceSearch: "A Little Princess Frances Hodgson Burnett", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/146" },
  { id: "wind-in-the-willows", title: "The Wind in the Willows", author: "Kenneth Grahame", rights: "public-domain-us-verified", sourceSearch: "The Wind in the Willows Kenneth Grahame", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/289" },
  { id: "just-so-stories", title: "Just So Stories", author: "Rudyard Kipling", kind: "book", rights: "public-domain-us-verified", sourceSearch: "Just So Stories Rudyard Kipling", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/2781" },
  { id: "happy-prince", title: "The Happy Prince, and Other Tales", author: "Oscar Wilde", kind: "book", rights: "public-domain-us-verified", sourceSearch: "The Happy Prince and Other Tales Oscar Wilde", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/902" },
  { id: "house-of-pomegranates", title: "A House of Pomegranates", author: "Oscar Wilde", kind: "book", rights: "public-domain-us-verified", sourceSearch: "A House of Pomegranates Oscar Wilde", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/873" },
  { id: "book-of-dragons", title: "The Book of Dragons", author: "E. Nesbit", kind: "book", rights: "public-domain-us-verified", sourceSearch: "The Book of Dragons E Nesbit", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/23661" },
  { id: "light-princess", title: "The Light Princess", author: "George MacDonald", kind: "book", rights: "public-domain-us-verified", sourceSearch: "The Light Princess George MacDonald", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/697" },
  { id: "popular-rhymes", title: "Popular Rhymes and Nursery Tales", author: "J. O. Halliwell-Phillipps", kind: "book", rights: "public-domain-us-verified", sourceSearch: "Popular Rhymes and Nursery Tales", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/35707" },
  { id: "light-princess-fairy-stories", title: "The Light Princess and Other Fairy Stories", author: "George MacDonald", kind: "book", rights: "public-domain-us-verified", sourceSearch: "The Light Princess and Other Fairy Stories George MacDonald", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/18811" },
  { id: "dickens-stories-children", title: "Dickens' Stories About Children", author: "Charles Dickens", kind: "book", rights: "public-domain-us-verified", sourceSearch: "Dickens Stories About Children Every Child Can Read", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/32241" },
  { id: "grannys-wonderful-chair", title: "Granny's Wonderful Chair", author: "Frances Browne", kind: "book", rights: "public-domain-us-verified", sourceSearch: "Granny's Wonderful Chair Frances Browne", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/35820" },
  { id: "gallery-of-children", title: "A Gallery of Children", author: "A. A. Milne", kind: "book", rights: "public-domain-us-verified", sourceSearch: "A Gallery of Children A A Milne", language: "en", sourceUrl: "https://www.gutenberg.org/ebooks/66092" },
];
