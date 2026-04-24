document.addEventListener('DOMContentLoaded', () => {
    // Sticky Header Scroll Effect
    const header = document.getElementById('header');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Hero Carousel Logic
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.dot');
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');
    
    let currentSlide = 0;
    const totalSlides = slides.length;
    let autoPlayInterval;

    if(slides.length > 0) {
        function updateCarousel(index) {
            // Remove active classes
            slides.forEach(slide => slide.classList.remove('active'));
            dots.forEach(dot => dot.classList.remove('active'));
            
            // Add active class to current
            slides[index].classList.add('active');
            if(dots[index]) {
                dots[index].classList.add('active');
            }
        }

        function nextSlide() {
            currentSlide = (currentSlide + 1) % totalSlides;
            updateCarousel(currentSlide);
        }

        function prevSlide() {
            currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
            updateCarousel(currentSlide);
        }

        function startAutoPlay() {
            autoPlayInterval = setInterval(nextSlide, 5000); // 5 seconds
        }

        function resetAutoPlay() {
            clearInterval(autoPlayInterval);
            startAutoPlay();
        }

        nextBtn.addEventListener('click', () => {
            nextSlide();
            resetAutoPlay();
        });

        prevBtn.addEventListener('click', () => {
            prevSlide();
            resetAutoPlay();
        });

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                currentSlide = index;
                updateCarousel(currentSlide);
                resetAutoPlay();
            });
        });

        startAutoPlay();
    }

    // --- Full Stack Auth Integration ---
    const authBtn = document.getElementById('authBtn');
    const authDropdown = document.getElementById('authDropdown');

    if (authBtn && authDropdown) {
        function updateAuthState() {
            const token = localStorage.getItem('lux_token');
            
            if (token) {
                authBtn.title = "My Account";
                authBtn.innerHTML = '<i class="fas fa-user-circle"></i>';
                authDropdown.innerHTML = `
                    <a href="#">My Profile</a>
                    <a href="#">Orders</a>
                    <a href="wishlist.html">Wishlist</a>
                    <a href="#" id="logoutAction">Logout</a>
                `;
                
                document.getElementById('logoutAction')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    localStorage.removeItem('lux_token');
                    window.location.href = 'index.html'; // Refresh state safely
                });
            } else {
                authBtn.title = "Sign In";
                authBtn.innerHTML = '<i class="far fa-user"></i>';
                authDropdown.innerHTML = `
                    <a href="signin.html">Sign In</a>
                    <a href="signup.html">Create Account</a>
                `;
            }
        }
        updateAuthState();
    }

    // --- Phase 2 Enhancements ---

    // 1. Custom Magnetic Cursor
    const cursorDot = document.getElementById('cursor-dot');
    const cursorRing = document.getElementById('cursor-ring');

    if (cursorDot && cursorRing) {
        // Track mouse movement
        window.addEventListener('mousemove', (e) => {
            const posX = e.clientX;
            const posY = e.clientY;

            // Dot follows instantly
            cursorDot.style.left = `${posX}px`;
            cursorDot.style.top = `${posY}px`;

            // Ring follows with slight delay for dynamic feel
            cursorRing.animate({
                left: `${posX}px`,
                top: `${posY}px`
            }, { duration: 100, fill: "forwards" });
        });

        // Add magnetic hover effect to actionable elements
        const hoverSpans = document.querySelectorAll('a, button, .category-item, .product-card');
        
        hoverSpans.forEach(el => {
            el.addEventListener('mouseenter', () => {
                cursorDot.classList.add('hover-active');
                cursorRing.classList.add('hover-active');
            });
            el.addEventListener('mouseleave', () => {
                cursorDot.classList.remove('hover-active');
                cursorRing.classList.remove('hover-active');
            });
        });
    }

    // 2. Scroll Reveal Animations
    const revealElements = document.querySelectorAll('.reveal');

    if (revealElements.length > 0) {
        const revealOptions = {
            threshold: 0.15, // Trigger when 15% visible
            rootMargin: "0px 0px -50px 0px"
        };

        const revealObserver = new IntersectionObserver(function(entries, observer) {
            entries.forEach(entry => {
                if (!entry.isIntersecting) {
                    return;
                } else {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target); // Only animate once
                }
            });
        }, revealOptions);

        revealElements.forEach(el => {
            revealObserver.observe(el);
        });
    }

    // --- Phase 4 Database Wishlist ---
    
    // Instead of raw local storage caching for wishlist, we check DB if logged in.
    // For prototype simplicity, we will still fallback to local storage if not logged in.
    function getWishlist() {
        return JSON.parse(localStorage.getItem('lux_wishlist') || '[]');
    }

    function saveWishlist(list) {
        localStorage.setItem('lux_wishlist', JSON.stringify(list));
    }

    async function syncWishlistWithBackend() {
        const token = localStorage.getItem('lux_token');
        if(!token) return;

        try {
            const res = await fetch('/api/wishlist', {
                headers: { 'Authorization': 'Bearer ' + token }
            });
            if(res.ok) {
                const data = await res.json();
                saveWishlist(data.wishlist);
                updateWishlistBadge();
            }
        } catch (e) { console.error("Backend offline, using local wishlist"); }
    }

    function updateWishlistBadge() {
        const wishlist = getWishlist();
        const badges = document.querySelectorAll('.wishlist-badge');
        badges.forEach(b => { b.innerText = wishlist.length; });
    }

    updateWishlistBadge();
    syncWishlistWithBackend(); // attempt fresh data pull on load

    // Setup listeners purely on DOM (Delegated to allow dynamic products)
    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('.add-to-wishlist-btn');
        if (btn) {
            e.preventDefault();
            const card = btn.closest('.product-card');
            const name = card.querySelector('.name').innerText;
            const brand = card.querySelector('.brand').innerText;
            const price = card.querySelector('.current').innerText;
            const img = card.querySelector('img').src;
            const productId = card.getAttribute('data-id') || Date.now(); // mock id if not from DB
            const icon = btn.querySelector('i');

            let currentList = getWishlist();
            const existsIndex = currentList.findIndex(item => item.name === name);
            const token = localStorage.getItem('lux_token');

            if (existsIndex >= 0) {
                currentList.splice(existsIndex, 1);
                icon.classList.replace('fas', 'far');
                icon.style.color = 'inherit';
                if(token) fetch(`/api/wishlist/${productId}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer '+token } }).catch(e=>console.log(e));
            } else {
                currentList.push({ id: productId, name, brand, price, img });
                icon.classList.replace('far', 'fas');
                icon.style.color = 'var(--primary-color)';
                if(cursorRing) {
                    cursorRing.style.backgroundColor = 'var(--primary-color)';
                    setTimeout(()=> cursorRing.style.backgroundColor = 'transparent', 200);
                }
                if(token) fetch(`/api/wishlist/${productId}`, { method: 'POST', headers: { 'Authorization': 'Bearer '+token } }).catch(e=>console.log(e));
            }
            saveWishlist(currentList);
            updateWishlistBadge();
        }
    });

    // 2. Render and manage Wishlist Page (wishlist.html)
    const wishlistGrid = document.getElementById('wishlist-grid');
    if (wishlistGrid) {
        function renderWishlistPage() {
            const wishlist = getWishlist();
            wishlistGrid.innerHTML = '';
            
            if (wishlist.length === 0) {
                wishlistGrid.innerHTML = '<p style="color: #888; text-align: center; width: 100%; grid-column: 1 / -1; font-size: 1.2rem; padding: 40px 0;">Your wishlist is currently empty. Discover our collections to add items here.</p>';
                return;
            }

            wishlist.forEach((item, index) => {
                const cardHtml = `
                <div class="product-card" data-id="${item.id}" style="animation: fadeSlideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.1}s backwards;">
                    <div class="img-container">
                        <img src="${item.img}" alt="${item.name}">
                        <div class="hover-actions">
                            <button class="circle-btn remove-wishlist-btn" data-name="${item.name}" data-id="${item.id}" style="color: var(--primary-color);" title="Remove"><i class="fas fa-trash-alt"></i></button>
                            <button class="circle-btn" title="Move to Cart"><i class="fas fa-shopping-bag"></i></button>
                        </div>
                    </div>
                    <div class="product-info">
                        <h4 class="brand">${item.brand}</h4>
                        <p class="name">${item.name}</p>
                        <div class="price">
                            <span class="current">${item.price}</span>
                        </div>
                    </div>
                </div>
                `;
                wishlistGrid.insertAdjacentHTML('beforeend', cardHtml);
            });

            const removeBtns = document.querySelectorAll('.remove-wishlist-btn');
            removeBtns.forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const name = btn.getAttribute('data-name');
                    const id = btn.getAttribute('data-id');
                    let currentList = getWishlist();
                    currentList = currentList.filter(i => i.name !== name);
                    saveWishlist(currentList);
                    updateWishlistBadge();
                    renderWishlistPage(); 

                    const token = localStorage.getItem('lux_token');
                    if(token && id) {
                        try { await fetch(`/api/wishlist/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer '+token } }); } catch (e) {}
                    }
                });
            });
        }
        renderWishlistPage();
    }

    // Replace static index.html grid with Backend DB data if live
    const mainGrid = document.querySelector('.products-section .product-grid');
    if(mainGrid && !wishlistGrid) {
        async function loadProductsFromServer() {
            try {
                const res = await fetch('/api/products');
                if(!res.ok) return; // Silent fallback to static html
                const products = await res.json();
                if(products.length > 0) {
                    mainGrid.innerHTML = ''; // Wipe static data
                    products.forEach((prod) => {
                        const isInWishlist = getWishlist().find(w => w.name === prod.name);
                        const heartClass = isInWishlist ? 'fas' : 'far';
                        const heartColor = isInWishlist ? 'style="color: var(--primary-color)"' : '';
                        const cardHtml = `
                        <div class="product-card" data-id="${prod.id}">
                            <div class="img-container">
                                <img src="${prod.img}" alt="${prod.name}">
                                <div class="hover-actions">
                                    <button class="circle-btn add-to-wishlist-btn"><i class="${heartClass} fa-heart" ${heartColor}></i></button>
                                    <button class="circle-btn"><i class="fas fa-shopping-bag"></i></button>
                                </div>
                            </div>
                            <div class="product-info">
                                <h4 class="brand">${prod.brand}</h4>
                                <p class="name">${prod.name}</p>
                                <div class="price"><span class="current">₹ ${prod.price}</span></div>
                            </div>
                        </div>`;
                        mainGrid.insertAdjacentHTML('beforeend', cardHtml);
                    });
                }
            } catch (e) { console.log("Backend offline, using static products."); }
        }
        loadProductsFromServer();
    }

});
