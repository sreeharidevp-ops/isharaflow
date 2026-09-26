/* IsharaFlow — main.js
 * All page interactivity: loader, theme toggle, sticky nav, scroll-reveal,
 * back-to-top, hero 3D tilt, testimonial slider, script-driven in-page
 * navigation (smooth scroll only — the URL is never modified), and the
 * contact form submit handler.
 */

    // ══ LOADER: icon → logo → page ══
    window.addEventListener('load', () => {
      const loaderIcon = document.getElementById('loaderIcon');
      const loaderLogo = document.getElementById('loaderLogo');
      const loader     = document.getElementById('loader');

      // After ~2.6s: fade out the gif icon
      setTimeout(() => {
        loaderIcon.classList.add('fade-out');
        // Slightly after icon starts fading: fade in the logo
        setTimeout(() => {
          loaderLogo.classList.add('fade-in');
          // After logo is visible for ~800ms: fade out entire loader
          setTimeout(() => {
            loader.classList.add('hidden');
          }, 800);
        }, 400);
      }, 2600);
    });

    // ══ THEME TOGGLE ══
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon   = document.getElementById('themeIcon');
    const savedTheme  = localStorage.getItem('isharaflow-theme');
    if (savedTheme === 'light') applyLight();

    themeToggle.addEventListener('click', () => {
      if (document.body.classList.contains('light-mode')) {
        document.body.classList.remove('light-mode');
        themeIcon.className = 'bi bi-moon-fill';
        localStorage.setItem('isharaflow-theme', 'dark');
      } else {
        applyLight();
        localStorage.setItem('isharaflow-theme', 'light');
      }
    });

    function applyLight() {
      document.body.classList.add('light-mode');
      themeIcon.className = 'bi bi-sun-fill';
    }

    // ══ STICKY NAV ══
    const nav = document.getElementById('mainNav');
    window.addEventListener('scroll', () => { nav.classList.toggle('scrolled', window.scrollY > 60); }, { passive: true });

    // ══ SCROLL REVEAL ══
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(el => observer.observe(el));

    // Immediately resolve any reveal elements already in the viewport on
    // load (hero content, etc.) so there's no flash of the offset/hidden
    // state before the observer's first async callback fires.
    requestAnimationFrame(() => {
      reveals.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('visible');
          observer.unobserve(el);
        }
      });
    });

    // ══ BACK TO TOP ══
    const btn = document.getElementById('backToTop');
    window.addEventListener('scroll', () => { btn.classList.toggle('visible', window.scrollY > 400); }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // ══ HERO 3D TILT ══
    (function() {
      const scene   = document.getElementById('heroScene');
      const tilt    = document.getElementById('heroTilt');
      const cursor  = document.getElementById('heroCursor');
      if (!scene) return;

      const MAX_TILT = 14; // degrees
      let rafId = null;
      let targetRX = 0, targetRY = 0;
      let currentRX = 0, currentRY = 0;

      scene.addEventListener('mousemove', (e) => {
        const rect = scene.getBoundingClientRect();
        const cx = rect.left + rect.width  / 2;
        const cy = rect.top  + rect.height / 2;
        const dx = (e.clientX - cx) / (rect.width  / 2);  // -1 … 1
        const dy = (e.clientY - cy) / (rect.height / 2);  // -1 … 1
        targetRY =  dx * MAX_TILT;
        targetRX = -dy * MAX_TILT;

        // Move custom cursor
        cursor.style.left = (e.clientX - rect.left) + 'px';
        cursor.style.top  = (e.clientY - rect.top)  + 'px';

        if (!rafId) rafId = requestAnimationFrame(animateTilt);
      });

      scene.addEventListener('mouseleave', () => {
        targetRX = 0; targetRY = 0;
        if (!rafId) rafId = requestAnimationFrame(animateTilt);
      });

      function animateTilt() {
        currentRX += (targetRX - currentRX) * 0.12;
        currentRY += (targetRY - currentRY) * 0.12;
        tilt.style.transform = `rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg)`;

        // Keep animating if not settled
        if (Math.abs(targetRX - currentRX) > 0.05 || Math.abs(targetRY - currentRY) > 0.05) {
          rafId = requestAnimationFrame(animateTilt);
        } else {
          rafId = null;
        }
      }

      // Touch support — gentle tilt on touch devices using device orientation
      if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', (e) => {
          const gamma = Math.max(-30, Math.min(30, e.gamma || 0)); // L-R
          const beta  = Math.max(-30, Math.min(30, (e.beta  || 0) - 45)); // F-B
          targetRY =  (gamma / 30) * MAX_TILT * 0.5;
          targetRX = -(beta  / 30) * MAX_TILT * 0.5;
          if (!rafId) rafId = requestAnimationFrame(animateTilt);
        });
      }
    })();
    // ══ TESTIMONIAL SLIDER ══
    (function() {
      const slider = document.querySelector('.testimonial-slider');
      const track  = document.getElementById('testimonialTrack');
      const dotsWrap = document.getElementById('testimonialDots');
      const prevBtn = document.getElementById('testimonialPrev');
      const nextBtn = document.getElementById('testimonialNext');
      if (!slider || !track) return;

      const slides = track.querySelectorAll('.testimonial-slide');
      const total  = slides.length;
      let index = 0;
      let autoTimer = null;

      slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.className = 'testimonial-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
      });
      const dots = dotsWrap.querySelectorAll('.testimonial-dot');

      function update() {
        track.style.transform = `translateX(-${index * 100}%)`;
        dots.forEach((d, i) => d.classList.toggle('active', i === index));
      }
      function goTo(i) { index = (i + total) % total; update(); restartAutoplay(); }
      function next() { goTo(index + 1); }
      function prev() { goTo(index - 1); }

      nextBtn.addEventListener('click', next);
      prevBtn.addEventListener('click', prev);

      function startAutoplay() { autoTimer = setInterval(next, 5000); }
      function restartAutoplay() { clearInterval(autoTimer); startAutoplay(); }
      startAutoplay();

      slider.addEventListener('mouseenter', () => clearInterval(autoTimer));
      slider.addEventListener('mouseleave', startAutoplay);

      // Touch swipe support
      let startX = 0, isTouching = false;
      track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; isTouching = true; }, { passive: true });
      track.addEventListener('touchend', e => {
        if (!isTouching) return;
        isTouching = false;
        const diff = startX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 40) { diff > 0 ? next() : prev(); }
      });
    })();

    // ══ SCRIPT-DRIVEN SECTION NAVIGATION (URL never changes) ══
    // Every in-page "#section" link is intercepted here: the native jump
    // is prevented and we smooth-scroll to the target ourselves (offset
    // for the fixed navbar). The address bar is left untouched — no hash
    // is ever added, removed, or updated. Also closes the mobile menu.
    (function () {
      const navEl     = document.getElementById('mainNav');
      const navMenuEl = document.getElementById('navMenu');

      function navOffset() {
        return navEl ? navEl.offsetHeight : 0;
      }

      function scrollToSection(id) {
        const target = document.getElementById(id);
        if (!target) return false;

        const top = target.getBoundingClientRect().top + window.pageYOffset - navOffset();
        window.scrollTo({ top, behavior: 'smooth' });
        return true;
      }

      document.querySelectorAll('a[href^="#"]').forEach(link => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;

        const id = href.slice(1);
        if (!document.getElementById(id)) return; // not an in-page section, let browser handle it

        link.addEventListener('click', (e) => {
          e.preventDefault(); // stops the native jump AND stops the URL from changing
          scrollToSection(id);

          if (navMenuEl && navMenuEl.classList.contains('show')) {
            const c = bootstrap.Collapse.getInstance(navMenuEl);
            if (c) c.hide();
          }
        });
      });
    })();

	
// Dynamic Form script
document.getElementById('contactForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const form = this;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    const captchaError = document.getElementById('captchaError');

    // ══ reCAPTCHA gate ══
    // Blocks submission until the widget is checked. This only verifies
    // client-side that a token exists — it is NOT sent anywhere for
    // server-side verification, since this form has no backend of its
    // own (it posts straight to Google Forms). Treat this as a basic
    // bot deterrent, not airtight spam protection.
    const captchaResponse =
        (typeof grecaptcha !== 'undefined') ? grecaptcha.getResponse() : '';

    if (!captchaResponse) {
        if (captchaError) captchaError.classList.add('visible');
        return;
    }
    if (captchaError) captchaError.classList.remove('visible');

    // Loading state
    submitBtn.innerHTML =
        'Sending... <i class="bi bi-arrow-repeat"></i>';
    submitBtn.disabled = true;

    // Collect form data
    const formData = new FormData(form);

    // Google Form URL
    const googleFormURL =
        'https://docs.google.com/forms/u/0/d/e/1FAIpQLScxamYaWLrIGKyBG-gHh4rTYIFtoZ9qrfwou8She5-pQvRbNg/formResponse';

    fetch(googleFormURL, {
        method: 'POST',
        body: formData,
        mode: 'no-cors'
    })
    .then(() => {

        // Clear form
        form.reset();
        if (typeof grecaptcha !== 'undefined') grecaptcha.reset();

        // Success state
        submitBtn.innerHTML =
            'Message Sent! <i class="bi bi-check-circle-fill"></i>';

        submitBtn.style.backgroundColor = '#28a745';
        submitBtn.disabled = false;

        // Success message
        alert(
            'Thank you for contacting us!\n\n' +
            'Your message has been received. We will get back to you soon.'
        );

        // Restore button
        setTimeout(() => {
            submitBtn.innerHTML = originalText;
            submitBtn.style.backgroundColor = '';
        }, 4000);

    })
    .catch((error) => {

        console.error('Form submission error:', error);

        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;

        alert(
            'Something went wrong.\n\n' +
            'Please try again later.'
        );
    });
});
 (function () {
      var buttons = document.querySelectorAll('.js-choose-plan');
      var planField = document.getElementById('aptPopupDoctor');
      var formWrap = document.querySelector('.contact-form-wrap');

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var plan = btn.getAttribute('data-plan') || '';
          var price = btn.getAttribute('data-price') || '';

          // Select the matching option in the "Plan" dropdown.
          if (planField) {
            planField.value = plan;
            planField.dispatchEvent(new Event('change', { bubbles: true }));
          }

          // Also drop a friendly summary into the free-text "Interested in" field.
          if (interestField && plan) {
            interestField.value = plan + ' Plan' + (price ? ' (' + price + ')' : '');
          }

          // Wait for the smooth-scroll (driven by js/main.js) to land on #contact,
          // then focus the details field and give the form a brief highlight.
          setTimeout(function () {
            if (formWrap) {
              formWrap.classList.add('form-highlight');
              setTimeout(function () { formWrap.classList.remove('form-highlight'); }, 1500);
            }
            var detailsField = document.getElementById('contactDetails');
            if (detailsField) {
              detailsField.focus({ preventScroll: true });
            }
          }, 550);
        });
      });
    })();