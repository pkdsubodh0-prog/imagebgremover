document.addEventListener('DOMContentLoaded', () => {

    // --- Custom Cursor ---
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorGlow = document.querySelector('.cursor-glow');

    document.addEventListener('mousemove', (e) => {
        if (!cursorDot || !cursorGlow) return;
        const posX = e.clientX;
        const posY = e.clientY;

        cursorDot.style.left = `${posX}px`;
        cursorDot.style.top = `${posY}px`;

        cursorGlow.style.left = `${posX}px`;
        cursorGlow.style.top = `${posY}px`;
    });

    const interactiveElements = document.querySelectorAll('button, a, .upload-zone');
    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => {
            if(cursorGlow) {
                cursorGlow.style.width = '60px';
                cursorGlow.style.height = '60px';
                cursorGlow.style.background = 'rgba(0, 243, 255, 0.1)';
            }
        });
        el.addEventListener('mouseleave', () => {
            if(cursorGlow) {
                cursorGlow.style.width = '40px';
                cursorGlow.style.height = '40px';
                cursorGlow.style.background = 'transparent';
            }
        });
    });

    // --- Scroll Reveal Animation ---
    const revealElements = document.querySelectorAll('.reveal');
    const revealOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const revealOnScroll = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, revealOptions);

    revealElements.forEach(el => revealOnScroll.observe(el));


    // --- File Upload Logic ---
    const uploadZone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-upload');
    const browseBtn = document.getElementById('browse-btn');
    const loadingState = document.getElementById('loading-state');
    
    // Result elements
    const resultSection = document.getElementById('result-section');
    const imgBefore = document.getElementById('img-before');
    const imgAfter = document.getElementById('img-after');
    const downloadBtn = document.getElementById('download-btn');
    const resetBtn = document.getElementById('reset-btn');

    let processedImageBlob = null;
    let originalFilename = 'image.png';

    // Click to upload
    uploadZone.addEventListener('click', () => fileInput.click());

    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.remove('dragover');
        }, false);
    });

    uploadZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    });

    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length === 0) return;
        const file = files[0];
        
        // Validate
        const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            alert('Please upload a valid image file (JPG, PNG, WEBP).');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            alert('File size exceeds 10MB limit.');
            return;
        }

        originalFilename = file.name.split('.')[0] + '-no-bg.png';
        processImage(file);
    }

    async function processImage(file) {
        // UI State changes
        uploadZone.classList.add('hidden');
        loadingState.classList.remove('hidden');
        resultSection.classList.add('hidden');
        resultSection.classList.remove('visible');

        // Show original image in preview
        const originalUrl = URL.createObjectURL(file);
        imgBefore.src = originalUrl;
        
        // API Call
        const formData = new FormData();
        formData.append('image_file', file);

        try {
            const response = await fetch('http://localhost:3000/api/remove-bg', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Failed to process image');
            }

            const blob = await response.blob();
            processedImageBlob = blob;
            const bgRemovedUrl = URL.createObjectURL(blob);
            
            // Set after image
            imgAfter.src = bgRemovedUrl;

            // Update UI
            setTimeout(() => {
                loadingState.classList.add('hidden');
                resultSection.classList.remove('hidden');
                
                // Allow CSS transition to work
                setTimeout(() => {
                    resultSection.classList.add('visible');
                    resetSlider();
                }, 50);
            }, 500); // Small delay for smooth transition

        } catch (error) {
            console.error('Error:', error);
            alert(`Error processing image: ${error.message}`);
            
            // Reset UI on error
            loadingState.classList.add('hidden');
            uploadZone.classList.remove('hidden');
        }
    }


    // --- Slider Logic ---
    const sliderWrapper = document.querySelector('.slider-wrapper');
    const sliderHandle = document.getElementById('slider-handle');
    const imgAfterContainer = document.getElementById('img-after-container');
    let isDragging = false;

    function resetSlider() {
        sliderHandle.style.left = '50%';
        imgAfterContainer.style.clipPath = 'inset(0 0 0 50%)';
    }

    if (sliderWrapper) {
        sliderWrapper.addEventListener('mousedown', (e) => {
            isDragging = true;
            moveSlider(e);
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
        });

        window.addEventListener('mousemove', (e) => {
            if (isDragging) moveSlider(e);
        });

        // Touch support
        sliderWrapper.addEventListener('touchstart', (e) => {
            isDragging = true;
            moveSlider(e.touches[0]);
        }, {passive: true});

        window.addEventListener('touchend', () => {
            isDragging = false;
        });

        window.addEventListener('touchmove', (e) => {
            if (isDragging) moveSlider(e.touches[0]);
        }, {passive: true});
    }

    function moveSlider(e) {
        if(!sliderWrapper) return;
        
        const rect = sliderWrapper.getBoundingClientRect();
        // Calculate position (0 to 1)
        let position = (e.clientX - rect.left) / rect.width;
        
        // Constrain
        if (position < 0) position = 0;
        if (position > 1) position = 1;

        const percentage = position * 100;
        
        sliderHandle.style.left = `${percentage}%`;
        imgAfterContainer.style.clipPath = `inset(0 0 0 ${percentage}%)`;
    }

    // --- Background Color Logic ---
    let currentBgColor = 'transparent';
    const colorBtns = document.querySelectorAll('.color-btn');
    const customColorPicker = document.getElementById('custom-color-picker');
    const customColorWrapper = document.querySelector('.custom-color-wrapper');

    function setActiveColorBtn(btn) {
        colorBtns.forEach(b => b.classList.remove('active'));
        if (customColorWrapper) customColorWrapper.classList.remove('active');
        if (btn) btn.classList.add('active');
    }

    colorBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentBgColor = btn.dataset.color;
            setActiveColorBtn(btn);
            imgAfterContainer.style.backgroundColor = currentBgColor === 'transparent' ? '' : currentBgColor;
        });
    });

    if (customColorPicker) {
        customColorPicker.addEventListener('input', (e) => {
            currentBgColor = e.target.value;
            setActiveColorBtn(customColorWrapper);
            imgAfterContainer.style.backgroundColor = currentBgColor;
        });
    }

    // --- Action Buttons ---
    resetBtn.addEventListener('click', () => {
        resultSection.classList.remove('visible');
        setTimeout(() => {
            resultSection.classList.add('hidden');
            uploadZone.classList.remove('hidden');
            fileInput.value = ''; // Reset file input
            
            // Clean up URLs to prevent memory leaks
            if (imgBefore.src) URL.revokeObjectURL(imgBefore.src);
            if (imgAfter.src) URL.revokeObjectURL(imgAfter.src);
            processedImageBlob = null;

            // Reset Background Color
            currentBgColor = 'transparent';
            if (imgAfterContainer) imgAfterContainer.style.backgroundColor = '';
            setActiveColorBtn(colorBtns[0]);
        }, 500);
    });

    downloadBtn.addEventListener('click', () => {
        if (!processedImageBlob) return;
        
        // Button ripple effect
        const rect = downloadBtn.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        ripple.style.left = `${rect.width / 2}px`;
        ripple.style.top = `${rect.height / 2}px`;
        downloadBtn.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);

        // Download with or without applied background color
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            
            // Draw background if not transparent
            if (currentBgColor !== 'transparent') {
                ctx.fillStyle = currentBgColor;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            
            // Draw removed bg image
            ctx.drawImage(img, 0, 0);
            
            canvas.toBlob((blob) => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = originalFilename;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                }, 100);
            }, 'image/png');
        };
        img.src = URL.createObjectURL(processedImageBlob);
    });

    // --- Initialize Particles.js ---
    if (typeof particlesJS !== 'undefined') {
        particlesJS('particles-js', {
            "particles": {
                "number": {
                    "value": 40,
                    "density": { "enable": true, "value_area": 800 }
                },
                "color": { "value": ["#D4AF37", "#00f3ff", "#bc13fe"] },
                "shape": {
                    "type": "circle",
                    "stroke": { "width": 0, "color": "#000000" },
                },
                "opacity": {
                    "value": 0.3,
                    "random": true,
                    "anim": { "enable": true, "speed": 1, "opacity_min": 0.1, "sync": false }
                },
                "size": {
                    "value": 3,
                    "random": true,
                    "anim": { "enable": false, "speed": 40, "size_min": 0.1, "sync": false }
                },
                "line_linked": {
                    "enable": true,
                    "distance": 150,
                    "color": "#D4AF37",
                    "opacity": 0.1,
                    "width": 1
                },
                "move": {
                    "enable": true,
                    "speed": 1,
                    "direction": "none",
                    "random": true,
                    "straight": false,
                    "out_mode": "out",
                    "bounce": false,
                    "attract": { "enable": false, "rotateX": 600, "rotateY": 1200 }
                }
            },
            "interactivity": {
                "detect_on": "canvas",
                "events": {
                    "onhover": { "enable": true, "mode": "grab" },
                    "onclick": { "enable": true, "mode": "push" },
                    "resize": true
                },
                "modes": {
                    "grab": { "distance": 140, "line_linked": { "opacity": 0.3 } },
                    "push": { "particles_nb": 2 }
                }
            },
            "retina_detect": true
        });
    }

});
