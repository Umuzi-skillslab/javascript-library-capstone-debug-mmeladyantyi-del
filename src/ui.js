import { LibraryStats, books, borrowBook, findBookByISBN, searchBooks } from './library.js';
import { loadFromLocalStorage, saveToLocalStorage } from './storage.js';
import { normaliseText } from './utils.js';

let catalogueContainer; let searchInput; let filterDropdown;
const byId = (id) => document.getElementById(id);
export function renderBookCatalogue(bookList = books) {
  if (!catalogueContainer || !Array.isArray(bookList)) return;
  catalogueContainer.replaceChildren(); const fragment = document.createDocumentFragment();
  for (const { isbn, title, author, availableCopies } of bookList) { const card = document.createElement('article'); card.className = 'book-card'; card.dataset.isbn = isbn; card.innerHTML = `<h3>${title}</h3><p>Author: ${author}</p><p>Available: ${availableCopies}</p><button type="button" data-action="details">View details</button>`; fragment.appendChild(card); }
  catalogueContainer.appendChild(fragment);
}
export function displayBookDetails(isbn) { const target = byId('book-details'); const book = findBookByISBN(isbn); if (target) target.innerHTML = book ? `<div class="book-details"><h2>${book.title}</h2><p><strong>Author:</strong> ${book.author}</p><p><strong>ISBN:</strong> ${book.isbn}</p><p><strong>Year:</strong> ${book.year}</p></div>` : '<p class="message error">Book not found.</p>'; }
export function handleBookClick(event) { const card = event.target.closest?.('[data-isbn]'); if (card) displayBookDetails(card.dataset.isbn); }
export function handleSearch(event) { renderBookCatalogue(searchBooks(event.target?.value ?? '')); }
export function handleFilterChange() { const category = normaliseText(filterDropdown?.value); renderBookCatalogue(category === 'all' ? books : books.filter((book) => book.category === category)); }
export function handleBorrowSubmit(event) { event.preventDefault(); const member = byId('member-id'); const isbn = byId('isbn'); const feedback = byId('borrow-feedback'); if (!member || !isbn) return; const success = borrowBook(member.value, isbn.value); if (feedback) feedback.textContent = success ? `Book ${isbn.value} borrowed successfully.` : 'Unable to borrow this book.'; if (success) event.currentTarget.reset(); renderBookCatalogue(); updateStatisticsDisplay(); saveToLocalStorage(); }
export function updateStatisticsDisplay() { const { totalBooks, totalMembers, totalBorrowings } = LibraryStats.updateStats(); for (const [selector, value] of [['.total-books', totalBooks], ['.total-members', totalMembers], ['.books-borrowed', totalBorrowings]]) { const element = document.querySelector(selector); if (element) element.textContent = String(value); } }
function handleNavigation(event) { const button = event.target.closest?.('button[id$="-tab"]'); if (!button) return; for (const section of document.querySelectorAll('main section')) section.style.display = 'none'; const section = byId(`${button.id.replace('-tab', '')}-section`); if (section) section.style.display = ''; }
export function setupEventListeners() { searchInput?.addEventListener('input', handleSearch); filterDropdown?.addEventListener('change', handleFilterChange); byId('borrow-form')?.addEventListener('submit', handleBorrowSubmit); catalogueContainer?.addEventListener('click', handleBookClick); byId('catalogue-tab')?.addEventListener('click', handleNavigation); byId('members-tab')?.addEventListener('click', handleNavigation); byId('statistics-tab')?.addEventListener('click', handleNavigation); document.querySelector('nav')?.addEventListener('click', handleNavigation); }
export function initializeUI() { catalogueContainer = byId('catalogue-list'); searchInput = byId('search'); filterDropdown = byId('filter-category'); if (!catalogueContainer || !searchInput || !filterDropdown) return false; loadFromLocalStorage(); setupEventListeners(); renderBookCatalogue(); updateStatisticsDisplay(); return true; }
document.addEventListener('DOMContentLoaded', initializeUI);
