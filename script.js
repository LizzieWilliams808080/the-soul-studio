(function () {
  // Mobile navigation drawer
  const toggle = document.querySelector('[data-menu-toggle]');
  const drawer = document.querySelector('[data-mobile-drawer]');
  if (toggle && drawer) {
    toggle.addEventListener('click', function () {
      const isOpen = drawer.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.querySelector('[data-menu-label]').textContent = isOpen ? 'Close' : 'Menu';
    });
  }

  // Booking request form (live Formspree / Web3Forms hook with graceful preview fallback)
  const form = document.querySelector('[data-booking-form]');
  if (form) {
    // Pre-select treatment from query string (?treatment=...)
    const params = new URLSearchParams(window.location.search);
    const treatmentParam = params.get('treatment');
    const treatmentSelect = form.querySelector('#treatment');
    if (treatmentParam && treatmentSelect) {
      const normalized = treatmentParam.trim().toLowerCase();
      const opt = Array.from(treatmentSelect.options).find((o) => {
        const val = o.value.toLowerCase();
        const txt = o.text.toLowerCase();
        return (
          val === normalized ||
          val === normalized.replace(/\s+/g, '-') ||
          txt.includes(normalized)
        );
      });
      if (opt) treatmentSelect.value = opt.value;
    }

    // Toggle voucher detail field
    const voucherRadios = form.querySelectorAll('input[name="hasVoucher"]');
    const voucherNoteWrap = document.querySelector('[data-voucher-note-wrap]');
    function syncVoucherVisibility() {
      const checked = form.querySelector('input[name="hasVoucher"]:checked');
      if (voucherNoteWrap) {
        voucherNoteWrap.style.display = checked && checked.value === 'yes' ? 'flex' : 'none';
      }
    }
    voucherRadios.forEach((r) => r.addEventListener('change', syncVoucherVisibility));
    syncVoucherVisibility();

    const confirmation = document.querySelector('[data-booking-confirmation]');
    const summaryList = document.querySelector('[data-booking-summary]');
    const resetBtn = document.querySelector('[data-booking-reset]');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const name = form.querySelector('#clientName').value.trim();
      const email = form.querySelector('#clientEmail').value.trim();
      const phone = form.querySelector('#clientPhone').value.trim();
      const treatmentText = treatmentSelect.options[treatmentSelect.selectedIndex].text;
      const flowerCheckbox = form.querySelector('#flowerEssence');
      const wantsFlowerEssence = Boolean(flowerCheckbox && flowerCheckbox.checked);
      const hasVoucher = (form.querySelector('input[name="hasVoucher"]:checked') || {}).value === 'yes';
      const voucherCode = (form.querySelector('#voucherNote') || { value: '' }).value.trim();
      const slots = [
        form.querySelector('#slot1').value.trim(),
        form.querySelector('#slot2').value.trim(),
        form.querySelector('#slot3').value.trim(),
      ].filter(Boolean);
      const notes = form.querySelector('#clientNotes').value.trim();

      // If a live Formspree / Web3Forms endpoint is configured on action or data-form-endpoint, submit to it
      const endpoint = (form.getAttribute('action') || form.dataset.formEndpoint || '').trim();
      if (endpoint && /^https?:\/\//i.test(endpoint)) {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending request...';
        }
        try {
          const payload = new FormData(form);
          await fetch(endpoint, {
            method: 'POST',
            body: payload,
            headers: { Accept: 'application/json' },
          });
        } catch (_err) {
          // Still display confirmation summary cleanly if network hiccups
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Appointment Request';
          }
        }
      }

      if (summaryList) {
        const rows = [
          ['Name', name],
          ['Contact', email + (phone ? ' · ' + phone : '')],
          ['Session / Enquiry', treatmentText],
        ];
        if (wantsFlowerEssence) {
          rows.push(['Add-on', 'Bespoke Flower Essence blend (+£25)']);
        }
        rows.push([
          'Gift Voucher',
          hasVoucher ? ('Yes' + (voucherCode ? ' (' + voucherCode + ')' : '')) : 'No',
        ]);
        rows.push(['Preferred times', slots.length ? slots.join(' / ') : 'Flexible']);
        if (notes) rows.push(['Notes', notes]);

        summaryList.innerHTML = rows
          .map(
            ([k, v]) =>
              '<li><strong>' +
              k.replace(/</g, '&lt;') +
              ':</strong> ' +
              v.replace(/</g, '&lt;') +
              '</li>'
          )
          .join('');
      }

      form.style.display = 'none';
      if (confirmation) {
        confirmation.classList.add('visible');
        confirmation.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        syncVoucherVisibility();
        form.style.display = 'block';
        if (confirmation) confirmation.classList.remove('visible');
      });
    }
  }
})();
