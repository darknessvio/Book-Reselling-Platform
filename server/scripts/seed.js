// Initial data for the demo (SRS section 6): one admin, the categories, and 150 books.   npm run db:seed
// Safe to run again: it only adds what is missing.
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const db = require("../src/config/db");
const env = require("../src/config/env");
const { createAdmin } = require("./createAdmin");

const ADMIN = { username: "admin", password: "Admin1234" }; // change it after the first login in real use
const DEMO_PASSWORD = "Demo1234";
const SELLERS = [
  ["Demo Seller One", "seller1@example.com", "demo_seller1", "01000000001", "12 Nile Street, Cairo"],
  ["Demo Seller Two", "seller2@example.com", "demo_seller2", "01000000002", "5 Tahrir Square, Cairo"],
  ["Demo Buyer", "buyer@example.com", "demo_buyer", "01000000003", "8 Garden City, Cairo"],
];

// [seller index, category, title, author, condition, price, isbn, description, cover file]
const BOOKS = [
  // الكتب والروايات المطلوبة بالاسم أولاً (44 كتاب)
  [0, "Technology", "The Pragmatic Programmer", "Andrew Hunt", "New", 350, "9780135957059", "From journeyman to master in software engineering.", "book_001.jpg"],
  [0, "Technology", "Design Patterns", "Erich Gamma", "Good", 380, "9780201633610", "Elements of reusable object-oriented software.", "book_002.jpg"],
  [0, "Technology", "Introduction to Algorithms", "Cormen, Leiserson, Rivest, Stein", "Like New", 480, "9780262033848", "The standard university algorithms textbook.", "book_003.jpg"],
  [0, "Technology", "The C Programming Language", "Brian W. Kernighan", "Like New", 290, "9780131103627", "Classic reference on ANSI C programming.", "book_004.jpg"],
  [0, "Technology", "Python Crash Course", "Eric Matthes", "New", 280, "9781593279288", "Hands-on project-based introduction to Python.", "book_005.jpg"],
  [0, "Technology", "Eloquent JavaScript", "Marijn Haverbeke", "Like New", 245, "9781593279509", "Modern introduction to programming with JavaScript.", "book_006.jpg"],
  [0, "Technology", "You Don't Know JS Yet", "Kyle Simpson", "New", 220, "9781091210097", "Deep dive into core JavaScript mechanics.", "book_007.jpg"],
  [0, "Technology", "Social Engineering: The Science of Human Hacking", "Christopher Hadnagy", "Like New", 340, "9781119433385", "Understanding human factors in information security.", "book_008.jpg"],
  [0, "Technology", "The Art of Invisibility", "Kevin Mitnick", "New", 310, "9780316380508", "Practical digital privacy and counter-surveillance.", "book_009.jpg"],
  [0, "Technology", "The Code Book", "Simon Singh", "Good", 265, "9780385495325", "The history and science of cryptography.", "book_010.jpg"],
  [0, "Technology", "Algorithms to Live By", "Brian Christian", "Like New", 250, "9781627790369", "Computer science applied to everyday decisions.", "book_011.jpg"],
  [0, "Technology", "Superintelligence", "Nick Bostrom", "Good", 295, "9780199678112", "Paths, dangers, and strategic AI considerations.", "book_012.jpg"],
  [0, "Technology", "The Master Algorithm", "Pedro Domingos", "Like New", 275, "9780465065707", "How machine learning shapes modern computing.", "book_013.jpg"],
  [0, "Technology", "Artificial Intelligence: A Modern Approach", "Stuart Russell", "Good", 470, "9780134610993", "Comprehensive textbook on artificial intelligence.", "book_014.jpg"],
  [0, "Technology", "Operating System Concepts", "Abraham Silberschatz", "Good", 410, "9781119800361", "Processes, threads, memory, and file systems.", "book_015.jpg"],
  [0, "Technology", "Database System Concepts", "Abraham Silberschatz", "Good", 395, "9780078022159", "Relational model, SQL, indexing, and transactions.", "book_016.jpg"],

  [1, "Fiction", "The Idiot", "Fyodor Dostoevsky", "Good", 210, "9780375702242", "Classic novel exploring innocence and society.", "book_017.jpg"],
  [1, "Fiction", "Demons", "Fyodor Dostoevsky", "Like New", 230, "9780679734512", "Political and philosophical Russian classic.", "book_018.jpg"],
  [1, "Fiction", "The Gambler", "Fyodor Dostoevsky", "New", 135, "9780486290812", "Psychological novella on obsession and risk.", "book_019.jpg"],
  [1, "Fiction", "The House of the Dead", "Fyodor Dostoevsky", "Good", 165, "9780140444568", "Semi-autobiographical reflections on imprisonment.", "book_020.jpg"],
  [1, "Fiction", "The Death of Ivan Ilyich", "Leo Tolstoy", "New", 120, "9780553210354", "Classic novella on mortality and authenticity.", "book_021.jpg"],
  [1, "Fiction", "Anna Karenina", "Leo Tolstoy", "Like New", 245, "9780143035008", "Landmark novel of family, passion, and society.", "book_022.jpg"],
  [1, "Fiction", "War and Peace", "Leo Tolstoy", "Good", 310, "9781400079988", "Epic historical novel set during the Napoleonic era.", "book_023.jpg"],
  [1, "Non-Fiction", "The Myth of Sisyphus", "Albert Camus", "New", 145, "9780679733737", "Philosophical essay on the absurd.", "book_024.jpg"],
  [1, "Fiction", "Don Quixote", "Miguel de Cervantes", "Good", 260, "9780060934347", "Foundational novel of world literature.", "book_025.jpg"],
  [1, "Fiction", "Les Misérables", "Victor Hugo", "Like New", 285, "9780451419439", "Sweeping novel of justice and redemption.", "book_026.jpg"],
  [1, "Fiction", "Brave New World", "Aldous Huxley", "Like New", 165, "9780060850524", "Dystopian classic on engineered society.", "book_027.jpg"],
  [1, "Fiction", "Fahrenheit 451", "Ray Bradbury", "Good", 155, "9781451673319", "Classic story of books and censorship.", "book_028.jpg"],
  [1, "Fiction", "Animal Farm", "George Orwell", "New", 110, "9780451526342", "Political allegory on power and corruption.", "book_029.jpg"],
  [1, "Fiction", "Lord of the Flies", "William Golding", "Good", 145, "9780399501487", "Novel examining order versus savagery.", "book_030.jpg"],
  [1, "Fiction", "A Clockwork Orange", "Anthony Burgess", "Like New", 155, "9780393312836", "Dystopian novel on free will and conditioning.", "book_031.jpg"],
  [1, "Fiction", "The Divine Comedy", "Dante Alighieri", "Like New", 230, "9780142437223", "Epic allegorical journey through Inferno, Purgatorio, and Paradiso.", "book_032.jpg"],

  [0, "Non-Fiction", "Meditations", "Marcus Aurelius", "Like New", 155, "9780812968255", "Personal Stoic reflections on self-discipline.", "book_033.jpg"],
  [0, "Non-Fiction", "The Art of War", "Sun Tzu", "New", 130, "9781590302255", "Ancient treatise on strategy and tactics.", "book_034.jpg"],
  [1, "Non-Fiction", "Thus Spoke Zarathustra", "Friedrich Nietzsche", "Good", 185, "9780140441185", "Philosophical work on values and transformation.", "book_035.jpg"],
  [1, "Non-Fiction", "Beyond Good and Evil", "Friedrich Nietzsche", "Like New", 175, "9780679724650", "Prelude to a philosophy of the future.", "book_036.jpg"],

  [1, "Non-Fiction", "The Stranger", "Albert Camus", "New", 130, "9780679720201", "Existential classic by Albert Camus.", "book_037.jpg"],
  [1, "Fiction", "Notes from Underground", "Fyodor Dostoevsky", "New", 135, "9780679734529", "Psychological classic by Fyodor Dostoevsky.", "book_038.jpg"],
  [0, "Non-Fiction", "The Prince", "Niccolo Machiavelli", "Like New", 145, "9780140449150", "Classic treatise on political power.", "book_039.jpg"],
  [1, "Fiction", "The Picture of Dorian Gray", "Oscar Wilde", "New", 170, "9780141439570", "Gothic novel on vanity and art.", "book_040.jpg"],
  [0, "Technology", "Kali Linux Revealed", "Raphael Hertzog", "Like New", 360, "9780997676105", "Guide to penetration testing and security auditing.", "book_041.jpg"],
  [1, "Fiction", "Crime and Punishment", "Fyodor Dostoevsky", "Good", 220, "9780143107637", "Psychological classic on guilt and conscience.", "book_042.jpg"],
  [1, "Fiction", "The Brothers Karamazov", "Fyodor Dostoevsky", "Like New", 260, "9780374528379", "Major philosophical novel by Dostoevsky.", "book_043.jpg"],
  [1, "Fiction", "1984", "George Orwell", "Like New", 140, "9780451524935", "Classic dystopian novel on surveillance.", "book_044.jpg"],

  // تكملة حتى 150 كتاب (106 كتاب إضافي)
  [0, "Technology", "Clean Code", "Robert C. Martin", "Good", 250, "9780132350884", "A handbook of agile software craftsmanship.", "cover1.png"],
  [0, "Science", "A Brief History of Time", "Stephen Hawking", "Good", 120, "9780553380163", "From the Big Bang to black holes.", "cover3.png"],
  [1, "Fiction", "The Alchemist", "Paulo Coelho", "Like New", 90, "9780062315007", "A shepherd boy follows his dream.", "cover4.png"],
  [1, "History", "Sapiens", "Yuval Noah Harari", "New", 210, "9780062316097", "A brief history of humankind.", "cover5.png"],
  [1, "Education", "Discrete Mathematics", "Kenneth H. Rosen", "Acceptable", 150, "9780073383095", "Used by many computer science courses.", "cover6.png"],
  [0, "Children", "The Little Prince", "Antoine de Saint-Exupery", "Good", 70, "9780156013987", "A classic tale for all ages.", "cover7.png"],
  [1, "Non-Fiction", "Atomic Habits", "James Clear", "Good", 160, "9780735211292", "Small changes, remarkable results.", "cover8.png"],

  [0, "Technology", "Clean Architecture", "Robert C. Martin", "New", 310, "9780134494166", "Software structure and dependency management.", "book_052.jpg"],
  [0, "Technology", "Refactoring", "Martin Fowler", "Like New", 360, "9780134757599", "Improving the design of existing code.", "book_053.jpg"],
  [0, "Technology", "Grokking Algorithms", "Aditya Bhargava", "New", 275, "9781617292231", "Illustrated guide to algorithms.", "book_054.jpg"],
  [0, "Technology", "Cracking the Coding Interview", "Gayle Laakmann McDowell", "Like New", 340, "9780984782857", "Data structures, algorithms, and coding interviews.", "book_055.jpg"],
  [0, "Technology", "System Design Interview", "Alex Xu", "New", 330, "9781736049112", "Scalable distributed system architecture.", "book_056.jpg"],
  [0, "Technology", "Designing Data-Intensive Applications", "Martin Kleppmann", "New", 420, "9781449373320", "Reliability, scalability, and maintainability.", "book_057.jpg"],
  [0, "Technology", "Computer Networking: A Top-Down Approach", "James Kurose", "Like New", 390, "9780136681557", "Internet protocols and network layers.", "book_058.jpg"],
  [0, "Technology", "Hands-On Machine Learning", "Aurelien Geron", "New", 440, "9781492032649", "Practical ML with Scikit-Learn and TensorFlow.", "book_059.jpg"],
  [0, "Technology", "Deep Learning", "Ian Goodfellow", "Like New", 460, "9780262035613", "Foundations of deep neural networks.", "book_060.jpg"],
  [0, "Technology", "The Web Application Hackers Handbook", "Dafydd Stuttard", "Like New", 410, "9781118026472", "Finding and exploiting web security flaws.", "book_061.jpg"],
  [0, "Technology", "Hacking: The Art of Exploitation", "Jon Erickson", "Good", 350, "9781593271442", "Low-level programming and security concepts.", "book_062.jpg"],
  [0, "Technology", "Ghost in the Wires", "Kevin Mitnick", "Like New", 230, "9780316037723", "Memoir of famous security intrusions.", "book_063.jpg"],
  [0, "Technology", "Practical Malware Analysis", "Michael Sikorski", "Good", 430, "9781593272906", "Static and dynamic malware analysis.", "book_064.jpg"],
  [0, "Technology", "The Phoenix Project", "Gene Kim", "New", 260, "9781942788294", "DevOps and IT operations novel.", "book_065.jpg"],
  [0, "Technology", "Code Complete", "Steve McConnell", "Good", 375, "9780735619678", "Practical handbook of software construction.", "book_066.jpg"],
  [0, "Technology", "Structure and Interpretation of Computer Programs", "Harold Abelson", "Good", 390, "9780262510875", "Classic computer science fundamentals.", "book_067.jpg"],
  [0, "Technology", "Computer Systems: A Programmer's Perspective", "Randal E. Bryant", "Like New", 450, "9780134092669", "Hardware and systems view for programmers.", "book_068.jpg"],
  [0, "Technology", "Compilers: Principles, Techniques, and Tools", "Alfred V. Aho", "Good", 440, "9780321486813", "Lexical analysis, parsing, and code generation.", "book_069.jpg"],
  [0, "Technology", "Fluent Python", "Luciano Ramalho", "New", 385, "9781492056355", "Idiomatic and advanced Python programming.", "book_070.jpg"],
  [0, "Technology", "Automate the Boring Stuff with Python", "Al Sweigart", "New", 260, "9781593279929", "Practical automation scripts in Python.", "book_071.jpg"],
  [0, "Technology", "Effective Java", "Joshua Bloch", "Like New", 330, "9780134685991", "Best practices for the Java platform.", "book_072.jpg"],
  [0, "Technology", "Effective C++", "Scott Meyers", "Good", 315, "9780321334879", "Writing clean and safe C++ code.", "book_073.jpg"],
  [0, "Technology", "Head First Design Patterns", "Eric Freeman", "Like New", 340, "9781492078005", "Visual guide to software design patterns.", "book_074.jpg"],
  [0, "Technology", "The Mythical Man-Month", "Frederick P. Brooks Jr.", "Good", 245, "9780201835953", "Essays on software project management.", "book_075.jpg"],
  [0, "Technology", "Sandworm", "Andy Greenberg", "New", 255, "9780385544405", "Cyber warfare and infrastructure attacks.", "book_076.jpg"],

  [1, "Fiction", "White Nights", "Fyodor Dostoevsky", "New", 115, "9780241252086", "Short romantic novella set in St. Petersburg.", "book_077.jpg"],
  [1, "Fiction", "The Master and Margarita", "Mikhail Bulgakov", "Like New", 195, "9780679760801", "Satirical masterpiece blending realism and fantasy.", "book_078.jpg"],
  [1, "Fiction", "Fathers and Sons", "Ivan Turgenev", "Good", 155, "9780140449150", "Generational clash in 19th-century Russia.", "book_079.jpg"],
  [1, "Fiction", "Dead Souls", "Nikolai Gogol", "Acceptable", 165, "9780140448078", "Satirical journey across provincial Russia.", "book_080.jpg"],
  [1, "Fiction", "Pride and Prejudice", "Jane Austen", "New", 160, "9780141439518", "Classic novel of manners and marriage.", "book_081.jpg"],
  [1, "Fiction", "Sense and Sensibility", "Jane Austen", "Like New", 150, "9780141439662", "Two sisters navigating love and fortune.", "book_082.jpg"],
  [1, "Fiction", "Emma", "Jane Austen", "Good", 155, "9780141439587", "Comedy of manners by Jane Austen.", "book_083.jpg"],
  [1, "Fiction", "Wuthering Heights", "Emily Bronte", "Good", 165, "9780141439556", "Gothic tale on the Yorkshire moors.", "book_084.jpg"],
  [1, "Fiction", "Jane Eyre", "Charlotte Bronte", "Like New", 175, "9780141441146", "Coming-of-age classic by Charlotte Bronte.", "book_085.jpg"],
  [1, "Fiction", "Great Expectations", "Charles Dickens", "Good", 180, "9780141439563", "Pip's journey in Victorian England.", "book_086.jpg"],
  [1, "Fiction", "A Tale of Two Cities", "Charles Dickens", "Like New", 170, "9780141439600", "London and Paris before and during the revolution.", "book_087.jpg"],
  [1, "Fiction", "Oliver Twist", "Charles Dickens", "Good", 160, "9780141439747", "Classic novel of London street life.", "book_088.jpg"],
  [1, "Fiction", "The Count of Monte Cristo", "Alexandre Dumas", "Like New", 270, "9780140449266", "Epic tale of betrayal and retribution.", "book_089.jpg"],
  [1, "Fiction", "The Three Musketeers", "Alexandre Dumas", "Good", 210, "9780140449266", "Adventure classic of d'Artagnan and his friends.", "book_090.jpg"],
  [1, "Fiction", "Frankenstein", "Mary Shelley", "New", 140, "9780141439471", "Foundational gothic and sci-fi novel.", "book_091.jpg"],
  [1, "Fiction", "Dracula", "Bram Stoker", "Good", 150, "9780141439846", "Epistolary gothic classic by Bram Stoker.", "book_092.jpg"],
  [1, "Fiction", "Eleven Minutes", "Paulo Coelho", "Good", 145, "9780060589288", "Novel on self-discovery by Paulo Coelho.", "book_093.jpg"],
  [1, "Fiction", "The Kite Runner", "Khaled Hosseini", "Like New", 185, "9781594631931", "Story of friendship and redemption.", "book_094.jpg"],
  [1, "Fiction", "A Thousand Splendid Suns", "Khaled Hosseini", "New", 190, "9781594483851", "Generational story of resilience.", "book_095.jpg"],
  [1, "Fiction", "And the Mountains Echoed", "Khaled Hosseini", "Good", 180, "9781594632389", "Interconnected family stories across decades.", "book_096.jpg"],
  [1, "Fiction", "The Forty Rules of Love", "Elif Shafak", "Like New", 195, "9780143118527", "Novel weaving Rumi and Shams of Tabriz.", "book_097.jpg"],
  [1, "Fiction", "Norwegian Wood", "Haruki Murakami", "New", 175, "9780375704024", "Nostalgic coming-of-age novel in Tokyo.", "book_098.jpg"],
  [1, "Fiction", "Kafka on the Shore", "Haruki Murakami", "Like New", 215, "9781400079278", "Magical realism novel by Haruki Murakami.", "book_099.jpg"],
  [1, "Fiction", "1Q84", "Haruki Murakami", "Good", 270, "9780307476463", "Parallel reality novel in three books.", "book_100.jpg"],
  [1, "Fiction", "The Shadow of the Wind", "Carlos Ruiz Zafon", "Like New", 205, "9780143034902", "Mystery set in post-war Barcelona.", "book_101.jpg"],
  [1, "Fiction", "The Book Thief", "Markus Zusak", "Good", 190, "9780375842207", "Story of books and survival in Germany.", "book_102.jpg"],
  [1, "Fiction", "One Hundred Years of Solitude", "Gabriel Garcia Marquez", "Like New", 210, "9780060883287", "Landmark of magical realism.", "book_103.jpg"],
  [1, "Fiction", "Love in the Time of Cholera", "Gabriel Garcia Marquez", "Good", 185, "9780307389732", "Enduring romance across half a century.", "book_104.jpg"],
  [1, "Fiction", "The Catcher in the Rye", "J.D. Salinger", "Acceptable", 140, "9780316769488", "Holden Caulfield's classic narrative.", "book_105.jpg"],
  [1, "Fiction", "To Kill a Mockingbird", "Harper Lee", "Like New", 165, "9780060935467", "Classic novel of justice in the American South.", "book_106.jpg"],
  [1, "Fiction", "The Great Gatsby", "F. Scott Fitzgerald", "Good", 145, "9780743273565", "Jazz Age classic set on Long Island.", "book_107.jpg"],
  [1, "Fiction", "The Old Man and the Sea", "Ernest Hemingway", "New", 120, "9780684801223", "Novella of perseverance at sea.", "book_108.jpg"],
  [1, "Fiction", "The Plague", "Albert Camus", "Good", 155, "9780679720218", "Quarantine and solidarity in Oran.", "book_109.jpg"],
  [1, "Fiction", "The Trial", "Franz Kafka", "New", 145, "9780805209990", "Josef K. facing an unseen legal system.", "book_110.jpg"],
  [1, "Fiction", "The Metamorphosis", "Franz Kafka", "Like New", 110, "9780553213690", "Gregor Samsa's surreal transformation.", "book_111.jpg"],
  [1, "Fiction", "Dune", "Frank Herbert", "New", 290, "9780441172719", "Epic science fiction on the desert planet Arrakis.", "book_112.jpg"],
  [1, "Fiction", "Foundation", "Isaac Asimov", "Good", 195, "9780553293357", "Psychohistory and the galactic empire.", "book_113.jpg"],
  [1, "Fiction", "I, Robot", "Isaac Asimov", "Like New", 170, "9780553382563", "Stories exploring the Three Laws of Robotics.", "book_114.jpg"],
  [1, "Fiction", "The Three-Body Problem", "Cixin Liu", "New", 240, "9780765382030", "First contact sci-fi novel by Cixin Liu.", "book_115.jpg"],
  [1, "Fiction", "Project Hail Mary", "Andy Weir", "Like New", 250, "9780593135204", "Lone astronaut solving a survival crisis.", "book_116.jpg"],
  [1, "Fiction", "The Hobbit", "J.R.R. Tolkien", "Good", 210, "9780547928227", "Bilbo Baggins's adventure in Middle-earth.", "book_117.jpg"],
  [0, "Children", "Harry Potter and the Sorcerer's Stone", "J.K. Rowling", "Like New", 240, "9780590353427", "First book in the wizarding series.", "book_118.jpg"],
  [1, "Fiction", "Murder on the Orient Express", "Agatha Christie", "New", 150, "9780062693662", "Hercule Poirot investigates a train mystery.", "book_119.jpg"],

  [1, "Non-Fiction", "Deep Work", "Cal Newport", "New", 210, "9781455586691", "Rules for focused success in a distracted world.", "book_120.jpg"],
  [1, "Non-Fiction", "Digital Minimalism", "Cal Newport", "Like New", 195, "9780525536512", "Intentional technology use and focus.", "book_121.jpg"],
  [1, "Non-Fiction", "The 7 Habits of Highly Effective People", "Stephen R. Covey", "Good", 230, "9781982137274", "Principles of personal and interpersonal effectiveness.", "book_122.jpg"],
  [1, "Non-Fiction", "Mindset", "Carol S. Dweck", "Like New", 195, "9780345472328", "Growth mindset versus fixed mindset.", "book_123.jpg"],
  [1, "Non-Fiction", "The Power of Habit", "Charles Duhigg", "Good", 205, "9780812981605", "How habits form and can be changed.", "book_124.jpg"],
  [1, "Non-Fiction", "Can't Hurt Me", "David Goggins", "New", 240, "9781544512280", "Mental toughness and overcoming limits.", "book_125.jpg"],
  [1, "Non-Fiction", "The Subtle Art of Not Giving a F*ck", "Mark Manson", "Like New", 185, "9780062457714", "Counterintuitive approach to living a good life.", "book_126.jpg"],
  [1, "Non-Fiction", "Think and Grow Rich", "Napoleon Hill", "Good", 150, "9781585424337", "Classic personal achievement principles.", "book_127.jpg"],
  [1, "Non-Fiction", "How to Win Friends and Influence People", "Dale Carnegie", "Like New", 165, "9780671027032", "Communication and relationship fundamentals.", "book_128.jpg"],
  [1, "Non-Fiction", "Thinking, Fast and Slow", "Daniel Kahneman", "Good", 280, "9780374533557", "Two systems of thought and decision-making.", "book_129.jpg"],
  [1, "Non-Fiction", "Man's Search for Meaning", "Viktor E. Frankl", "New", 165, "9780807014271", "Logotherapy and finding purpose.", "book_130.jpg"],
  [1, "Non-Fiction", "Influence: The Psychology of Persuasion", "Robert B. Cialdini", "Like New", 235, "9780061241895", "Principles of persuasion and compliance.", "book_131.jpg"],
  [1, "Non-Fiction", "Surrounded by Idiots", "Thomas Erikson", "New", 175, "9781250179944", "Behavioral communication styles guide.", "book_132.jpg"],
  [1, "Non-Fiction", "Emotional Intelligence", "Daniel Goleman", "Good", 210, "9780553383713", "Why emotional intelligence matters.", "book_133.jpg"],
  [1, "Non-Fiction", "The Laws of Human Nature", "Robert Greene", "Like New", 290, "9780525428145", "Understanding human behavior and motives.", "book_134.jpg"],
  [1, "Non-Fiction", "The 48 Laws of Power", "Robert Greene", "Good", 280, "9780140280197", "Historical analysis of power dynamics.", "book_135.jpg"],
  [1, "Non-Fiction", "Letters from a Stoic", "Seneca", "New", 160, "9780140442106", "Moral letters on Stoic philosophy.", "book_136.jpg"],
  [1, "Non-Fiction", "The Republic", "Plato", "Good", 150, "9780140455113", "Socratic dialogue on justice and the state.", "book_137.jpg"],
  [1, "Non-Fiction", "Nicomachean Ethics", "Aristotle", "Like New", 165, "9780140449495", "Aristotle's treatise on virtue and flourishing.", "book_138.jpg"],
  [1, "Non-Fiction", "Sophie's World", "Jostein Gaarder", "Like New", 195, "9780374530716", "Novel introducing the history of philosophy.", "book_139.jpg"],
  [1, "Non-Fiction", "Being and Nothingness", "Jean-Paul Sartre", "Good", 235, "9780671867805", "Key text of existentialist phenomenology.", "book_140.jpg"],
  [1, "History", "Homo Deus", "Yuval Noah Harari", "New", 255, "9780062464347", "Future of humanity and technology.", "book_141.jpg"],
  [1, "History", "21 Lessons for the 21st Century", "Yuval Noah Harari", "Like New", 245, "9780525512172", "Contemporary global challenges and ideas.", "book_142.jpg"],
  [1, "History", "Guns, Germs, and Steel", "Jared Diamond", "Good", 270, "9780393317558", "Fates of human societies across geography.", "book_143.jpg"],
  [0, "Science", "Cosmos", "Carl Sagan", "Like New", 240, "9780345539434", "Astronomy, science, and cosmic perspective.", "book_144.jpg"],
  [0, "Science", "Astrophysics for People in a Hurry", "Neil deGrasse Tyson", "New", 180, "9780393609394", "Accessible guide to the universe.", "book_145.jpg"],
  [0, "Science", "The Selfish Gene", "Richard Dawkins", "Good", 215, "9780198788607", "Gene-centered view of evolution.", "book_146.jpg"],
  [1, "Non-Fiction", "Rich Dad Poor Dad", "Robert T. Kiyosaki", "Acceptable", 175, "9781612680194", "Personal finance and asset building.", "book_147.jpg"],
  [1, "Non-Fiction", "The Psychology of Money", "Morgan Housel", "Like New", 215, "9780857197689", "Timeless lessons on wealth and behavior.", "book_148.jpg"],
  [1, "Non-Fiction", "Zero to One", "Peter Thiel", "New", 205, "9780804139298", "Notes on startups and building the future.", "book_149.jpg"],
  [1, "Non-Fiction", "The Lean Startup", "Eric Ries", "Good", 225, "9780307887894", "Continuous innovation and validated learning.", "book_150.jpg"],
];

(async () => {
  try {
    for (const name of ["Fiction", "Non-Fiction", "Science", "Technology", "Education", "History", "Children", "Other"])
      await db.query("INSERT IGNORE INTO categories (name) VALUES (?)", [name]);
    const [[a]] = await db.query("SELECT COUNT(*) AS n FROM admins");
    if (!a.n) { await createAdmin(ADMIN.username, ADMIN.password); console.log(`Admin created: ${ADMIN.username} / ${ADMIN.password}`); }
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const ids = [];
    for (const [name, email, login_id, phone, address] of SELLERS) {
      await db.query("INSERT IGNORE INTO users (name, email, login_id, password_hash, phone, address) VALUES (?, ?, ?, ?, ?, ?)",
        [name, email, login_id, hash, phone, address]);
      ids.push((await db.query("SELECT id FROM users WHERE login_id = ?", [login_id]))[0][0].id);
    }
    fs.mkdirSync(env.uploadDir, { recursive: true });
    let added = 0;
    for (let i = 0; i < BOOKS.length; i++) {
      const [s, cat, title, author, cond, price, isbn, desc, cover] = BOOKS[i];
      const [[exists]] = await db.query("SELECT id FROM books WHERE title = ? AND seller_id = ?", [title, ids[s]]);
      if (exists) continue;
      const srcCover = fs.existsSync(path.join(__dirname, "..", "seed-assets", cover))
        ? cover
        : `cover${(i % 7) + 1}.png`;
      const file = `seed-${srcCover}`;
      fs.copyFileSync(path.join(__dirname, "..", "seed-assets", srcCover), path.join(env.uploadDir, file));
      const [[c]] = await db.query("SELECT id FROM categories WHERE name = ?", [cat]);
      await db.query(
        "INSERT INTO books (seller_id, category_id, title, author, isbn, description, book_condition, price, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [ids[s], c.id, title, author, isbn, desc, cond, price, `/uploads/${file}`]);
      added++;
    }
    console.log(`Seed done. Sample books added: ${added}. Total in list: ${BOOKS.length}. Demo users (password ${DEMO_PASSWORD}): demo_seller1, demo_seller2, demo_buyer`);
  } catch (e) {
    console.error("Seed failed:", e.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
