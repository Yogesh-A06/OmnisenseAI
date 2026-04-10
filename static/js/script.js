// Send audio file to backend
async function sendmessage() {
    const fileInput = document.getElementById("file-input");
    const file = fileInput.files[0];
    console.log(file);

    if (!file) {
        alert("Please upload a meeting audio file first.");
        return null;
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("http://127.0.0.1:9000/audio_model", {
        method: "POST",
        body: formData
    });

    if (!response.ok) {
        throw new Error("Server error");
    }

    return await response.json();
}


// UI elements
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');
const uploadIcon = document.getElementById('upload-icon');
const dropZone = document.getElementById('drop-zone');
const processBtn = document.getElementById('process-btn');
const btnText = document.getElementById('btn-text');
const loader = document.getElementById('loader');


// File selection UI
fileInput.addEventListener('change', function() {
    if (this.files && this.files.length > 0) {

        const fileName = this.files[0].name;
        const fileSize = (this.files[0].size / (1024 * 1024)).toFixed(2);

        fileInfo.innerHTML = `
            <p style="color: green; font-weight: 600;">${fileName}</p>
            <small>${fileSize} MB — Ready to process</small>
        `;

        uploadIcon.setAttribute('data-lucide', 'check-circle');
        uploadIcon.style.color = 'green';
        lucide.createIcons();
        dropZone.style.borderColor = 'green';
    }
});


// Process button
processBtn.addEventListener('click', async () => {

    btnText.innerText = "Processing Meeting...";
    loader.style.display = "block";
    processBtn.disabled = true;

    try {

        let data = await sendmessage();

        if (typeof data === "string") {
            data = JSON.parse(data);
        }

        console.log("FULL RESPONSE:", data);

        if (!data) return;

        // Display full JSON (for debugging)
        // document.getElementById('aioutput').innerText =
        //     JSON.stringify(data, null, 2);

        // Render table if tasks exist
        if (data.tasks && Array.isArray(data.tasks)) {
            renderTable(data.tasks);
        } else {
            alert("No tasks found in response.");
        }

    } catch (error) {
        console.error(error);
        alert("An error occurred while processing the audio.");
    } finally {

        btnText.innerText = "Generate Task Table";
        loader.style.display = "none";
        processBtn.disabled = false;
    }
});


// Render table
function renderTable(tasks) {

    const tableBody = document.getElementById('table-body');
    tableBody.innerHTML = '';

    tasks.forEach(task => {

        const row = `
            <tr>
                <td>${task.task_description}</td>
                <td>${task.owner}</td>
                <td>${task.deadline}</td>
                <td>${task.priority}</td>
            </tr>
        `;

        tableBody.insertAdjacentHTML('beforeend', row);
    });
}



//LEGACY CONTENT SEARCH

// Handle Legacy File Upload Visuals
document.getElementById('legacy-file-input').addEventListener('change', function() {
    const prompt = document.getElementById('legacy-upload-prompt');
    const success = document.getElementById('legacy-upload-success');
    if (this.files && this.files[0]) {
        prompt.classList.add('hidden');
        success.classList.remove('hidden');
        success.innerHTML = `<i data-lucide="check-circle" class="inline-block w-5 h-5 mr-2"></i> ${this.files[0].name}`;
        lucide.createIcons();
    }
});

// Legacy Process Button Click
document.getElementById('legacy-process-btn').addEventListener('click', async () => {
    const fileInput = document.getElementById('legacy-file-input');
    const textInput = document.getElementById('legacy-search-query');
    const btnText = document.getElementById('legacy-btn-text');
    const loader = document.getElementById('legacy-loader');

    if (!fileInput.files[0] || !textInput.value) {
        alert("Please provide both a file and a search query.");
        return;
    }

    // Show Loading
    btnText.classList.add('hidden');
    loader.classList.remove('hidden');

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    formData.append('text', textInput.value);

    try {
        const response = await fetch("http://127.0.0.1:9000/legacy-content", {
            method: "POST",
            body: formData
        });
        const data = await response.json();
        
        // Update Table
        displayLegacyResults(data);
    } catch (err) {
        console.error(err);
    } finally {
        btnText.classList.remove('hidden');
        loader.classList.add('hidden');
    }
});

function displayLegacyResults(data) {
    const tbody = document.getElementById('legacy-table-body');
    const hitCount = document.getElementById('legacy-hit-count');
    tbody.innerHTML = '';

    if (data.result && data.result.length > 0) {
        hitCount.innerText = `${data.result.length} Matches`;
        data.result.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="font-mono text-indigo-400 font-bold">${item.start}</td>
                <td>${item.score.toFixed(3)}</td>
                <td class="text-gray-300 italic">"${item.text}"</td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center py-10 text-red-400">No matches found.</td></tr>`;
    }
}


//VIDEO INDEXER 


// Helper: Convert seconds to MM:SS format
function formatIndexerTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 1. Handle File Selection Visuals
document.getElementById('vid-file-input').addEventListener('change', function() {
    const prompt = document.getElementById('vid-upload-prompt');
    const success = document.getElementById('vid-upload-success');
    
    if (this.files && this.files[0]) {
        prompt.classList.add('hidden');
        success.classList.remove('hidden');
        success.innerHTML = `<i data-lucide="check-circle" class="inline-block w-5 h-5 mr-2"></i> ${this.files[0].name}`;
        lucide.createIcons();
    }
});

// 2. Main API Call Function to FastAPI
async function sendVideoToIndexer() {
    const fileInput = document.getElementById("vid-file-input");
    const file = fileInput.files[0];

    if (!file) {
        alert("Please upload a video file.");
        return null;
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("http://127.0.0.1:9000/video-indexer", { 
        method: "POST",
        body: formData
    });

    if (!response.ok) throw new Error("Indexing failed");
    return await response.json();
}

// 3. Populate Table with Chapters
function displayIndexerChapters(data) {
    const tbody = document.getElementById('vid-table-body');
    const countSpan = document.getElementById('vid-chapter-count');
    
    tbody.innerHTML = ''; // Clear previous

    if (data.result && data.result.length > 0) {
        countSpan.innerText = `${data.result.length} Chapters Found`;
        countSpan.className = "text-xs bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full border border-indigo-500/30";

        data.result.forEach(item => {
            const row = document.createElement('tr');
            const duration = (item.end_time - item.start_time).toFixed(1);
            
            // Clean Markdown stars from chapter titles
            const cleanTitle = item.chapter.replace(/\*\*/g, '');

            row.innerHTML = `
                <td class="font-mono text-indigo-400 font-bold">
                    ${formatIndexerTime(item.start_time)} — ${formatIndexerTime(item.end_time)}
                </td>
                <td class="text-gray-400 text-sm">
                    ${duration}s
                </td>
                <td class="text-gray-200">
                    ${cleanTitle}
                </td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center py-10 text-red-400">No chapters detected in this video.</td></tr>`;
        countSpan.innerText = "0 Chapters";
    }
}

// 4. Click Event Listener
document.getElementById('vid-process-btn1').addEventListener('click', async () => {
    const btnText = document.getElementById('vid-btn-text');
    const loader = document.getElementById('vid-loader');

    btnText.classList.add('hidden');
    loader.classList.remove('hidden');

    try {
        const data = await sendVideoToIndexer();
        if (data) displayIndexerChapters(data);
    } catch (err) {
        console.error(err);
        alert("Server Error: Could not index video.");
    } finally {
        btnText.classList.remove('hidden');
        loader.classList.add('hidden');
    }
});

document.getElementById('hand-file-input').addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        document.getElementById('hand-upload-prompt').classList.add('hidden');
        document.getElementById('hand-upload-success').classList.remove('hidden');
        document.getElementById('hand-selected-file-name').innerText = file.name;
    }
});

document.getElementById('hand-convert-btn').addEventListener('click', async () => {
    const fileInput = document.getElementById('hand-file-input');
    const btnText = document.getElementById('hand-btn-text');
    const loader = document.getElementById('hand-loader');
    const outputField = document.getElementById('hand-output-text');

    if (!fileInput.files[0]) {
        alert("Please upload an image first!");
        return;
    }
    

    // UI-la loading state-ah kaatta
    btnText.innerText = "Processing...";
    loader.classList.remove('hidden');

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    try {
        const response = await fetch("http://127.0.0.1:9000/digitize-math", {
            method: "POST",
            body: formData
        });

        const data = await response.json();
        
        if (data.text) { 
            outputField.innerHTML = data.text;

            renderMathInElement(outputField, {
            delimiters: [
                {left: "$$", right: "$$", display: true},
                {left: "$", right: "$", display: false}
            ]
            });

// LLM kudutha text-ah textarea-la set pannum
        } else {
            outputField.value = "Error: Could not extract text.";
        }
    } catch (error) {
        console.error("Error:", error);
        outputField.value = "Server connection failed.";
    } finally {
        // Reset loading state
        btnText.innerText = "Convert to Text";
        loader.classList.add('hidden');
    }
});