import { books, members, replaceLibraryData } from './library.js';

const valid = (data) => data && Array.isArray(data.books) && Array.isArray(data.members);

export function exportLibraryData() {
  try { return JSON.stringify({ books, members }); }
  catch (error) { throw new Error(`Unable to export library data: ${error.message}`); }
}
export function importLibraryData(jsonString) {
  try { const data = JSON.parse(jsonString); if (!valid(data)) throw new TypeError('Import data must contain books and members arrays.'); replaceLibraryData(data.books, data.members); return true; }
  catch (error) { console.error(`Unable to import library data: ${error.message}`); return false; }
}
export function saveToLocalStorage(storage = globalThis.localStorage) {
  try { if (!storage?.setItem) throw new Error('Local storage is unavailable.'); storage.setItem('libraryBooks', JSON.stringify(books)); storage.setItem('libraryMembers', JSON.stringify(members)); return true; }
  catch (error) { console.error(`Unable to save library data: ${error.message}`); return false; }
}
export function loadFromLocalStorage(storage = globalThis.localStorage) {
  try { if (!storage?.getItem) throw new Error('Local storage is unavailable.'); const booksData = storage.getItem('libraryBooks'); const membersData = storage.getItem('libraryMembers'); if (booksData === null || membersData === null) return false; const data = { books: JSON.parse(booksData), members: JSON.parse(membersData) }; if (!valid(data)) return false; replaceLibraryData(data.books, data.members); return true; }
  catch (error) { console.error(`Unable to load library data: ${error.message}`); return false; }
}
