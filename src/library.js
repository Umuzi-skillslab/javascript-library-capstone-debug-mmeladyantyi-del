import { formatCurrency, isNonEmptyString, normaliseText } from './utils.js';

export const LATE_FEE_PER_DAY = 0.5;
export const MAX_BOOKS_PER_MEMBER = 5;
export const PREMIUM_BOOK_LIMIT = 10;
export const books = [];
export const members = [];

const validCopies = (copies) => Number.isInteger(copies) && copies >= 0;

export class Book {
  constructor(isbn, title, author, year, copies = 1, category = 'fiction') {
    if (!isNonEmptyString(isbn) || !isNonEmptyString(title) || !isNonEmptyString(author)) throw new TypeError('ISBN, title, and author must be non-empty strings.');
    if (!Number.isInteger(year) || !validCopies(copies)) throw new TypeError('Year must be an integer and copies must be a non-negative integer.');
    this.isbn = isbn.trim(); this.title = title.trim(); this.author = author.trim(); this.year = year;
    this.category = isNonEmptyString(category) ? category.trim().toLowerCase() : 'uncategorised';
    this.totalCopies = copies; this.availableCopies = copies; this.checkedOut = [];
  }
  isAvailable() { return this.availableCopies > 0; }
  getInfo() { return `${this.title} by ${this.author} (${this.year}) — ${this.availableCopies}/${this.totalCopies} available`; }
  checkOut(memberId, checkedOutAt = new Date().toISOString()) {
    if (!isNonEmptyString(String(memberId)) || !this.isAvailable()) return false;
    this.availableCopies -= 1; this.checkedOut.push({ memberId: String(memberId), checkedOutAt }); return true;
  }
  returnCopy(memberId) {
    const index = this.checkedOut.findIndex(({ memberId: id }) => id === String(memberId));
    if (index === -1) return false;
    this.checkedOut.splice(index, 1); this.availableCopies = Math.min(this.availableCopies + 1, this.totalCopies); return true;
  }
}

export class DigitalBook extends Book {
  constructor(isbn, title, author, year, fileSize, format, category = 'digital') {
    super(isbn, title, author, year, 1, category);
    if (!Number.isFinite(Number(fileSize)) || !isNonEmptyString(format)) throw new TypeError('File size must be numeric and format must be a non-empty string.');
    this.fileSize = Number(fileSize); this.format = format.trim().toUpperCase(); this.downloads = 0;
  }
  download(memberId) { if (!isNonEmptyString(String(memberId))) return false; this.downloads += 1; this.checkedOut.push({ memberId: String(memberId), checkedOutAt: new Date().toISOString(), digital: true }); return true; }
  checkOut(memberId) { return this.download(memberId); }
}

export class Member {
  constructor(id, name, email, membershipType = 'standard', joinDate = new Date().toISOString()) {
    if (!isNonEmptyString(String(id)) || !isNonEmptyString(name) || !isNonEmptyString(email)) throw new TypeError('ID, name, and email must be non-empty strings.');
    this.id = String(id); this.name = name.trim(); this.email = email.trim(); this.membershipType = membershipType;
    this.joinDate = new Date(joinDate).toISOString(); this.borrowedBooks = [];
  }
  canBorrow() { return this.borrowedBooks.length < MAX_BOOKS_PER_MEMBER; }
  getMembershipDuration(today = new Date()) { return Math.max(0, Math.floor((new Date(today).getTime() - new Date(this.joinDate).getTime()) / 86_400_000)); }
  getMemberInfo() { const { id, name, email, membershipType } = this; return `${name} (${id}) — ${membershipType}; ${email}`; }
}
export class PremiumMember extends Member {
  constructor(id, name, email, joinDate) { super(id, name, email, 'premium', joinDate); this.benefits = ['Extended borrowing limit', 'Priority support']; }
  canBorrow() { return this.borrowedBooks.length < PREMIUM_BOOK_LIMIT; }
}

export function searchBooksByCategory(bookList, category, index = 0) {
  if (!Array.isArray(bookList) || !isNonEmptyString(category) || index >= bookList.length) return [];
  const book = bookList[index]; const remaining = searchBooksByCategory(bookList, category, index + 1);
  return book?.category === normaliseText(category) ? [book, ...remaining] : remaining;
}
export function countBorrowingRecords(bookList, index = 0) {
  if (!Array.isArray(bookList) || index >= bookList.length) return 0;
  return (Array.isArray(bookList[index]?.checkedOut) ? bookList[index].checkedOut.length : 0) + countBorrowingRecords(bookList, index + 1);
}
export const getBooksByAuthor = (authorName, collection = books) => Array.isArray(collection) && isNonEmptyString(authorName) ? collection.filter(({ author }) => normaliseText(author) === normaliseText(authorName)) : [];
export const searchBooks = (term, collection = books) => Array.isArray(collection) ? collection.filter(({ title, author, isbn }) => [title, author, isbn].some((value) => normaliseText(value).includes(normaliseText(term)))) : [];
export const calculateTotalLateFees = (memberRecord) => !Array.isArray(memberRecord?.overdueBooks) ? 0 : formatCurrency(memberRecord.overdueBooks.reduce((total, { daysLate = 0 }) => total + Math.max(0, Number(daysLate) || 0) * LATE_FEE_PER_DAY, 0));
export const combineBookCollections = (...collections) => collections.flatMap((collection) => Array.isArray(collection) ? [...collection] : []);
export function addMultipleBooks(...newBooks) { const validBooks = newBooks.filter((book) => book instanceof Book); books.push(...validBooks); return validBooks.length; }
export function updateMemberInfo(member, updates = {}) { if (!(member instanceof Member) || !updates || typeof updates !== 'object') return null; const { name = member.name, email = member.email, membershipType = member.membershipType } = updates; if (!isNonEmptyString(name) || !isNonEmptyString(email)) return null; Object.assign(member, { name: name.trim(), email: email.trim(), membershipType }); return member; }
export const findMemberById = (id) => members.find(({ id: memberId }) => memberId === String(id)) ?? null;
export const findBookByISBN = (isbn) => books.find(({ isbn: bookIsbn }) => bookIsbn === String(isbn)) ?? null;
export function addMember(member) {
  if (!(member instanceof Member) || findMemberById(member.id)) return false;
  members.push(member); LibraryStats.updateStats(); return true;
}
export function borrowBook(memberId, isbn) {
  try { if (!isNonEmptyString(String(memberId)) || !isNonEmptyString(String(isbn))) return false; const member = findMemberById(memberId); const book = findBookByISBN(isbn); if (!member || !book || !member.canBorrow() || !book.checkOut(member.id)) return false; member.borrowedBooks.push(book.isbn); LibraryStats.updateStats(); return true; }
  catch (error) { console.error(`Could not borrow book: ${error.message}`); return false; }
}
export function processReturnQueue(queue) { if (!Array.isArray(queue)) return []; const processed = []; for (const item of queue) processed.push(`Processing return: ${item}`); return processed; }
export function findOverdueBooks(daysOverdue = 14, collection = books) { if (!Array.isArray(collection) || !Number.isFinite(daysOverdue)) return []; const cutoff = Date.now() - daysOverdue * 86_400_000; return collection.flatMap((book) => (book.checkedOut ?? []).filter(({ checkedOutAt }) => new Date(checkedOutAt).getTime() < cutoff).map((record) => ({ book, ...record }))); }
export const formatBookInfo = (book) => book instanceof Book ? `Title: ${book.title.trim()}\nAuthor: ${book.author.trim()}\nYear: ${book.year}` : '';
export const calculateFineAmount = (daysLate) => typeof daysLate !== 'number' || !Number.isFinite(daysLate) || daysLate < 0 ? 0 : formatCurrency(daysLate * LATE_FEE_PER_DAY);
export const LibraryStats = {
  totalBooks: 0, totalMembers: 0, totalBorrowings: 0,
  updateStats() { this.totalBooks = books.length; this.totalMembers = members.length; this.totalBorrowings = countBorrowingRecords(books); return this.getSummary(); },
  getMostPopularBook() { return books.reduce((popular, book) => !popular || book.checkedOut.length > popular.checkedOut.length ? book : popular, null); },
  getAverageCopies() { return books.length === 0 ? 0 : Math.round(books.reduce((sum, { totalCopies }) => sum + totalCopies, 0) / books.length * 100) / 100; },
  countAvailableBooks() { let available = 0; for (const { availableCopies } of books) available += availableCopies; return available; },
  getSummary() { const { totalBooks, totalMembers, totalBorrowings } = this; return { totalBooks, totalMembers, totalBorrowings, averageCopies: this.getAverageCopies(), availableCopies: this.countAvailableBooks() }; }
};
export function replaceLibraryData(nextBooks = [], nextMembers = []) { if (!Array.isArray(nextBooks) || !Array.isArray(nextMembers)) throw new TypeError('Library data must contain arrays.'); books.splice(0, books.length, ...nextBooks); members.splice(0, members.length, ...nextMembers); LibraryStats.updateStats(); }

/** Adds a safe starter catalogue only when the browser has no saved library data. */
export function seedDemoData() {
  if (books.length > 0 || members.length > 0) return false;
  addMultipleBooks(
    new Book('978-0141182803', 'To Kill a Mockingbird', 'Harper Lee', 1960, 4, 'fiction'),
    new Book('978-0061120084', 'The Alchemist', 'Paulo Coelho', 1988, 3, 'fiction'),
    new Book('978-0262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', 2009, 2, 'reference'),
    new DigitalBook('978-0132350884', 'Clean Code', 'Robert C. Martin', 2008, 4.2, 'pdf', 'non-fiction'),
    new DigitalBook('978-1491950296', 'JavaScript: The Good Parts', 'Douglas Crockford', 2008, 2.1, 'epub', 'non-fiction')
  );
  addMember(new Member('M-1001', 'Amina Dlamini', 'amina.dlamini@example.com'));
  addMember(new Member('M-1002', 'Liam Jacobs', 'liam.jacobs@example.com'));
  addMember(new PremiumMember('P-2001', 'Naledi Molefe', 'naledi.molefe@example.com'));
  LibraryStats.updateStats();
  return true;
}
