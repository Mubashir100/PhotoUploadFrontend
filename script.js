/**
 * Stores the currently logged-in username
 * @type {string}
 */
let currentUsername = '';
let preSignedURL = ''
let urlKey = '';
/**
 * Retrieves and validates the username from the input field
 * @returns {string|null} The trimmed username or null if empty
 */
function getUsername() {
    const username = document.getElementById('username').value.trim();
    if (!username) {
        alert('Please enter a username');
        return null;
    }
    return username;
}

/**
 * Navigates to the upload view after validating username
 * Resets upload form fields and displays the username
 */
function goToUpload() {
    const username = getUsername();
    if (!username) return;
    
    currentUsername = username;
    document.getElementById('displayUsername').textContent = username;
    document.getElementById('uploadMessage').innerHTML = '';
    document.getElementById('fileName').textContent = '';
    document.getElementById('photoFile').value = '';
    
    showView('uploadView');
}

/**
 * Navigates to the get photos view after validating username
 * Fetches and displays all photos for the user
 */
function goToGetPhotos() {
    const username = getUsername();
    if (!username) return;
    
    currentUsername = username;
    document.getElementById('displayUsername2').textContent = username;
    document.getElementById('getPhotosMessage').innerHTML = '';
    
    loadPhotos(username);
    showView('getPhotosView');
}

/**
 * Returns to the main view and clears the username input
 * Resets the currentUsername variable
 */
function goBack() {
    document.getElementById('username').value = '';
    currentUsername = '';
    showView('mainView');
}

/**
 * Toggles visibility of view sections by managing the active class
 * @param {string} viewId - The ID of the view to display
 */
function showView(viewId) {
    document.querySelectorAll('.content').forEach(el => {
        el.classList.remove('active');
    });
    document.getElementById(viewId).classList.add('active');
}

/**
 * Event listener for file input change
 * Updates the display with selected file name
 */
document.getElementById('photoFile')?.addEventListener('change', (e) => {
    const fileName = e.target.files[0]?.name;
    document.getElementById('fileName').textContent = fileName 
        ? `Selected: ${fileName}` 
        : '';
    const file = document.getElementById('photoFile').files[0];

    // Create FormData for multipart upload
    const formData = {};
    formData.userId = currentUsername;
    formData.mime = file.type;


    // Send POST request to server
    fetch('http://localhost:3000/upload-url', {
        method: 'POST',
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        preSignedURL = data.url;
        urlKey = data.key;
    })
    .catch(error => {
        console.error('Error:', error);
        messageDiv.innerHTML = '<div class="message error">Error uploading photo. Make sure server is running.</div>';
    });

    
});

/**
 * Drag and drop zone for file input
 * Highlights the drop zone on dragover
 */
const fileLabel = document.querySelector('.file-label');
fileLabel?.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileLabel.style.background = '#f0f0ff';
});

/**
 * Event listener for dragleave from drop zone
 * Resets the drop zone background
 */
fileLabel?.addEventListener('dragleave', () => {
    fileLabel.style.background = '#f5f5f5';
});

/**
 * Event listener for file drop
 * Handles dropped files and updates the file input
 */
fileLabel?.addEventListener('drop', (e) => {
    e.preventDefault();
    fileLabel.style.background = '#f5f5f5';
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        document.getElementById('photoFile').files = files;
        document.getElementById('fileName').textContent = 
            `Selected: ${files[0].name}`;
    }
});

/**
 * Uploads the selected photo to the server
 * Validates file type and sends POST request with FormData
 * Updates message div with success or error status
 */
function uploadPhoto() {
    const file = document.getElementById('photoFile').files[0];
    const messageDiv = document.getElementById('uploadMessage');

    if (!file) {
        messageDiv.innerHTML = '<div class="message error">Please select a photo</div>';
        return;
    }

    if (!file.type.startsWith('image/')) {
        messageDiv.innerHTML = '<div class="message error">Please select a valid image file</div>';
        return;
    }

    // Now upload the file to the pre-signed URL
    const formData = new FormData();

    fetch(preSignedURL, {
        method: "PUT",
        headers: {
            "Content-Type": file.type
        },
        body: file
    })
    .then(response => {
        if (response.ok) {
            messageDiv.innerHTML = '<div class="message success">✓ Photo uploaded successfully!</div>';
}});




}

/**
 * Fetches and displays all photos for the specified user
 * Sends GET request to server endpoint /photos/:username
 * Renders photos in a grid layout or displays "no photos" message
 * @param {string} username - The username to fetch photos for
 */
function loadPhotos(username) {
    const container = document.getElementById('photosContainer');
    const messageDiv = document.getElementById('getPhotosMessage');
    
    // Send GET request to server
    fetch(`http://localhost:3000/photos/${username}`)
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        const photos = data.photos || [];

        if (photos.length === 0) {
            container.innerHTML = '<div class="no-photos">No photos uploaded yet</div>';
            return;
        }

        container.innerHTML = photos.map(photo => `
            <div class="photo-item" onclick="viewPhoto('${photo.url}')">
                <img src="${photo.url}" alt="Photo">
            </div>
        `).join('');
    })
    .catch(error => {
        console.error('Error:', error);
        messageDiv.innerHTML = '<div class="message error">Error loading photos. Make sure server is running.</div>';
    });
}

/**
 * Displays a modal with enlarged photo and upload timestamp
 * Creates a fixed overlay with the photo image
 * Includes close button to remove the modal
 * @param {string} photoUrl - The URL of the photo to display
 * @param {string} timestamp - The upload timestamp of the photo
 */
function viewPhoto(photoUrl, timestamp) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.7); display: flex; align-items: center;
        justify-content: center; z-index: 1000;
    `;
    modal.innerHTML = `
        <div style="background: white; padding: 20px; border-radius: 10px; 
                    max-width: 80%; text-align: center;">
            <img src="${photoUrl}" style="max-width: 100%; max-height: 70vh;">
            <p style="margin-top: 10px; color: #666; font-size: 14px;">
                Uploaded: ${timestamp}
            </p>
            <button onclick="this.closest('div').parentElement.remove()" 
                    style="padding: 10px 20px; background: #667eea; 
                            color: white; border: none; border-radius: 5px; 
                            cursor: pointer; margin-top: 10px;">
                Close
            </button>
        </div>
    `;
    document.body.appendChild(modal);
}
