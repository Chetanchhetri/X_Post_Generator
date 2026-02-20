async function generatePosts() {
    const prompt = document.getElementById('prompt').value;
    const btn = document.getElementById('generateBtn');
    const loadingScreen = document.getElementById('loadingScreen');
    
    if (!prompt.trim()) {
        alert("Please enter a topic!");
        return;
    }

    btn.disabled = true;
    loadingScreen.classList.remove('hidden');

    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: prompt })
        });
        
        if (!response.ok) throw new Error('Failed to generate posts');
        
        const data = await response.json();
        const resultsDiv = document.getElementById('results');
        resultsDiv.innerHTML = '';
        
        // Add title
        const title = document.createElement('h2');
        title.className = 'results-title';
        title.textContent = '✨ Generated Variations';
        resultsDiv.appendChild(title);

        data.variations.forEach((text, index) => {
            const card = document.createElement('div');
            card.className = 'card';
            
            const cardNumber = document.createElement('div');
            cardNumber.className = 'card-number';
            cardNumber.textContent = `Variation ${index + 1}`;
            
            const textarea = document.createElement('textarea');
            textarea.className = 'result-text';
            textarea.id = `result-${index}`;
            textarea.value = text;
            textarea.readOnly = true;
            
            const charCount = document.createElement('div');
            charCount.className = 'character-count';
            updateCharCount(text, charCount);
            
            textarea.addEventListener('input', function() {
                updateCharCount(this.value, charCount);
            });

            const tagsContainer = document.createElement('div');
            tagsContainer.className = 'tags-container';
            const tags = extractTags(text);
            tags.forEach(tag => {
                const tagElement = document.createElement('span');
                tagElement.className = 'tag';
                tagElement.textContent = tag;
            });
            
            const contentDiv = document.createElement('div');
            contentDiv.className = 'card-content';
            contentDiv.appendChild(cardNumber);
            contentDiv.appendChild(textarea);
            contentDiv.appendChild(charCount);
            contentDiv.appendChild(tagsContainer);
            
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'card-actions';
            actionsDiv.id = `actions-${index}`;
            
            const postBtn = document.createElement('button');
            postBtn.className = 'post-btn';
            postBtn.textContent = '🚀 Post to X';
            postBtn.onclick = () => postToX(textarea.value);
            
            const editBtn = document.createElement('button');
            editBtn.className = 'edit-btn';
            editBtn.textContent = '✏️ Edit';
            editBtn.onclick = () => toggleEdit(index, textarea, editBtn);
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-btn';
            copyBtn.textContent = '📋';
            copyBtn.title = 'Copy to clipboard';
            copyBtn.onclick = () => copyToClipboard(textarea.value);
            
            actionsDiv.appendChild(postBtn);
            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(copyBtn);
            
            card.appendChild(contentDiv);
            card.appendChild(actionsDiv);
            resultsDiv.appendChild(card);
        });
    } catch (error) {
        alert("Error generating posts. Make sure the backend server is running.");
        console.error('Error:', error);
    } finally {
        btn.disabled = false;
        loadingScreen.classList.add('hidden');
    }
}

function extractTags(text) {
    const tagRegex = /#\w+/g;
    const matches = text.match(tagRegex) || [];
    return [...new Set(matches)].slice(0, 5);
}

function updateCharCount(text, countElement) {
    const length = text.length;
    countElement.textContent = `${length} characters`;
    
    if (length > 280) {
        countElement.classList.add('error');
        countElement.classList.remove('warning');
    } else if (length > 250) {
        countElement.classList.add('warning');
        countElement.classList.remove('error');
    } else {
        countElement.classList.remove('warning', 'error');
    }
}

function toggleEdit(index, textarea, editBtn) {
    if (textarea.readOnly) {
        // Enable editing
        textarea.readOnly = false;
        textarea.focus();
        editBtn.textContent = '✓ Done';
        editBtn.style.background = '#4CAF50';
        editBtn.style.color = 'white';
    } else {
        // Disable editing
        textarea.readOnly = true;
        editBtn.textContent = '✏️ Edit';
        editBtn.style.background = 'transparent';
        editBtn.style.color = 'var(--accent-primary)';
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('✅ Copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
        alert('Failed to copy text');
    });
}

async function postToX(text) {
    if (!text.trim()) {
        alert('Post is empty!');
        return;
    }
    
    try {
        const response = await fetch('/api/post', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
            alert('🚀 Successfully posted to X!');
        } else {
            alert('Error: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to connect to the backend. Make sure the server is running.');
    }
}