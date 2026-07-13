import { Book, DigitalBook, Member, PremiumMember, LibraryStats, addMultipleBooks, books, borrowBook, calculateFineAmount, calculateTotalLateFees, combineBookCollections, countBorrowingRecords, findBookByISBN, findOverdueBooks, getBooksByAuthor, members, processReturnQueue, replaceLibraryData, searchBooksByCategory, updateMemberInfo } from './src/library.js';
import { exportLibraryData, importLibraryData, loadFromLocalStorage, saveToLocalStorage } from './src/storage.js';

beforeEach(() => replaceLibraryData([], []));

describe('book models', () => {
  test('creates and checks out a physical book', () => { const book = new Book('1', 'Test Book', 'Author', 2020, 2); expect(book.isAvailable()).toBe(true); expect(book.checkOut('m1')).toBe(true); expect(book.availableCopies).toBe(1); expect(book.getInfo()).toContain('Test Book'); });
  test('prevents checkout when no copies remain', () => { const book = new Book('1', 'T', 'A', 2020, 0); expect(book.checkOut('m1')).toBe(false); });
  test('digital book inherits and tracks downloads', () => { const book = new DigitalBook('d', 'Digital', 'A', 2024, 3.5, 'epub'); expect(book).toBeInstanceOf(Book); expect(book.download('m1')).toBe(true); expect(book.downloads).toBe(1); });
  test('rejects invalid book input', () => expect(() => new Book('', 'T', 'A', 2020)).toThrow(TypeError));
});
describe('members and borrowing', () => {
  test('standard and premium limits differ', () => { const standard = new Member('s', 'Sam', 's@test.com'); const premium = new PremiumMember('p', 'Pat', 'p@test.com'); standard.borrowedBooks.push(...Array(5)); premium.borrowedBooks.push(...Array(5)); expect(standard.canBorrow()).toBe(false); expect(premium.canBorrow()).toBe(true); });
  test('updates member with destructured fields', () => { const member = new Member('1', 'Old', 'old@test.com'); expect(updateMemberInfo(member, { name: 'New', email: 'new@test.com' }).name).toBe('New'); });
  test('borrows a registered available book', () => { const book = new Book('1', 'T', 'A', 2020); const member = new Member('m', 'M', 'm@test.com'); replaceLibraryData([book], [member]); expect(borrowBook('m', '1')).toBe(true); expect(member.borrowedBooks).toEqual(['1']); });
  test('returns false for missing borrowing records', () => expect(borrowBook('none', 'none')).toBe(false));
});
describe('functional library operations', () => {
  const sample = () => [new Book('1', 'Alpha', 'Ada', 2020, 2, 'fiction'), new Book('2', 'Beta', 'Bob', 2021, 1, 'reference')];
  test('filters author and recursively searches category', () => { const collection = sample(); expect(getBooksByAuthor('ada', collection)).toHaveLength(1); expect(searchBooksByCategory(collection, 'reference')).toEqual([collection[1]]); });
  test('combines collections and adds rest books', () => { const collection = sample(); expect(combineBookCollections([collection[0]], [collection[1]])).toHaveLength(2); expect(addMultipleBooks(...collection)).toBe(2); });
  test('calculates fees and rejects invalid fine values', () => { expect(calculateTotalLateFees({ overdueBooks: [{ daysLate: 2 }, { daysLate: 3 }] })).toBe(2.5); expect(calculateFineAmount(-1)).toBe(0); expect(calculateFineAmount(3)).toBe(1.5); });
  test('processes queues without infinite loops', () => expect(processReturnQueue(['a', 'b'])).toEqual(['Processing return: a', 'Processing return: b']));
  test('counts records and finds overdue records', () => { const book = new Book('1', 'T', 'A', 2020); book.checkOut('m', '2020-01-01T00:00:00.000Z'); expect(countBorrowingRecords([book])).toBe(1); expect(findOverdueBooks(1, [book])).toHaveLength(1); });
  test('statistics use reduce and for-of operations', () => { const collection = sample(); replaceLibraryData(collection, [new Member('m', 'M', 'm@test.com')]); expect(LibraryStats.updateStats().totalBooks).toBe(2); expect(LibraryStats.countAvailableBooks()).toBe(3); expect(LibraryStats.getMostPopularBook()).toBe(collection[0]); });
});
describe('storage and error paths', () => {
  test('exports and imports valid JSON', () => { replaceLibraryData([new Book('1', 'T', 'A', 2020)], [new Member('m', 'M', 'm@test.com')]); const data = exportLibraryData(); replaceLibraryData([], []); expect(importLibraryData(data)).toBe(true); expect(findBookByISBN('1')).not.toBeNull(); });
  test('rejects malformed import data', () => expect(importLibraryData('{bad')).toBe(false));
  test('saves and loads a storage mock', () => { const values = new Map(); const storage = { setItem: (key, value) => values.set(key, value), getItem: (key) => values.get(key) ?? null }; replaceLibraryData([new Book('1', 'T', 'A', 2020)], []); expect(saveToLocalStorage(storage)).toBe(true); replaceLibraryData([], []); expect(loadFromLocalStorage(storage)).toBe(true); expect(books).toHaveLength(1); });
  test('handles absent storage safely', () => expect(loadFromLocalStorage({})).toBe(false));
});
