# BigQuery Release Pulse

An elegant, premium, dark-themed Flask web application that aggregates Google Cloud BigQuery release notes and provides interactive filtering, keyword search, and advanced sharing options (composed Twitter/X posts).

## 🚀 Features

- **Automated Atom XML Parsing**: Retrieves updates from the official Google Cloud BigQuery feed and splits multi-topic daily entries into individual release items.
- **Performant In-Memory Cache**: Fast loading times with a automatic 10-minute cache on the Flask server.
- **Smart Filtering & Searching**: Instantly search by keywords (such as `Gemini`, `SQL`, `table`) and filter by update category (`Features`, `Issues`, `Changes`) client-side.
- **Stats Dashboard**: A premium, modern dashboard showing live animated counters for each category.
- **Custom Tweet Composer**: Opens a rich dialog resembling a social media interface with character limits (enforcing the 280-char cap, keeping 23-char buffer for the link) and a dynamic circular progress ring.
- **Modern Cyber-Dark Theme**: Designed using glassmorphism, responsive grids, custom scrollbars, animated gradients, and interactive hover glow elements.

## 🛠️ Tech Stack

- **Backend**: Python, Flask, Requests, BeautifulSoup4
- **Frontend**: Plain Vanilla HTML5, CSS3, JavaScript (ES6)

## 📂 Project Structure

- [app.py](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/app.py): Flask application file containing endpoints, parser, and caching logic.
- [templates/index.html](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/templates/index.html): HTML page with structural layout and tweet composer dialog.
- [static/css/styles.css](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/static/css/styles.css): Premium custom styling rules, CSS variables, and keyframe animations.
- [static/js/app.js](file:///C:/Users/chand/agy-cli-projects/bq-release-notes-app/static/js/app.js): Application logic for API integration, rendering, stats anims, filtering, search, and Tweet composer character validation.

## 🏃 Running the Application

1. Open your terminal in the workspace folder.
2. Execute the Flask server:
   ```bash
   python app.py
   ```
3. Open your browser and navigate to **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.
