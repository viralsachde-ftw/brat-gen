const themes = [
            { name: 'brat', bg: '#8ACE00', text: '#000000' },
            { name: 'cyber', bg: '#00FFFF', text: '#000000' },
            { name: 'sunset', bg: '#FF6B6B', text: '#FFFFFF' },
            { name: 'midnight', bg: '#1a1a2e', text: '#00FF00' },
            { name: 'barbie', bg: '#FF69B4', text: '#FFFFFF' },
            { name: 'royal', bg: '#4169E1', text: '#FFD700' },
            { name: 'toxic', bg: '#32CD32', text: '#000000' },
            { name: 'lavender', bg: '#E6E6FA', text: '#4B0082' },
            { name: 'flame', bg: '#FF4500', text: '#FFFFFF' },
            { name: 'ocean', bg: '#006994', text: '#FFFFFF' },
            { name: 'bubblegum', bg: '#FFC0CB', text: '#FF1493' },
            { name: 'matrix', bg: '#000000', text: '#00FF00' },
            { name: 'cherry', bg: '#DC143C', text: '#FFFFFF' },
            { name: 'crimson', bg: '#8B0000', text: '#FFB6C1' },
            { name: 'blood', bg: '#B22222', text: '#FF6B6B' }
        ];

        let currentTheme = themes[0];
        let maxLines = 5; // Fixed default since UI is removed
        let previewState = { lines: ['brat'], fontSizeRem: 4.5 }; // Shared state for exact download fidelity
        const textInput = document.getElementById('textInput');
        const preview = document.getElementById('preview');
        const previewText = document.getElementById('previewText');
        const themeSelector = document.getElementById('themeSelector');
        const downloadBtn = document.getElementById('downloadBtn');
        const downloadAllBtn = document.getElementById('downloadAllBtn');
        const downloadProgress = document.getElementById('downloadProgress');
        const resetBtn = document.getElementById('resetBtn');
        const lyricsSearch = document.getElementById('lyricsSearch');
        const searchBtn = document.getElementById('searchBtn');
        const lyricsResults = document.getElementById('lyricsResults');
        const customBg = document.getElementById('customBg');
        const customText = document.getElementById('customText');
        const applyCustomBtn = document.getElementById('applyCustomBtn');


        // Initialize themes
        function initThemes() {
            themes.forEach((theme, index) => {
                const themeOption = document.createElement('div');
                themeOption.className = 'theme-option' + (index === 0 ? ' active' : '');
                themeOption.style.background = theme.bg;
                themeOption.innerHTML = `<div class="theme-name" style="color: ${theme.text}">${theme.name}</div>`;
                themeOption.addEventListener('click', () => selectTheme(theme, themeOption));
                themeSelector.appendChild(themeOption);
            });
        }

        function selectTheme(theme, element) {
            currentTheme = theme;
            document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('active'));
            element.classList.add('active');
            updatePreview();
        }

        const previewCanvas = document.getElementById('previewCanvas');
        const previewCtx = previewCanvas.getContext('2d');

        function updatePreview() {
            // Update preview container background to match theme immediately (for cleanliness)
            const previewContainer = document.getElementById('preview');
            previewContainer.style.background = currentTheme.bg;

            const text = textInput.value || 'brat';

            // 1. Calculate Layout (reuses the EXACT logic used for progressive download)
            const layout = calculateBratLayout(text);

            // 2. Render Frame (Full text visible)
            // Layout object already has width/height = 500, matches canvas
            const renderedCanvas = renderBratFrame(layout, Infinity);

            // 3. Draw to Preview Canvas
            previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
            previewCtx.drawImage(renderedCanvas, 0, 0);
        }

        function downloadImage() {
            downloadBtn.classList.add('downloading');
            downloadBtn.textContent = 'generating...';

            const text = textInput.value || 'brat';
            const layout = calculateBratLayout(text);
            const canvas = renderBratFrame(layout, Infinity);

            // Download
            canvas.toBlob((blob) => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `brat-${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                setTimeout(() => {
                    downloadBtn.classList.remove('downloading');
                    downloadBtn.textContent = 'download image';
                }, 1000);
            });
        }



        function reset() {
            textInput.value = '';
            lyricsSearch.value = '';
            lyricsResults.innerHTML = '';
            lyricsResults.classList.remove('show');
            downloadProgress.textContent = '';
            currentTheme = themes[0];
            customBg.value = themes[0].bg;
            customText.value = themes[0].text;
            document.querySelectorAll('.theme-option').forEach((opt, index) => {
                opt.classList.toggle('active', index === 0);
            });

            // Reset max lines
            maxLines = 5;

            updatePreview();
        }

        // ... downloadAllProgressive ... (skipped in this replace, just ensuring reset is before it)


        async function downloadAllProgressive() {
            const text = textInput.value || 'brat';
            // Get all words while preserving the order
            const words = text.trim().split(/\s+/);

            if (words.length === 0) return;

            downloadAllBtn.disabled = true;
            downloadAllBtn.textContent = 'generating...';
            downloadProgress.textContent = `calculating layout...`;

            // Create a zip file using JSZip
            const JSZip = window.JSZip || await loadJSZip();
            const zip = new JSZip();

            // 1. Calculate the final stable layout for the full text
            const layout = calculateBratLayout(text);

            // Removed "brat" start frame as requested

            // 3. Generate frames for each word added
            for (let i = 0; i < words.length; i++) {
                const currentWordCount = i + 1;
                downloadProgress.textContent = `generating frame ${currentWordCount}/${words.length}`;

                // Render the layout with only the first 'currentWordCount' words visible
                const canvas = renderBratFrame(layout, currentWordCount);

                const blob = await new Promise(resolve => canvas.toBlob(resolve));
                const paddedNum = String(currentWordCount).padStart(3, '0');
                // Use the word itself in filename for clarity
                const safeWord = words[i].replace(/[^a-z0-9]/gi, '_').substring(0, 10);
                zip.file(`brat-${paddedNum}-${safeWord}.png`, blob);

                // Yield to UI
                await new Promise(resolve => setTimeout(resolve, 0));
            }

            downloadProgress.textContent = 'creating zip file...';

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `brat-progressive-${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            downloadProgress.textContent = `✓ downloaded ${words.length + 1} images successfully!`;
            setTimeout(() => {
                downloadProgress.textContent = '';
            }, 3000);

            downloadAllBtn.disabled = false;
            downloadAllBtn.textContent = 'download all progressive';
        }

        // Calculates the specific X,Y coordinates for every word in the final text
        function calculateBratLayout(text) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Match preview/createBratCanvas dimensions
            const width = 500;
            const height = 500;
            canvas.width = width;
            canvas.height = height;

            // Reuse the wrapping/limiting logic from createBratCanvas
            let lines = [];
            const userLines = text.split('\n');
            const hasManualBreaks = userLines.length > 1;

            // Determine font size
            let fontSize = 45; // Default start

            // Always calculate fresh layout (removed stale previewState check)
            if (hasManualBreaks) {
                lines = userLines.slice(0, maxLines);
            } else {
                const words = text.trim().split(/\s+/);
                const maxWidth = width * 0.90;
                ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;

                let currentLine = '';
                for (let i = 0; i < words.length && lines.length < maxLines; i++) {
                    const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
                    const metrics = ctx.measureText(testLine);
                    if (metrics.width > maxWidth && currentLine) {
                        lines.push(currentLine);
                        currentLine = words[i];
                    } else {
                        currentLine = testLine;
                    }
                }
                if (currentLine && lines.length < maxLines) {
                    lines.push(currentLine);
                }
            }

            // Recalculate font size exactly as in createBratCanvas fallback
            const maxWidth = width * 0.90;
            ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;

            let needsResize = false;
            lines.forEach(line => {
                if (ctx.measureText(line).width > maxWidth) needsResize = true;
            });

            while (needsResize && fontSize > 10) {
                fontSize -= 2;
                ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;
                needsResize = false;
                lines.forEach(line => {
                    if (ctx.measureText(line).width > maxWidth) needsResize = true;
                });
            }

            // Adjust based on number of lines
            if (lines.length === 1) fontSize = Math.min(fontSize, 72);
            else if (lines.length === 2) fontSize = Math.min(fontSize, 67);
            else if (lines.length === 3) fontSize = Math.min(fontSize, 57);
            else if (lines.length === 4) fontSize = Math.min(fontSize, 51);
            else fontSize = Math.min(fontSize, 38);



            // Now calculate absolute positions for every word
            ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;

            const lineHeight = fontSize * 1.2; // Match createBratCanvas
            const totalHeight = lines.length * lineHeight;
            const startY = (height - totalHeight) / 2 + lineHeight / 2;
            const contentWidth = 450;
            const leftX = (width - contentWidth) / 2;
            const rightX = leftX + contentWidth;

            let allWordPositions = [];

            // This logic must MATCH the drawing logic in createBratCanvas
            lines.forEach((line, index) => {
                const y = startY + index * lineHeight;
                const lineText = line.toLowerCase();
                const lineWords = lineText.split(' ');

                if (lineWords.length === 1) {
                    // Single word - Centered (Updated to match createBratCanvas)
                    // Storing as 'centered' type
                    allWordPositions.push({
                        text: lineWords[0],
                        type: 'centered',
                        y: y,
                        x: width / 2
                    });

                } else if (lineWords.length === 2) {
                    // Two words - edges
                    allWordPositions.push({ text: lineWords[0], x: leftX, y: y, align: 'left' });
                    allWordPositions.push({ text: lineWords[1], x: rightX, y: y, align: 'right' });
                } else {
                    // 3+ words - distribute
                    const totalWordWidth = lineWords.reduce((sum, w) => sum + ctx.measureText(w).width, 0);
                    const totalSpacing = Math.max(0, contentWidth - totalWordWidth);
                    const spaceBetween = totalSpacing / (Math.max(1, lineWords.length - 1));

                    let currentX = leftX;
                    lineWords.forEach((word) => {
                        allWordPositions.push({ text: word, x: currentX, y: y, align: 'left' });
                        currentX += ctx.measureText(word).width + spaceBetween;
                    });
                }
            });

            return {
                width,
                height,
                theme: currentTheme,
                fontSize,
                wordPositions: allWordPositions
            };


        };
        function renderBratFrame(layout, visibleWordCount) {
            const canvas = document.createElement('canvas');
            canvas.width = layout.width;
            canvas.height = layout.height;
            const ctx = canvas.getContext('2d');

            // Background
            ctx.fillStyle = layout.theme.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Text settings
            ctx.fillStyle = layout.theme.text;
            ctx.textBaseline = 'middle';
            ctx.font = `400 ${layout.fontSize}px Arial, Helvetica, sans-serif`;
            ctx.filter = 'blur(1.5px)';

            // Draw words that should be visible
            const wordsToDraw = layout.wordPositions.slice(0, visibleWordCount);

            wordsToDraw.forEach(item => {
                if (item.type === 'stretched') {
                    // Legacy stretch support (though createBratCanvas now uses centered mostly)
                    // We kept 'stretched' support just in case, but calculateBratCanvas now produces 'centered' for single words.
                    // If we want to support 'centered', we handle it below.
                    // But wait, calculateBratLayout logic I just wrote pushes type: 'centered'.

                    // Wait, if I changed calculateBratLayout to use 'centered' for single words,
                    // then this block needs to be prepared.
                    // But I might have removed 'stretched' generation in calculateBratLayout?
                    // Let's check my previous edit to calculateBratLayout.
                    // Yes: if (lineWords.length === 1) ... type: 'centered'.
                    // So 'stretched' might not be generated anymore unless I revert.
                    // I'll keep the block just in case I revert, but add centered handling.
                    let x = item.startX;
                    for (let i = 0; i < item.chars.length; i++) {
                        ctx.fillText(item.chars[i], x + (item.charSpacing / 2), item.y);
                        x += item.charSpacing;
                    }
                } else if (item.type === 'centered') {
                    ctx.textAlign = 'center';
                    ctx.fillText(item.text, item.x, item.y);
                } else {
                    ctx.textAlign = item.align;
                    ctx.fillText(item.text, item.x, item.y);
                }
            });

            return canvas;
        }

        async function loadJSZip() {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
                script.onload = () => resolve(window.JSZip);
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        function applyCustomColors() {
            currentTheme = {
                name: 'custom',
                bg: customBg.value,
                text: customText.value
            };
            document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('active'));
            updatePreview();
        }

        async function searchLyrics() {
            const query = lyricsSearch.value.trim();
            if (!query) return;

            searchBtn.disabled = true;
            searchBtn.textContent = 'searching...';
            lyricsResults.classList.add('show');
            lyricsResults.innerHTML = '<div class="lyrics-loading">searching for songs...</div>';

            try {
                // Try multiple proxies
                const proxies = [
                    'https://api.allorigins.win/get?url=',
                    'https://corsproxy.io/?'
                ];

                let searchData = null;

                // First: Search for the song
                for (const proxy of proxies) {
                    try {
                        const searchUrl = `${proxy}${encodeURIComponent(`https://api.lyrics.ovh/suggest/${query}`)}`;
                        const response = await fetch(searchUrl);
                        if (!response.ok) continue;

                        const data = await response.json();
                        // Handle different proxy response formats
                        const content = data.contents ? JSON.parse(data.contents) : data;

                        if (content && content.data && content.data.length > 0) {
                            searchData = content;
                            console.log('Search successful with proxy:', proxy);
                            break;
                        }
                    } catch (e) {
                        console.warn('Proxy failed:', proxy, e);
                    }
                }

                if (!searchData || !searchData.data || searchData.data.length === 0) {
                    throw new Error('No results found');
                }

                displaySongList(searchData.data);

            } catch (error) {
                console.error('Lyrics search error:', error);
                lyricsResults.innerHTML = '<div class="lyrics-error">no songs found or connection error. please try again.</div>';
            }

            searchBtn.disabled = false;
            searchBtn.textContent = 'search';
        }

        function displaySongList(songs) {
            lyricsResults.innerHTML = '';

            const title = document.createElement('div');
            title.className = 'lyrics-item-title';
            title.textContent = 'select a song:';
            lyricsResults.appendChild(title);

            songs.slice(0, 10).forEach(song => {
                const item = document.createElement('div');
                item.className = 'lyrics-item';
                item.style.marginBottom = '8px';
                item.innerHTML = `
                    <div class="lyrics-item-title" style="margin: 0; font-size: 1rem;">${song.title}</div>
                    <div class="lyrics-item-text" style="font-size: 0.8rem;">${song.artist.name}</div>
                `;
                item.addEventListener('click', () => fetchSongLyrics(song.artist.name, song.title));
                lyricsResults.appendChild(item);
            });
        }

        async function fetchSongLyrics(artist, title) {
            lyricsResults.innerHTML = '<div class="lyrics-loading">fetching lyrics...</div>';

            const proxies = [
                'https://api.allorigins.win/get?url=',
                'https://corsproxy.io/?'
            ];

            let lyrics = null;

            for (const proxy of proxies) {
                try {
                    const lyricsUrl = `${proxy}${encodeURIComponent(`https://api.lyrics.ovh/v1/${artist}/${title}`)}`;
                    const response = await fetch(lyricsUrl);
                    if (!response.ok) continue;

                    const data = await response.json();
                    const content = data.contents ? JSON.parse(data.contents) : data;

                    if (content && content.lyrics) {
                        lyrics = content.lyrics;
                        break;
                    }
                } catch (e) {
                    continue;
                }
            }

            if (lyrics) {
                displayLyricsLines(artist, title, lyrics);
            } else {
                lyricsResults.innerHTML = '<div class="lyrics-error">could not fetch lyrics for this song. try another.</div>';
                // Provide a "back" button or restart search? 
                // For now, user can just search again.
            }
        }

        function displayLyricsLines(artist, title, lyrics) {
            lyricsResults.innerHTML = '';

            // Sticky Header
            const headerContainer = document.createElement('div');
            headerContainer.className = 'lyrics-header-sticky';

            const songHeader = document.createElement('div');
            songHeader.className = 'lyrics-item-title';
            songHeader.style.marginTop = '10px';
            songHeader.style.marginBottom = '5px';
            songHeader.innerHTML = `${title} <span style="font-weight:normal; font-size: 0.9em; color: #888;">by ${artist}</span>`;
            headerContainer.appendChild(songHeader);

            const instruction = document.createElement('div');
            instruction.className = 'line-label';
            instruction.style.marginBottom = '15px';
            instruction.textContent = 'tap lines to select:';
            headerContainer.appendChild(instruction);

            const controlsLine = document.createElement('div');
            controlsLine.style.display = 'flex';
            controlsLine.style.gap = '10px';
            controlsLine.style.marginBottom = '10px';

            const useBtn = document.createElement('button');
            useBtn.textContent = 'add to preview';
            useBtn.className = 'btn btn-primary';
            useBtn.style.flex = '1';
            useBtn.style.fontSize = '0.9rem';
            useBtn.style.padding = '12px';
            useBtn.style.opacity = '0.5';
            useBtn.disabled = true;
            useBtn.style.display = 'block'; // Always show but disabled

            controlsLine.appendChild(useBtn);
            headerContainer.appendChild(controlsLine);
            lyricsResults.appendChild(headerContainer);

            // Scrollable Container
            const listContainer = document.createElement('div');
            listContainer.className = 'lyrics-selection-container';
            lyricsResults.appendChild(listContainer);

            const lines = lyrics.split('\n').filter(line => line.trim());
            const selectedLines = new Set();

            useBtn.addEventListener('click', () => {
                if (selectedLines.size === 0) return;
                // Sort selections by their original order in the song
                const sortedSelection = lines.filter((_, index) => selectedLines.has(index));
                textInput.value = sortedSelection.join('\n');
                updatePreview();
                lyricsResults.classList.remove('show');
            });

            lines.forEach((line, index) => {
                const item = document.createElement('div');
                item.className = 'lyrics-line';
                item.textContent = line;

                item.addEventListener('click', () => {
                    item.classList.toggle('selected');

                    if (selectedLines.has(index)) {
                        selectedLines.delete(index);
                    } else {
                        selectedLines.add(index);
                    }

                    // Update button state
                    if (selectedLines.size > 0) {
                        useBtn.textContent = `use ${selectedLines.size} selected line${selectedLines.size > 1 ? 's' : ''}`;
                        useBtn.style.opacity = '1';
                        useBtn.disabled = false;
                        useBtn.classList.remove('btn-secondary');
                        useBtn.classList.add('btn-primary');
                    } else {
                        useBtn.textContent = 'add to preview';
                        useBtn.style.opacity = '0.5';
                        useBtn.disabled = true;
                    }
                });

                listContainer.appendChild(item);
            });
        }




        // Event listeners
        textInput.addEventListener('input', updatePreview);
        downloadBtn.addEventListener('click', downloadImage);
        downloadAllBtn.addEventListener('click', downloadAllProgressive);
        resetBtn.addEventListener('click', reset);
        searchBtn.addEventListener('click', searchLyrics);
        applyCustomBtn.addEventListener('click', applyCustomColors);
        lyricsSearch.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') searchLyrics();
        });



        // Initialize
        initThemes();
        updatePreview();
