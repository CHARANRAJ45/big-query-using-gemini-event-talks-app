from flask import Flask, jsonify, render_template, request
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import time
from datetime import datetime
import os

app = Flask(__name__)

# In-memory cache
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
cache = {
    "data": None,
    "last_updated": None
}
CACHE_DURATION_SECS = 600  # 10 minutes cache

def parse_xml_feed(xml_content):
    """
    Parses the Atom XML feed content and extracts individual release note updates.
    """
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError as e:
        # If parsing fails directly, return empty list or log
        print(f"XML parsing error: {e}")
        return []

    # Atom namespace
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    updates = []
    
    # Track ID index to create unique identifiers for frontend items
    idx = 0
    
    for entry in root.findall('atom:entry', namespaces):
        title_elem = entry.find('atom:title', namespaces)
        updated_elem = entry.find('atom:updated', namespaces)
        link_elem = entry.find("atom:link[@rel='alternate']", namespaces)
        if link_elem is None:
            link_elem = entry.find("atom:link", namespaces)
            
        content_elem = entry.find('atom:content', namespaces)
        
        date_str = title_elem.text if title_elem is not None else "Unknown Date"
        updated_str = updated_elem.text if updated_elem is not None else ""
        link_str = link_elem.attrib.get('href', '') if link_elem is not None else ""
        content_html = content_elem.text if content_elem is not None else ""
        
        # Parse the HTML content to split into individual updates
        soup = BeautifulSoup(content_html, 'html.parser')
        
        current_type = None
        current_content_parts = []
        
        def save_current_update(type_str, parts):
            nonlocal idx
            if not type_str or not parts:
                return
            
            # Reconstruct HTML fragment
            content_str = "".join(str(c) for c in parts).strip()
            # Get plain text content
            text_content = BeautifulSoup(content_str, 'html.parser').get_text().strip()
            
            # Format update date into something cleaner if possible
            formatted_date = date_str
            try:
                # e.g., June 15, 2026 -> 2026-06-15
                if updated_str:
                    dt = datetime.fromisoformat(updated_str.replace('Z', '+00:00'))
                    formatted_date = dt.strftime('%B %d, %Y')
            except Exception:
                pass

            # Create a unique ID for referencing this specific update
            update_id = f"up-{idx}"
            idx += 1

            updates.append({
                'id': update_id,
                'date': formatted_date,
                'raw_date': date_str,
                'updated_iso': updated_str,
                'link': link_str,
                'type': type_str,
                'content_html': content_str,
                'content_text': text_content
            })

        for child in soup.contents:
            if child.name == 'h3':
                # Save previous update if exists
                save_current_update(current_type, current_content_parts)
                current_type = child.get_text().strip()
                current_content_parts = []
            else:
                if current_type is not None:
                    current_content_parts.append(child)
                    
        # Save the final update in the entry
        save_current_update(current_type, current_content_parts)
            
    return updates

def get_release_notes(force_refresh=False):
    """
    Retrieves and parses release notes. Uses in-memory cache if valid.
    """
    now = time.time()
    
    if (not force_refresh and 
            cache["data"] is not None and 
            cache["last_updated"] is not None and 
            (now - cache["last_updated"]) < CACHE_DURATION_SECS):
        return cache["data"], cache["last_updated"], False

    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        parsed_updates = parse_xml_feed(response.content)
        
        # Update cache
        cache["data"] = parsed_updates
        cache["last_updated"] = now
        return parsed_updates, now, True
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # If fetch fails, return cached data if available, or empty list
        if cache["data"] is not None:
            return cache["data"], cache["last_updated"], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def api_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        updates, last_updated, fetched_new = get_release_notes(force_refresh)
        
        # Calculate human-readable time since last update
        elapsed = time.time() - last_updated if last_updated else 0
        if elapsed < 60:
            last_updated_str = "Just now"
        elif elapsed < 3600:
            last_updated_str = f"{int(elapsed // 60)} minutes ago"
        else:
            last_updated_str = f"{int(elapsed // 3600)} hours ago"
            
        return jsonify({
            'status': 'success',
            'updates': updates,
            'last_updated_epoch': last_updated,
            'last_updated_str': last_updated_str,
            'fetched_new': fetched_new,
            'count': len(updates)
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    # Use port 5000 by default
    app.run(debug=True, host='127.0.0.1', port=5000)
