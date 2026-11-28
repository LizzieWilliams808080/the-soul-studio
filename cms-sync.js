/* The Soul Studio — Pages CMS live content sync
   Reads data/settings.json, data/photos.json, and data/events.json when hosted online.
   Falls back gracefully to the built-in HTML if viewed locally without a server. */
(function () {
  function fetchJson(path) {
    return fetch(path + '?v=' + Math.floor(Date.now() / 60000))
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 1. Sync Studio Settings (Google review count, FHT badge, Square link, Web3Forms key)
  fetchJson('data/settings.json').then(function (cfg) {
    if (!cfg) return;
    if (cfg.google_review_count) {
      document.querySelectorAll('[data-cms-review-count]').forEach(function (el) {
        el.textContent = String(cfg.google_review_count);
      });
    }
    if (cfg.show_fht_membership) {
      document.querySelectorAll('[data-cms-fht-pill]').forEach(function (el) {
        el.textContent = cfg.fht_membership_label || 'Member of the Federation of Holistic Therapists (FHT)';
        el.style.display = '';
      });
    }
    if (cfg.square_egift_url) {
      document.querySelectorAll('[data-cms-square-link]').forEach(function (el) {
        el.setAttribute('href', cfg.square_egift_url);
      });
    }
    if (cfg.web3forms_access_key) {
      var form = document.querySelector('[data-cms-booking-form]');
      if (form) {
        form.setAttribute('action', 'https://api.web3forms.com/submit');
        var existing = form.querySelector('input[name="access_key"]');
        if (!existing) {
          var inp = document.createElement('input');
          inp.type = 'hidden';
          inp.name = 'access_key';
          inp.value = cfg.web3forms_access_key;
          form.prepend(inp);
        } else {
          existing.value = cfg.web3forms_access_key;
        }
      }
    }
  });

  // 2. Sync Photos across all 9 pages
  fetchJson('data/photos.json').then(function (photos) {
    if (!photos) return;
    document.querySelectorAll('[data-cms-img]').forEach(function (img) {
      var key = img.getAttribute('data-cms-img');
      if (key && photos[key]) {
        var val = photos[key].replace(/^\//, '');
        if (img.getAttribute('src') !== val) {
          img.setAttribute('src', val);
        }
      }
    });
  });

  // 3. Sync Upcoming Events list on events.html
  var evContainer = document.querySelector('[data-cms-events-list]');
  if (evContainer) {
    fetchJson('data/events.json').then(function (data) {
      if (!data || !Array.isArray(data.events) || data.events.length === 0) return;
      evContainer.innerHTML = data.events.map(function (ev) {
        var imgSrc = esc((ev.image || 'assets/events-outdoor-bright-singing-bowl.webp').replace(/^\//, ''));
        var isContain = ev.image_fit === 'contain';
        var imgStyle = isContain
          ? 'width:100%;height:100%;object-fit:contain;background:#2D2430;'
          : 'width:100%;height:100%;object-fit:cover;';
        var targetAttr = ev.open_new_tab ? ' target="_blank" rel="noopener"' : '';
        var metaParts = [ev.date_time, ev.location, ev.price].filter(Boolean).map(esc).join(' &middot; ');
        return (
          '<div class="spotlight-card" style="margin-bottom:28px;">' +
            '<div class="spotlight-media" style="' + (isContain ? 'background:#2D2430;' : '') + '">' +
              '<img src="' + imgSrc + '" alt="' + esc(ev.title) + '" style="' + imgStyle + '">' +
            '</div>' +
            '<div class="spotlight-body">' +
              (ev.eyebrow ? '<div class="eyebrow">' + esc(ev.eyebrow) + '</div>' : '') +
              '<h3>' + esc(ev.title) + '</h3>' +
              (metaParts ? '<p style="font-weight:600;color:var(--gold-deep,#8E6730);margin-bottom:12px;">' + metaParts + '</p>' : '') +
              '<p>' + esc(ev.description) + '</p>' +
              (ev.button_url ? '<div class="btn-row"><a class="btn btn-primary" href="' + esc(ev.button_url) + '"' + targetAttr + '>' + esc(ev.button_label || 'Book Your Space') + ' &rarr;</a></div>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    });
  }
})();
