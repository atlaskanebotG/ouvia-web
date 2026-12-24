(function () {
  'use strict';

  var STORAGE_KEY = 'ouvia_practice_v4_mi';

  var PRESETS = {
    restaurant: {
      name: 'Made in Italy Trattoria',
      hours: 'Sun–Thu 3:00 PM – 9:00 PM',
      kind: 'Italian Trattoria · Glen Ellyn · Practice preview',
      headline: 'Authentic Neapolitan cuisine in downtown Glen Ellyn',
      cta: 'Call (630) 469-4146',
      secondary: 'See the menu',
      listTitle: 'From the menu',
      featName: 'Gnocchi',
      featDesc: "Nonno's homemade potato gnocchi served in our house-made San Marzano tomato sauce",
      featPrice: '$23',
      items: [
        { name: 'Linguine Vongole', desc: "Linguine pasta w/ Taylor's Manila clams, garlic, 1923 olive oil, chili and fresh parsley", price: '$30' },
        { name: 'Tiramisu (in-house)', desc: 'Homemade by Nonna', price: '$9' }
      ],
      address: '476 Forest Ave, Glen Ellyn, IL 60137',
      theme: 'forest',
      photoIndex: 0,
      photos: [
        { src: 'demos/restaurant/assets/img/hero.webp', alt: 'Creamy pasta with salmon, plated, from Made in Italy Trattoria' },
        { src: 'demos/restaurant/assets/img/strip-1.webp', alt: 'Caprese with roasted tomatoes from Made in Italy Trattoria' },
        { src: 'demos/restaurant/assets/img/band.webp', alt: 'Guests at a wine tasting at Made in Italy Trattoria' }
      ]
    },
    hvac: {
      name: "Chappel's Heating, Cooling & Home Performance",
      hours: '',
      kind: 'Heating, Cooling & Home Performance · Practice preview',
      headline: 'Heating, cooling and home performance in DuPage County',
      cta: 'Call (630) 668-3466',
      secondary: 'See services',
      listTitle: 'Services',
      featName: 'Heating repair',
      featDesc: 'Furnaces, heat pumps and boilers · $99 initial service call',
      featPrice: '',
      items: [
        { name: 'Furnace maintenance', desc: 'Seasonal clean and check: burners, heat exchanger, safety controls, flue pipe', price: '' },
        { name: 'Cooling repair', desc: 'Air conditioning, heat pumps and ductless units', price: '' }
      ],
      address: '470 Mission Street, Suite 12, Carol Stream, IL 60188',
      theme: 'navy',
      photoIndex: 0,
      photos: [
        { src: 'assets/img/practice-hvac-furnace-tech.webp', alt: "Chappel's technician with a headlamp working on a furnace" },
        { src: 'assets/img/practice-hvac-ac-service.webp', alt: "Chappel's technician servicing an outdoor AC unit" },
        { src: 'assets/img/practice-hvac-van.webp', alt: "Chappel's service van parked in a driveway" }
      ]
    }
  };

  function loadSaved() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function writeSaved(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage quota or private mode restrictions
    }
  }

  var saved = loadSaved();
  var currentIndustry = (saved._active && PRESETS[saved._active]) ? saved._active : 'hvac';

  var els = {
    tabs: Array.prototype.slice.call(document.querySelectorAll('.ind-tab')),
    edName: document.getElementById('ed-name'),
    edHours: document.getElementById('ed-hours'),
    edItemName: document.getElementById('ed-item-name'),
    edItemPrice: document.getElementById('ed-item-price'),
    edPhotos: document.getElementById('ed-photos'),
    themeBtns: Array.prototype.slice.call(document.querySelectorAll('.theme-swatch')),
    resetBtn: document.getElementById('ed-reset'),
    status: document.getElementById('ed-status'),
    frameBtns: Array.prototype.slice.call(document.querySelectorAll('.frame-btn')),
    previewShell: document.getElementById('preview-shell'),
    miniSite: document.getElementById('mini-site'),
    pvBrand: document.getElementById('pv-brand'),
    pvHours: document.getElementById('pv-hours'),
    pvKind: document.getElementById('pv-kind'),
    pvHeadline: document.getElementById('pv-headline'),
    pvCta: document.getElementById('pv-cta'),
    pvSecondary: document.getElementById('pv-secondary'),
    pvPhoto: document.getElementById('pv-photo'),
    pvListTitle: document.getElementById('pv-list-title'),
    pvFeatName: document.getElementById('pv-feat-name'),
    pvFeatDesc: document.getElementById('pv-feat-desc'),
    pvFeatPrice: document.getElementById('pv-feat-price'),
    pvItem2Name: document.getElementById('pv-item2-name'),
    pvItem2Desc: document.getElementById('pv-item2-desc'),
    pvItem2Price: document.getElementById('pv-item2-price'),
    pvItem3Name: document.getElementById('pv-item3-name'),
    pvItem3Desc: document.getElementById('pv-item3-desc'),
    pvItem3Price: document.getElementById('pv-item3-price'),
    pvAddress: document.getElementById('pv-address')
  };

  function getState(ind) {
    var base = PRESETS[ind];
    var overrides = saved[ind] || {};
    return {
      name: typeof overrides.name === 'string' ? overrides.name : base.name,
      hours: typeof overrides.hours === 'string' ? overrides.hours : base.hours,
      featName: typeof overrides.featName === 'string' ? overrides.featName : base.featName,
      featPrice: typeof overrides.featPrice === 'string' ? overrides.featPrice : base.featPrice,
      theme: typeof overrides.theme === 'string' ? overrides.theme : base.theme,
      photoIndex: typeof overrides.photoIndex === 'number' && base.photos[overrides.photoIndex] ? overrides.photoIndex : base.photoIndex
    };
  }

  function applyThemeClass(theme) {
    els.miniSite.classList.remove('theme-forest', 'theme-terracotta', 'theme-navy', 'theme-espresso');
    els.miniSite.classList.add('theme-' + theme);
    els.themeBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-theme') === theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderPhotos(ind, activeIndex) {
    var photos = PRESETS[ind].photos;
    els.edPhotos.textContent = '';
    photos.forEach(function (ph, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-opt' + (idx === activeIndex ? ' is-active' : '');
      btn.setAttribute('aria-label', 'Use photo: ' + ph.alt);
      btn.setAttribute('aria-pressed', idx === activeIndex ? 'true' : 'false');
      var img = document.createElement('img');
      img.src = ph.src;
      img.alt = ph.alt;
      img.width = 160;
      img.height = 120;
      btn.appendChild(img);
      btn.addEventListener('click', function () {
        updateField('photoIndex', idx);
        renderPhotos(currentIndustry, idx);
        var chosen = PRESETS[currentIndustry].photos[idx];
        els.pvPhoto.src = chosen.src;
        els.pvPhoto.alt = chosen.alt;
      });
      els.edPhotos.appendChild(btn);
    });
  }

  function renderAll(statusText) {
    var base = PRESETS[currentIndustry];
    var st = getState(currentIndustry);

    els.tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-industry') === currentIndustry;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    els.edName.value = st.name;
    els.edHours.value = st.hours;
    els.edItemName.value = st.featName;
    els.edItemPrice.value = st.featPrice;

    els.pvBrand.textContent = st.name || base.name;
    els.pvHours.textContent = st.hours || base.hours;
    els.pvHours.hidden = !els.pvHours.textContent;
    els.pvKind.textContent = base.kind;
    els.pvHeadline.textContent = base.headline;
    els.pvCta.textContent = base.cta;
    els.pvSecondary.textContent = base.secondary;
    els.pvListTitle.textContent = base.listTitle;
    els.pvFeatName.textContent = st.featName || base.featName;
    els.pvFeatDesc.textContent = base.featDesc;
    els.pvFeatPrice.textContent = st.featPrice || base.featPrice;
    els.pvFeatPrice.hidden = !els.pvFeatPrice.textContent;
    els.pvItem2Price.hidden = !base.items[0].price;
    els.pvItem3Price.hidden = !base.items[1].price;
    els.pvItem2Name.textContent = base.items[0].name;
    els.pvItem2Desc.textContent = base.items[0].desc;
    els.pvItem2Price.textContent = base.items[0].price;
    els.pvItem3Name.textContent = base.items[1].name;
    els.pvItem3Desc.textContent = base.items[1].desc;
    els.pvItem3Price.textContent = base.items[1].price;
    els.pvAddress.textContent = base.address;

    var chosenPhoto = base.photos[st.photoIndex] || base.photos[0];
    els.pvPhoto.src = chosenPhoto.src;
    els.pvPhoto.alt = chosenPhoto.alt;

    renderPhotos(currentIndustry, st.photoIndex);
    applyThemeClass(st.theme);

    if (statusText) {
      els.status.textContent = statusText;
    }
  }

  function updateField(field, value) {
    if (!saved[currentIndustry]) {
      saved[currentIndustry] = {};
    }
    saved[currentIndustry][field] = value;
    saved._active = currentIndustry;
    writeSaved(saved);
    els.status.textContent = 'Updated live · Saved in browser';
  }

  els.tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      currentIndustry = tab.getAttribute('data-industry');
      saved._active = currentIndustry;
      writeSaved(saved);
      renderAll('Switched industry');
    });
  });

  els.edName.addEventListener('input', function () {
    var val = els.edName.value;
    els.pvBrand.textContent = val || PRESETS[currentIndustry].name;
    updateField('name', val);
  });

  els.edHours.addEventListener('input', function () {
    var val = els.edHours.value;
    els.pvHours.textContent = val || PRESETS[currentIndustry].hours;
    els.pvHours.hidden = !els.pvHours.textContent;
    updateField('hours', val);
  });

  els.edItemName.addEventListener('input', function () {
    var val = els.edItemName.value;
    els.pvFeatName.textContent = val || PRESETS[currentIndustry].featName;
    updateField('featName', val);
  });

  els.edItemPrice.addEventListener('input', function () {
    var val = els.edItemPrice.value;
    els.pvFeatPrice.textContent = val || PRESETS[currentIndustry].featPrice;
    els.pvFeatPrice.hidden = !els.pvFeatPrice.textContent;
    updateField('featPrice', val);
  });

  els.themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var theme = btn.getAttribute('data-theme');
      applyThemeClass(theme);
      updateField('theme', theme);
    });
  });

  els.resetBtn.addEventListener('click', function () {
    delete saved[currentIndustry];
    writeSaved(saved);
    renderAll('Reset to default');
  });

  els.frameBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var frame = btn.getAttribute('data-frame');
      els.previewShell.setAttribute('data-frame', frame);
      els.frameBtns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  });

  renderAll('Saved in your browser');

  // Lazy-load videos when scrolled near viewport
  var videos = Array.prototype.slice.call(document.querySelectorAll('video.lazy-video'));
  if ('IntersectionObserver' in window && videos.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var vid = entry.target;
        if (entry.isIntersecting) {
          if (vid.preload === 'none') {
            vid.preload = 'metadata';
            vid.load();
          }
          var p = vid.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } else {
          vid.pause();
        }
      });
    }, { rootMargin: '200px 0px' });
    videos.forEach(function (v) { io.observe(v); });
  }
})();
