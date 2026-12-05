const API = 'http://localhost:5000/api';

const books150 = [
  // الكتب والروايات اللي طلبتيها بالاسم (44 كتاب)
  { title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', price: 220, condition: 'Good', category: 'Fiction', isbn: '9780143107637' },
  { title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky', price: 260, condition: 'Like New', category: 'Fiction', isbn: '9780374528379' },
  { title: '1984', author: 'George Orwell', price: 140, condition: 'Like New', category: 'Fiction', isbn: '9780451524935' },
  { title: 'The Stranger', author: 'Albert Camus', price: 130, condition: 'New', category: 'Philosophy', isbn: '9780679720201' },
  { title: 'Notes from Underground', author: 'Fyodor Dostoevsky', price: 135, condition: 'New', category: 'Fiction', isbn: '9780679734529' },
  { title: 'The Prince', author: 'Niccolo Machiavelli', price: 145, condition: 'Like New', category: 'Philosophy', isbn: '9780140449150' },
  { title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', price: 170, condition: 'New', category: 'Fiction', isbn: '9780141439570' },
  { title: 'Kali Linux Revealed', author: 'Raphael Hertzog', price: 360, condition: 'Like New', category: 'Technology', isbn: '9780997676105' },
  { title: 'The Pragmatic Programmer', author: 'Andrew Hunt', price: 350, condition: 'New', category: 'Technology', isbn: '9780135957059' },
  { title: 'Design Patterns', author: 'Erich Gamma', price: 380, condition: 'Good', category: 'Technology', isbn: '9780201633610' },
  { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', price: 480, condition: 'Good', category: 'Technology', isbn: '9780262033848' },
  { title: 'The C Programming Language', author: 'Brian W. Kernighan', price: 290, condition: 'Like New', category: 'Technology', isbn: '9780131103627' },
  { title: 'Python Crash Course', author: 'Eric Matthes', price: 280, condition: 'New', category: 'Technology', isbn: '9781593279288' },
  { title: 'Eloquent JavaScript', author: 'Marijn Haverbeke', price: 245, condition: 'Like New', category: 'Technology', isbn: '9781593279509' },
  { title: "You Don't Know JS Yet", author: 'Kyle Simpson', price: 220, condition: 'New', category: 'Technology', isbn: '9781091210097' },
  { title: 'Social Engineering: The Science of Human Hacking', author: 'Christopher Hadnagy', price: 340, condition: 'Like New', category: 'Technology', isbn: '9781119433385' },
  { title: 'The Art of Invisibility', author: 'Kevin Mitnick', price: 310, condition: 'New', category: 'Technology', isbn: '9780316380508' },
  { title: 'The Code Book', author: 'Simon Singh', price: 265, condition: 'Good', category: 'Technology', isbn: '9780385495325' },
  { title: 'Algorithms to Live By', author: 'Brian Christian', price: 250, condition: 'Like New', category: 'Technology', isbn: '9781627790369' },
  { title: 'Superintelligence', author: 'Nick Bostrom', price: 295, condition: 'Good', category: 'Technology', isbn: '9780199678112' },
  { title: 'The Master Algorithm', author: 'Pedro Domingos', price: 275, condition: 'Like New', category: 'Technology', isbn: '9780465065707' },
  { title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell', price: 470, condition: 'Good', category: 'Technology', isbn: '9780134610993' },
  { title: 'Operating System Concepts', author: 'Abraham Silberschatz', price: 410, condition: 'Good', category: 'Technology', isbn: '9781119800361' },
  { title: 'Database System Concepts', author: 'Abraham Silberschatz', price: 395, condition: 'Good', category: 'Technology', isbn: '9780078022159' },
  { title: 'The Idiot', author: 'Fyodor Dostoevsky', price: 210, condition: 'Good', category: 'Fiction', isbn: '9780375702242' },
  { title: 'Demons', author: 'Fyodor Dostoevsky', price: 230, condition: 'Like New', category: 'Fiction', isbn: '9780679734512' },
  { title: 'The Gambler', author: 'Fyodor Dostoevsky', price: 135, condition: 'New', category: 'Fiction', isbn: '9780486290812' },
  { title: 'The House of the Dead', author: 'Fyodor Dostoevsky', price: 165, condition: 'Good', category: 'Fiction', isbn: '9780140444568' },
  { title: 'The Death of Ivan Ilyich', author: 'Leo Tolstoy', price: 120, condition: 'New', category: 'Fiction', isbn: '9780553210354' },
  { title: 'Anna Karenina', author: 'Leo Tolstoy', price: 245, condition: 'Like New', category: 'Fiction', isbn: '9780143035008' },
  { title: 'War and Peace', author: 'Leo Tolstoy', price: 310, condition: 'Good', category: 'Fiction', isbn: '9781400079988' },
  { title: 'The Myth of Sisyphus', author: 'Albert Camus', price: 145, condition: 'New', category: 'Philosophy', isbn: '9780679733737' },
  { title: 'Don Quixote', author: 'Miguel de Cervantes', price: 260, condition: 'Good', category: 'Fiction', isbn: '9780060934347' },
  { title: 'Les Misérables', author: 'Victor Hugo', price: 285, condition: 'Like New', category: 'Fiction', isbn: '9780451419439' },
  { title: 'Brave New World', author: 'Aldous Huxley', price: 165, condition: 'Like New', category: 'Sci-Fi', isbn: '9780060850524' },
  { title: 'Fahrenheit 451', author: 'Ray Bradbury', price: 155, condition: 'Good', category: 'Sci-Fi', isbn: '9781451673319' },
  { title: 'Animal Farm', author: 'George Orwell', price: 110, condition: 'New', category: 'Fiction', isbn: '9780451526342' },
  { title: 'Lord of the Flies', author: 'William Golding', price: 145, condition: 'Good', category: 'Fiction', isbn: '9780399501487' },
  { title: 'A Clockwork Orange', author: 'Anthony Burgess', price: 155, condition: 'Like New', category: 'Sci-Fi', isbn: '9780393312836' },
  { title: 'The Divine Comedy', author: 'Dante Alighieri', price: 230, condition: 'Like New', category: 'Fiction', isbn: '9780142437223' },
  { title: 'Meditations', author: 'Marcus Aurelius', price: 155, condition: 'Like New', category: 'Self-Help', isbn: '9780812968255' },
  { title: 'The Art of War', author: 'Sun Tzu', price: 130, condition: 'New', category: 'Self-Help', isbn: '9781590302255' },
  { title: 'Thus Spoke Zarathustra', author: 'Friedrich Nietzsche', price: 185, condition: 'Good', category: 'Philosophy', isbn: '9780140441185' },
  { title: 'Beyond Good and Evil', author: 'Friedrich Nietzsche', price: 175, condition: 'Like New', category: 'Philosophy', isbn: '9780679724650' },

  // تكملة البرمجة والأمن السيبراني والذكاء الاصطناعي (26 كتاب)
  { title: 'Clean Code', author: 'Robert C. Martin', price: 320, condition: 'Like New', category: 'Technology', isbn: '9780132350884' },
  { title: 'Clean Architecture', author: 'Robert C. Martin', price: 310, condition: 'New', category: 'Technology', isbn: '9780134494166' },
  { title: 'Refactoring', author: 'Martin Fowler', price: 360, condition: 'Like New', category: 'Technology', isbn: '9780134757599' },
  { title: 'Grokking Algorithms', author: 'Aditya Bhargava', price: 275, condition: 'New', category: 'Technology', isbn: '9781617292231' },
  { title: 'Cracking the Coding Interview', author: 'Gayle Laakmann McDowell', price: 340, condition: 'Like New', category: 'Technology', isbn: '9780984782857' },
  { title: 'System Design Interview', author: 'Alex Xu', price: 330, condition: 'New', category: 'Technology', isbn: '9781736049112' },
  { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', price: 420, condition: 'New', category: 'Technology', isbn: '9781449373320' },
  { title: 'Computer Networking: A Top-Down Approach', author: 'James Kurose', price: 390, condition: 'Like New', category: 'Technology', isbn: '9780136681557' },
  { title: 'Hands-On Machine Learning', author: 'Aurelien Geron', price: 440, condition: 'New', category: 'Technology', isbn: '9781492032649' },
  { title: 'Deep Learning', author: 'Ian Goodfellow', price: 460, condition: 'Like New', category: 'Technology', isbn: '9780262035613' },
  { title: 'The Web Application Hackers Handbook', author: 'Dafydd Stuttard', price: 410, condition: 'Like New', category: 'Technology', isbn: '9781118026472' },
  { title: 'Hacking: The Art of Exploitation', author: 'Jon Erickson', price: 350, condition: 'Good', category: 'Technology', isbn: '9781593271442' },
  { title: 'Ghost in the Wires', author: 'Kevin Mitnick', price: 230, condition: 'Like New', category: 'Technology', isbn: '9780316037723' },
  { title: 'Practical Malware Analysis', author: 'Michael Sikorski', price: 430, condition: 'Good', category: 'Technology', isbn: '9781593272906' },
  { title: 'The Phoenix Project', author: 'Gene Kim', price: 260, condition: 'New', category: 'Technology', isbn: '9781942788294' },
  { title: 'Code Complete', author: 'Steve McConnell', price: 375, condition: 'Good', category: 'Technology', isbn: '9780735619678' },
  { title: 'Structure and Interpretation of Computer Programs', author: 'Harold Abelson', price: 390, condition: 'Good', category: 'Technology', isbn: '9780262510875' },
  { title: 'Computer Systems: A Programmers Perspective', author: 'Randal E. Bryant', price: 450, condition: 'Like New', category: 'Technology', isbn: '9780134092669' },
  { title: 'Compilers: Principles, Techniques, and Tools', author: 'Alfred V. Aho', price: 440, condition: 'Good', category: 'Technology', isbn: '9780321486813' },
  { title: 'Fluent Python', author: 'Luciano Ramalho', price: 385, condition: 'New', category: 'Technology', isbn: '9781492056355' },
  { title: 'Automate the Boring Stuff with Python', author: 'Al Sweigart', price: 260, condition: 'New', category: 'Technology', isbn: '9781593279929' },
  { title: 'Effective Java', author: 'Joshua Bloch', price: 330, condition: 'Like New', category: 'Technology', isbn: '9780134685991' },
  { title: 'Effective C++', author: 'Scott Meyers', price: 315, condition: 'Good', category: 'Technology', isbn: '9780321334879' },
  { title: 'Head First Design Patterns', author: 'Eric Freeman', price: 340, condition: 'Like New', category: 'Technology', isbn: '9781492078005' },
  { title: 'The Mythical Man-Month', author: 'Frederick P. Brooks Jr.', price: 245, condition: 'Good', category: 'Technology', isbn: '9780201835953' },
  { title: 'Sandworm', author: 'Andy Greenberg', price: 255, condition: 'New', category: 'Technology', isbn: '9780385544405' },

  // تكملة الروايات العالمية والكلاسيكيات والخيال العلمي (45 رواية)
  { title: 'White Nights', author: 'Fyodor Dostoevsky', price: 115, condition: 'New', category: 'Fiction', isbn: '9780241252086' },
  { title: 'The Master and Margarita', author: 'Mikhail Bulgakov', price: 195, condition: 'Like New', category: 'Fiction', isbn: '9780679760801' },
  { title: 'Fathers and Sons', author: 'Ivan Turgenev', price: 155, condition: 'Good', category: 'Fiction', isbn: '9780140449150' },
  { title: 'Dead Souls', author: 'Nikolai Gogol', price: 165, condition: 'Acceptable', category: 'Fiction', isbn: '9780140448078' },
  { title: 'Pride and Prejudice', author: 'Jane Austen', price: 160, condition: 'New', category: 'Fiction', isbn: '9780141439518' },
  { title: 'Sense and Sensibility', author: 'Jane Austen', price: 150, condition: 'Like New', category: 'Fiction', isbn: '9780141439662' },
  { title: 'Emma', author: 'Jane Austen', price: 155, condition: 'Good', category: 'Fiction', isbn: '9780141439587' },
  { title: 'Wuthering Heights', author: 'Emily Bronte', price: 165, condition: 'Good', category: 'Fiction', isbn: '9780141439556' },
  { title: 'Jane Eyre', author: 'Charlotte Bronte', price: 175, condition: 'Like New', category: 'Fiction', isbn: '9780141441146' },
  { title: 'Great Expectations', author: 'Charles Dickens', price: 180, condition: 'Good', category: 'Fiction', isbn: '9780141439563' },
  { title: 'A Tale of Two Cities', author: 'Charles Dickens', price: 170, condition: 'Like New', category: 'Fiction', isbn: '9780141439600' },
  { title: 'Oliver Twist', author: 'Charles Dickens', price: 160, condition: 'Good', category: 'Fiction', isbn: '9780141439747' },
  { title: 'The Count of Monte Cristo', author: 'Alexandre Dumas', price: 270, condition: 'Like New', category: 'Fiction', isbn: '9780140449266' },
  { title: 'The Three Musketeers', author: 'Alexandre Dumas', price: 210, condition: 'Good', category: 'Fiction', isbn: '9780140449266' },
  { title: 'Frankenstein', author: 'Mary Shelley', price: 140, condition: 'New', category: 'Sci-Fi', isbn: '9780141439471' },
  { title: 'Dracula', author: 'Bram Stoker', price: 150, condition: 'Good', category: 'Fiction', isbn: '9780141439846' },
  { title: 'The Little Prince', author: 'Antoine de Saint-Exupery', price: 220, condition: 'Good', category: 'Fiction', isbn: '9780156012195' },
  { title: 'The Alchemist', author: 'Paulo Coelho', price: 140, condition: 'Like New', category: 'Fiction', isbn: '9780062315007' },
  { title: 'Eleven Minutes', author: 'Paulo Coelho', price: 145, condition: 'Good', category: 'Fiction', isbn: '9780060589288' },
  { title: 'The Kite Runner', author: 'Khaled Hosseini', price: 185, condition: 'Like New', category: 'Fiction', isbn: '9781594631931' },
  { title: 'A Thousand Splendid Suns', author: 'Khaled Hosseini', price: 190, condition: 'New', category: 'Fiction', isbn: '9781594483851' },
  { title: 'And the Mountains Echoed', author: 'Khaled Hosseini', price: 180, condition: 'Good', category: 'Fiction', isbn: '9781594632389' },
  { title: 'The Forty Rules of Love', author: 'Elif Shafak', price: 195, condition: 'Like New', category: 'Fiction', isbn: '9780143118527' },
  { title: 'Norwegian Wood', author: 'Haruki Murakami', price: 175, condition: 'New', category: 'Fiction', isbn: '9780375704024' },
  { title: 'Kafka on the Shore', author: 'Haruki Murakami', price: 215, condition: 'Like New', category: 'Fiction', isbn: '9781400079278' },
  { title: '1Q84', author: 'Haruki Murakami', price: 270, condition: 'Good', category: 'Fiction', isbn: '9780307476463' },
  { title: 'The Shadow of the Wind', author: 'Carlos Ruiz Zafon', price: 205, condition: 'Like New', category: 'Fiction', isbn: '9780143034902' },
  { title: 'The Book Thief', author: 'Markus Zusak', price: 190, condition: 'Good', category: 'Fiction', isbn: '9780375842207' },
  { title: 'One Hundred Years of Solitude', author: 'Gabriel Garcia Marquez', price: 210, condition: 'Like New', category: 'Fiction', isbn: '9780060883287' },
  { title: 'Love in the Time of Cholera', author: 'Gabriel Garcia Marquez', price: 185, condition: 'Good', category: 'Fiction', isbn: '9780307389732' },
  { title: 'The Catcher in the Rye', author: 'J.D. Salinger', price: 140, condition: 'Acceptable', category: 'Fiction', isbn: '9780316769488' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', price: 165, condition: 'Like New', category: 'Fiction', isbn: '9780060935467' },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', price: 145, condition: 'Good', category: 'Fiction', isbn: '9780743273565' },
  { title: 'The Old Man and the Sea', author: 'Ernest Hemingway', price: 120, condition: 'New', category: 'Fiction', isbn: '9780684801223' },
  { title: 'The Plague', author: 'Albert Camus', price: 155, condition: 'Good', category: 'Philosophy', isbn: '9780679720218' },
  { title: 'The Trial', author: 'Franz Kafka', price: 145, condition: 'New', category: 'Fiction', isbn: '9780805209990' },
  { title: 'The Metamorphosis', author: 'Franz Kafka', price: 110, condition: 'Like New', category: 'Fiction', isbn: '9780553213690' },
  { title: 'Dune', author: 'Frank Herbert', price: 290, condition: 'New', category: 'Sci-Fi', isbn: '9780441172719' },
  { title: 'Foundation', author: 'Isaac Asimov', price: 195, condition: 'Good', category: 'Sci-Fi', isbn: '9780553293357' },
  { title: 'I, Robot', author: 'Isaac Asimov', price: 170, condition: 'Like New', category: 'Sci-Fi', isbn: '9780553382563' },
  { title: 'The Three-Body Problem', author: 'Cixin Liu', price: 240, condition: 'New', category: 'Sci-Fi', isbn: '9780765382030' },
  { title: 'Project Hail Mary', author: 'Andy Weir', price: 250, condition: 'Like New', category: 'Sci-Fi', isbn: '9780593135204' },
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 210, condition: 'Good', category: 'Fantasy', isbn: '9780547928227' },
  { title: 'Harry Potter and the Sorcerers Stone', author: 'J.K. Rowling', price: 240, condition: 'Like New', category: 'Fantasy', isbn: '9780590353427' },
  { title: 'Murder on the Orient Express', author: 'Agatha Christie', price: 150, condition: 'New', category: 'Mystery', isbn: '9780062693662' },

  // تكملة تطوير الذات وعلم النفس والفلسفة والتاريخ والأعمال (35 كتاب)
  { title: 'Atomic Habits', author: 'James Clear', price: 140, condition: 'Good', category: 'Self-Help', isbn: '9780735211292' },
  { title: 'Deep Work', author: 'Cal Newport', price: 210, condition: 'New', category: 'Self-Help', isbn: '9781455586691' },
  { title: 'Digital Minimalism', author: 'Cal Newport', price: 195, condition: 'Like New', category: 'Self-Help', isbn: '9780525536512' },
  { title: 'The 7 Habits of Highly Effective People', author: 'Stephen R. Covey', price: 230, condition: 'Good', category: 'Self-Help', isbn: '9781982137274' },
  { title: 'Mindset', author: 'Carol S. Dweck', price: 195, condition: 'Like New', category: 'Self-Help', isbn: '9780345472328' },
  { title: 'The Power of Habit', author: 'Charles Duhigg', price: 205, condition: 'Good', category: 'Self-Help', isbn: '9780812981605' },
  { title: 'Can’t Hurt Me', author: 'David Goggins', price: 240, condition: 'New', category: 'Self-Help', isbn: '9781544512280' },
  { title: 'The Subtle Art of Not Giving a F*ck', author: 'Mark Manson', price: 185, condition: 'Like New', category: 'Self-Help', isbn: '9780062457714' },
  { title: 'Think and Grow Rich', author: 'Napoleon Hill', price: 150, condition: 'Good', category: 'Self-Help', isbn: '9781585424337' },
  { title: 'How to Win Friends and Influence People', author: 'Dale Carnegie', price: 165, condition: 'Like New', category: 'Self-Help', isbn: '9780671027032' },
  { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', price: 280, condition: 'Good', category: 'Psychology', isbn: '9780374533557' },
  { title: 'Mans Search for Meaning', author: 'Viktor E. Frankl', price: 165, condition: 'New', category: 'Psychology', isbn: '9780807014271' },
  { title: 'Influence', author: 'Robert B. Cialdini', price: 235, condition: 'Like New', category: 'Psychology', isbn: '9780061241895' },
  { title: 'Surrounded by Idiots', author: 'Thomas Erikson', price: 175, condition: 'New', category: 'Psychology', isbn: '9781250179944' },
  { title: 'Emotional Intelligence', author: 'Daniel Goleman', price: 210, condition: 'Good', category: 'Psychology', isbn: '9780553383713' },
  { title: 'The Laws of Human Nature', author: 'Robert Greene', price: 290, condition: 'Like New', category: 'Psychology', isbn: '9780525428145' },
  { title: 'The 48 Laws of Power', author: 'Robert Greene', price: 280, condition: 'Good', category: 'Psychology', isbn: '9780140280197' },
  { title: 'Letters from a Stoic', author: 'Seneca', price: 160, condition: 'New', category: 'Philosophy', isbn: '9780140442106' },
  { title: 'The Republic', author: 'Plato', price: 150, condition: 'Good', category: 'Philosophy', isbn: '9780140455113' },
  { title: 'Nicomachean Ethics', author: 'Aristotle', price: 165, condition: 'Like New', category: 'Philosophy', isbn: '9780140449495' },
  { title: 'Sophies World', author: 'Jostein Gaarder', price: 195, condition: 'Like New', category: 'Philosophy', isbn: '9780374530716' },
  { title: 'Being and Nothingness', author: 'Jean-Paul Sartre', price: 235, condition: 'Good', category: 'Philosophy', isbn: '9780671867805' },
  { title: 'Sapiens', author: 'Yuval Noah Harari', price: 260, condition: 'Like New', category: 'History', isbn: '9780062316097' },
  { title: 'Homo Deus', author: 'Yuval Noah Harari', price: 255, condition: 'New', category: 'History', isbn: '9780062464347' },
  { title: '21 Lessons for the 21st Century', author: 'Yuval Noah Harari', price: 245, condition: 'Like New', category: 'History', isbn: '9780525512172' },
  { title: 'Guns, Germs, and Steel', author: 'Jared Diamond', price: 270, condition: 'Good', category: 'History', isbn: '9780393317558' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', price: 225, condition: 'Good', category: 'Science', isbn: '9780553380163' },
  { title: 'Cosmos', author: 'Carl Sagan', price: 240, condition: 'Like New', category: 'Science', isbn: '9780345539434' },
  { title: 'Astrophysics for People in a Hurry', author: 'Neil deGrasse Tyson', price: 180, condition: 'New', category: 'Science', isbn: '9780393609394' },
  { title: 'The Selfish Gene', author: 'Richard Dawkins', price: 215, condition: 'Good', category: 'Science', isbn: '9780198788607' },
  { title: 'Rich Dad Poor Dad', author: 'Robert T. Kiyosaki', price: 175, condition: 'Acceptable', category: 'Business', isbn: '9781612680194' },
  { title: 'The Psychology of Money', author: 'Morgan Housel', price: 215, condition: 'Like New', category: 'Business', isbn: '9780857197689' },
  { title: 'Zero to One', author: 'Peter Thiel', price: 205, condition: 'New', category: 'Business', isbn: '9780804139298' },
  { title: 'The Lean Startup', author: 'Eric Ries', price: 225, condition: 'Good', category: 'Business', isbn: '9780307887894' },
  { title: 'Start with Why', author: 'Simon Sinek', price: 195, condition: 'Like New', category: 'Business', isbn: '9781591846444' },
];

async function fetchOpenLibraryCover(book) {
  try {
    const res1 = await fetch(`https://covers.openlibrary.org/b/isbn/${book.isbn}-M.jpg?default=false`);
    if (res1.ok) {
      const buf = Buffer.from(await res1.arrayBuffer());
      if (buf.length > 2500) return buf;
    }

    const q = encodeURIComponent(`${book.title} ${book.author}`);
    const searchRes = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=3`);
    if (searchRes.ok) {
      const data = await searchRes.json();
      const doc = (data.docs || []).find((d) => d.cover_i);
      if (doc?.cover_i) {
        const res2 = await fetch(`https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`);
        if (res2.ok) {
          const buf = Buffer.from(await res2.arrayBuffer());
          if (buf.length > 2500) return buf;
        }
      }
    }
  } catch {}
  return null;
}

async function run() {
  const loginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login_id: 'farah_reader', password: 'Password123' }),
  });
  const { token } = await loginRes.json();
  if (!token) throw new Error('تأكدي إن السيرفر شغال على بورت 5000.');

  const catsRes = await fetch(`${API}/books/categories`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const categories = await catsRes.json();
  const defaultCatId = categories[0]?.id || 1;

  // جلب كل الكتب الموجودة بالفعل لتجنب التكرار وتوفير الباقة
  const existingTitles = new Set();
  let p = 1;
  while (true) {
    const res = await fetch(`${API}/books/mine?page=${p}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    const items = data.items || [];
    items.forEach((item) => existingTitles.add(item.title.toLowerCase()));
    if (p >= (data.pages || 1)) break;
    p++;
  }

  console.log(`Already in database: ${existingTitles.size} books.`);

  let added = 0;
  for (let i = 0; i < books150.length; i++) {
    const b = books150[i];
    if (existingTitles.has(b.title.toLowerCase())) continue;

    const coverBuf = await fetchOpenLibraryCover(b);
    if (!coverBuf) {
      console.log(`Skipped (no cover): ${b.title}`);
      continue;
    }

    const matchedCat = categories.find(
      (c) =>
        c.name.toLowerCase().includes(b.category.toLowerCase()) ||
        b.category.toLowerCase().includes(c.name.toLowerCase())
    );
    const catId = matchedCat ? matchedCat.id : categories[i % categories.length]?.id || defaultCatId;

    const form = new FormData();
    form.append('title', b.title);
    form.append('author', b.author);
    form.append('category_id', String(catId));
    form.append('book_condition', b.condition);
    form.append('price', String(b.price));
    form.append('isbn', b.isbn);
    form.append('description', `${b.title} by ${b.author} — ${b.condition} condition.`);
    form.append('image', new Blob([coverBuf], { type: 'image/jpeg' }), `${b.title.replace(/\W+/g, '_')}.jpg`);

    const res = await fetch(`${API}/books`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (res.ok) {
      added++;
      existingTitles.add(b.title.toLowerCase());
    }
    console.log(`[Total: ${existingTitles.size}/150] ${b.title} -> ${res.status}`);
  }

  console.log(`\nDone! Added ${added} new books. Total in catalog: ${existingTitles.size}.`);
}

run().catch(console.error);