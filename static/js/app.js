/* ==========================================
   BigQuery Release Pulse - JavaScript Bundle
   ========================================== */

// Global State
let allUpdates = [];
let filteredUpdates = [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const feedGrid = document.getElementById('feed-grid');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = refreshBtn.querySelector('.icon-sync');
const retryBtn = document.getElementById('retry-btn');
const lastUpdatedTime = document.getElementById('last-updated-time');

// Theme Elements
const themeToggle = document.getElementById('theme-toggle');
const themeIconDark = document.getElementById('theme-icon-dark');
const themeIconLight = document.getElementById('theme-icon-light');

// Export Elements
const exportCsvBtn = document.getElementById('export-csv-btn');

// Stats Counters
const countTotal = document.getElementById('count-total');
const countFeatures = document.getElementById('count-features');
const countIssues = document.getElementById('count-issues');
const countChanges = document.getElementById('count-changes');

// Search & Filters
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const clearFiltersBtn = document.getElementById('clear-filters-btn');
const tabButtons = document.querySelectorAll('.tab-btn');

// Tweet Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalSubmitBtn = document.getElementById('modal-submit-btn');
const tweetTextArea = document.getElementById('tweet-text');
const charCountText = document.getElementById('char-count');
const progressCircle = document.querySelector('.progress-ring__circle');

// Progress Ring Configuration
const ringRadius = 8;
const ringCircumference = 2 * Math.PI * ringRadius;

// Set up progress ring stroke dasharray
if (progressCircle) {
    progressCircle.style.strokeDasharray = `${ringCircumference} ${ringCircumference}`;
    progressCircle.style.strokeDashoffset = ringCircumference;
}

// Current active update for tweeting
let activeTweetUpdate = null;

// ==========================================
// Initialization & Event Listeners
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Check local storage for theme preference
    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-theme');
        if (themeIconDark) themeIconDark.style.display = 'none';
        if (themeIconLight) themeIconLight.style.display = 'block';
    }

    fetchReleaseNotes();
    
    // Refresh handlers
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    retryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Theme toggle
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    // CSV Export
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', exportToCSV);
    }

    // Tab switching
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.type;
            applyFiltersAndSearch();
        });
    });
    
    // Search handler
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        searchClearBtn.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndSearch();
    });
    
    // Clear search
    searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        searchClearBtn.style.display = 'none';
        searchInput.focus();
        applyFiltersAndSearch();
    });
    
    // Clear all filters from empty state
    clearFiltersBtn.addEventListener('click', resetFilters);
    
    // Modal events
    modalCloseBtn.addEventListener('click', closeTweetModal);
    modalCancelBtn.addEventListener('click', closeTweetModal);
    modalSubmitBtn.addEventListener('click', submitTweet);
    tweetTextArea.addEventListener('input', updateCharCount);
    
    // Close modal on click outside
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });
});

// ==========================================
// API Operations
// ==========================================
async function fetchReleaseNotes(forceRefresh = false) {
    showState('loading');
    refreshIcon.classList.add('spinning');
    refreshBtn.disabled = true;
    
    const url = forceRefresh ? '/api/release-notes?refresh=true' : '/api/release-notes';
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        
        if (result.status === 'success') {
            allUpdates = result.updates;
            lastUpdatedTime.textContent = result.last_updated_str;
            
            // Calculate statistics
            updateStatsCounters(allUpdates);
            
            // Apply current filters/search to render
            applyFiltersAndSearch();
        } else {
            throw new Error(result.message || 'Unknown server error');
        }
    } catch (err) {
        console.error('Error fetching release notes:', err);
        errorMessage.textContent = err.message || 'Failed to communicate with the Flask API server.';
        showState('error');
    } finally {
        refreshIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// ==========================================
// Filter and Render Logic
// ==========================================
function updateStatsCounters(updates) {
    const total = updates.length;
    let features = 0;
    let issues = 0;
    let changes = 0;
    
    updates.forEach(item => {
        const type = item.type.toLowerCase();
        if (type.includes('feature')) features++;
        else if (type.includes('issue') || type.includes('fix') || type.includes('broken')) issues++;
        else changes++;
    });
    
    // Animated counting effect
    animateCounter(countTotal, total);
    animateCounter(countFeatures, features);
    animateCounter(countIssues, issues);
    animateCounter(countChanges, changes);
}

function animateCounter(element, targetValue) {
    let start = 0;
    const duration = 500; // ms
    const stepTime = 15;
    const increment = targetValue / (duration / stepTime);
    
    if (targetValue === 0) {
        element.textContent = '0';
        return;
    }
    
    const timer = setInterval(() => {
        start += increment;
        if (start >= targetValue) {
            element.textContent = targetValue;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(start);
        }
    }, stepTime);
}

function applyFiltersAndSearch() {
    filteredUpdates = allUpdates.filter(item => {
        // 1. Check type filter
        const type = item.type.toLowerCase();
        let matchesType = true;
        if (currentFilter === 'feature') {
            matchesType = type.includes('feature');
        } else if (currentFilter === 'issue') {
            matchesType = type.includes('issue') || type.includes('fix');
        } else if (currentFilter === 'change') {
            matchesType = !type.includes('feature') && !type.includes('issue') && !type.includes('fix');
        }
        
        // 2. Check search keyword
        let matchesSearch = true;
        if (searchQuery) {
            matchesSearch = item.content_text.toLowerCase().includes(searchQuery) ||
                            item.type.toLowerCase().includes(searchQuery) ||
                            item.date.toLowerCase().includes(searchQuery);
        }
        
        return matchesType && matchesSearch;
    });
    
    renderFeedGrid();
}

function renderFeedGrid() {
    feedGrid.innerHTML = '';
    
    if (filteredUpdates.length === 0) {
        showState(searchQuery || currentFilter !== 'all' ? 'empty' : 'no-data');
        return;
    }
    
    showState('grid');
    
    filteredUpdates.forEach(update => {
        const card = document.createElement('article');
        card.className = 'feed-card';
        card.id = update.id;
        
        // Match CSS variables for accent colors
        let badgeClass = 'change';
        let accentVar = 'var(--color-change)';
        const type = update.type.toLowerCase();
        
        if (type.includes('feature')) {
            badgeClass = 'feature';
            accentVar = 'var(--color-feature)';
        } else if (type.includes('issue')) {
            badgeClass = 'issue';
            accentVar = 'var(--color-issue)';
        } else if (type.includes('deprecat')) {
            badgeClass = 'deprecation';
            accentVar = 'var(--color-depr)';
        }
        
        card.style.setProperty('--card-accent', accentVar);
        
        card.innerHTML = `
            <div class="card-header">
                <span class="type-badge ${badgeClass}">${update.type}</span>
                <span class="card-date">${update.date}</span>
            </div>
            <div class="card-content">
                ${update.content_html}
            </div>
            <div class="card-actions">
                <a href="${update.link}" target="_blank" rel="noopener noreferrer" class="card-action-link" title="Open source documentation">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    <span>View Docs</span>
                </a>
                <button class="btn btn-secondary btn-copy-sm" onclick="copyToClipboard('${update.id}', this)" title="Copy release note text to clipboard">
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    <span>Copy</span>
                </button>
                <button class="btn btn-twitter btn-tweet-sm" onclick="openTweetModal('${update.id}')">
                    <svg viewBox="0 0 24 24" fill="currentColor" class="icon">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>Tweet</span>
                </button>
            </div>
        `;
        
        feedGrid.appendChild(card);
    });
}

function showState(state) {
    loadingState.style.display = state === 'loading' ? 'flex' : 'none';
    errorState.style.display = state === 'error' ? 'flex' : 'none';
    emptyState.style.display = state === 'empty' ? 'flex' : 'none';
    feedGrid.style.display = state === 'grid' ? 'grid' : 'none';
}

function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    searchClearBtn.style.display = 'none';
    currentFilter = 'all';
    tabButtons.forEach(btn => {
        if (btn.dataset.type === 'all') btn.classList.add('active');
        else btn.classList.remove('active');
    });
    applyFiltersAndSearch();
}

// ==========================================
// Tweet Composer Modal Operations
// ==========================================
window.openTweetModal = function(updateId) {
    const update = allUpdates.find(item => item.id === updateId);
    if (!update) return;
    
    activeTweetUpdate = update;
    
    // Intelligently generate tweet preview
    // Twitter URL takes 23 characters, so max text is 280 - 23 - 1 (space) = 256 characters.
    const maxTextLen = 256;
    
    const prefix = `📢 BigQuery ${update.type} (${update.date}): `;
    const hashtag = `\n\n#BigQuery #GoogleCloud`;
    
    // Calculate remaining characters for the actual description
    const overhead = prefix.length + hashtag.length;
    const availableDescLen = maxTextLen - overhead;
    
    let descriptionText = update.content_text;
    
    // Clean double spaces or double newlines
    descriptionText = descriptionText.replace(/\s+/g, ' ').trim();
    
    if (descriptionText.length > availableDescLen) {
        descriptionText = descriptionText.substring(0, availableDescLen - 3) + '...';
    }
    
    // Combine to form initial tweet text (excluding link, which is appended by intent)
    const initialTweet = `${prefix}${descriptionText}${hashtag}`;
    
    tweetTextArea.value = initialTweet;
    updateCharCount();
    
    // Open modal
    tweetModal.classList.add('open');
    tweetTextArea.focus();
    // Scroll cursor to start
    tweetTextArea.setSelectionRange(0, 0);
};

function closeTweetModal() {
    tweetModal.classList.remove('open');
    activeTweetUpdate = null;
}

function updateCharCount() {
    const text = tweetTextArea.value;
    // Twitter counts URL as 23 characters
    const textLength = text.length;
    const urlLength = 23; 
    const totalLength = textLength + urlLength + 1; // plus space
    
    charCountText.textContent = totalLength;
    
    // Update character limit visual warning
    const limitContainer = document.querySelector('.char-count-wrapper');
    if (totalLength > 280) {
        limitContainer.classList.add('danger');
        modalSubmitBtn.disabled = true;
    } else {
        limitContainer.classList.remove('danger');
        modalSubmitBtn.disabled = false;
    }
    
    // Update SVG progress circle
    const percentage = Math.min((totalLength / 280) * 100, 100);
    const offset = ringCircumference - (percentage / 100) * ringCircumference;
    progressCircle.style.strokeDashoffset = offset;
    
    // Change progress circle color dynamically
    if (totalLength > 280) {
        progressCircle.style.stroke = 'var(--color-issue)';
    } else if (totalLength > 250) {
        progressCircle.style.stroke = 'var(--color-change)';
    } else {
        progressCircle.style.stroke = 'var(--color-primary)';
    }
}

function submitTweet() {
    if (!activeTweetUpdate) return;
    
    const tweetText = tweetTextArea.value;
    const tweetUrl = activeTweetUpdate.link;
    
    // Standard Twitter Web Intent format
    // text=TWEET_TEXT&url=LINK_TO_SHARE
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(tweetUrl)}`;
    
    window.open(shareUrl, '_blank', 'width=550,height=420,referrerpolicy=no-referrer');
    closeTweetModal();
}

// ==========================================
// Theme Toggling Logic
// ==========================================
function toggleTheme() {
    const isLight = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    
    if (isLight) {
        if (themeIconDark) themeIconDark.style.display = 'none';
        if (themeIconLight) themeIconLight.style.display = 'block';
    } else {
        if (themeIconDark) themeIconDark.style.display = 'block';
        if (themeIconLight) themeIconLight.style.display = 'none';
    }
}

// ==========================================
// Clipboard Operations
// ==========================================
window.copyToClipboard = function(updateId, buttonElement) {
    const update = allUpdates.find(item => item.id === updateId);
    if (!update) return;
    
    const textToCopy = `📢 BigQuery Update [${update.type}] (${update.date}):\n\n${update.content_text}\n\nDocumentation: ${update.link}`;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        // Visual feedback
        buttonElement.classList.add('copied');
        const textSpan = buttonElement.querySelector('span');
        const originalText = textSpan.textContent;
        textSpan.textContent = 'Copied!';
        
        setTimeout(() => {
            buttonElement.classList.remove('copied');
            textSpan.textContent = originalText;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
};

// ==========================================
// CSV Data Exporting
// ==========================================
function exportToCSV() {
    if (filteredUpdates.length === 0) {
        alert("No release notes available to export.");
        return;
    }
    
    const headers = ['ID', 'Date', 'Type', 'Content Text', 'Documentation Link'];
    
    const rows = filteredUpdates.map(item => [
        item.id,
        item.date,
        item.type,
        item.content_text,
        item.link
    ]);
    
    // Combine rows and headers escaping fields with quotes
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `bigquery_releases_${currentFilter}_${dateStamp}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
