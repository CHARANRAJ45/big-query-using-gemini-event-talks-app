# BigQuery Release Pulse

An elegant, premium, dual-themed Flask web application that aggregates Google Cloud BigQuery release notes and provides interactive filtering, keyword search, clipboard copying, CSV exports, and advanced X/Twitter sharing options.

## 🚀 Features

- **Automated Atom XML Parsing**: Retrieves updates from the official Google Cloud BigQuery feed and splits multi-topic daily entries into individual release items for cleaner viewing and sharing.
- **Performant In-Memory Cache**: Fast loading times with an automatic 10-minute cache on the Flask server (can be bypassed using the "Refresh" control).
- **Responsive Dual-Theme UI**: Gorgeous modern design featuring a Moon/Sun switch to toggle between a Space Dark theme and a clean Slate Light theme. Remembers user preference in `localStorage`.
- **Smart Filtering & Searching**: Instantly search by keywords (such as `Gemini`, `SQL`, `table`) and filter by update category (`Features`, `Issues`, `Changes`) client-side.
- **Stats Dashboard**: A premium dashboard showing live animated counters for each category (Features, Issues, Changes).
- **Copy to Clipboard Utility**: One-click copy for individual release cards to grab formatted details with automatic "Copied!" button feedback.
- **Export to CSV**: Client-side parsing and download of the current filtered/searched release notes as a CSV spreadsheet.
- **Custom Tweet Composer**: Replicates X/Twitter's native composer UI including editable text area, character limit indicators (enforcing the 280-char cap, keeping a 23-char buffer for the link) and a dynamic circular progress ring.

## 🛠️ Tech Stack

- **Backend**: Python, Flask, Requests, BeautifulSoup4
- **Frontend**: Plain Vanilla HTML5, CSS3, JavaScript (ES6)

## 📂 Project Structure

- [app.py](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/app.py): Flask application file containing endpoints, XML parser, and caching logic.
- [templates/index.html](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/templates/index.html): HTML page with structural layout, stats dashboard, control actions, and modals.
- [static/css/styles.css](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/static/css/styles.css): Premium custom styling rules, theme override variables, and animations.
- [static/js/app.js](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/static/js/app.js): Application logic for API integration, rendering, stats animations, search, filtering, theme storage, copying, CSV downloads, and Tweet validation.
- [.gitignore](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/.gitignore): Git ignore list for virtual environments, caches, and temporary download files.

## 🏃 Running the Application

1. Open your terminal in the workspace folder.
2. Execute the Flask server:
   ```bash
   python app.py
   ```
3. Open your browser and navigate to **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.
