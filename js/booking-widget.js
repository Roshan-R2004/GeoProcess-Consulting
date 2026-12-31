/* GeoProcess Consulting — Live Multi-Timezone Consultation Booking Widget */
(function () {
  var BOOKING_API_URL =
    'https://script.google.com/macros/s/AKfycbzVSoIyLwVIO8qA0nYH_981tmQXNLDY-aRKAe08x7_4u077ZmUHQ_QDHPYvUKkwxMtT/exec';
  var CONTACT_API_URL =
    'https://script.google.com/macros/s/AKfycbzsMxwMMyOey_Nqe783GViWusNQU1U-hLY2CEDYPsbEEEFqXhFd9mJikizDLIp1z5nk/exec';
  var BUSINESS_TZ = 'Asia/Kolkata';

  var COMMON_TIMEZONES = [
    { value: 'Asia/Kolkata', label: 'India Standard Time (Asia/Kolkata · IST)' },
    { value: 'America/New_York', label: 'US Eastern Time (America/New_York)' },
    { value: 'America/Chicago', label: 'US Central Time (America/Chicago)' },
    { value: 'America/Denver', label: 'US Mountain Time (America/Denver)' },
    { value: 'America/Los_Angeles', label: 'US Pacific Time (America/Los_Angeles)' },
    { value: 'America/Toronto', label: 'Canada Eastern (America/Toronto)' },
    { value: 'Europe/London', label: 'United Kingdom (Europe/London)' },
    { value: 'Europe/Berlin', label: 'Central Europe (Europe/Berlin)' },
    { value: 'Europe/Paris', label: 'France / CET (Europe/Paris)' },
    { value: 'Asia/Dubai', label: 'UAE / Gulf (Asia/Dubai · GST)' },
    { value: 'Asia/Riyadh', label: 'Saudi Arabia (Asia/Riyadh · AST)' },
    { value: 'Asia/Singapore', label: 'Singapore (Asia/Singapore · SGT)' },
    { value: 'Australia/Sydney', label: 'Australia Eastern (Australia/Sydney)' },
    { value: 'Australia/Brisbane', label: 'Australia Brisbane (Australia/Brisbane)' },
    { value: 'Australia/Perth', label: 'Australia Western (Australia/Perth)' },
    { value: 'Pacific/Auckland', label: 'New Zealand (Pacific/Auckland)' },
    { value: 'UTC', label: 'Coordinated Universal Time (UTC)' }
  ];

  function getTodayDateKey(tz) {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      var v = {};
      parts.forEach(function (p) {
        if (p.type !== 'literal') v[p.type] = p.value;
      });
      return v.year + '-' + v.month + '-' + v.day;
    } catch (e) {
      var d = new Date();
      return (
        d.getFullYear() +
        '-' +
        String(d.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.getDate()).padStart(2, '0')
      );
    }
  }

  function addDays(dateKey, days) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    if (!m) return dateKey;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    d.setUTCDate(d.getUTCDate() + days);
    return (
      String(d.getUTCFullYear()).padStart(4, '0') +
      '-' +
      String(d.getUTCMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getUTCDate()).padStart(2, '0')
    );
  }

  function formatTimeForTz(dateObj, tz) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(dateObj);
    } catch (e) {
      return dateObj.toTimeString().slice(0, 5);
    }
  }

  function getTzShortName(dateObj, tz) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        timeZoneName: 'short',
      }).formatToParts(dateObj);
      var tzPart = parts.find(function (p) { return p.type === 'timeZoneName'; });
      return tzPart ? tzPart.value : tz;
    } catch (e) {
      return tz;
    }
  }

  function parseIstSlotToDate(dateKey, timeStr) {
    var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    if (!dm) return null;
    var t = String(timeStr || '').trim();
    var m24 = /^(\d{1,2}):(\d{2})/.exec(t);
    if (!m24) return null;
    var h = parseInt(m24[1], 10);
    var min = parseInt(m24[2], 10);
    if (/pm/i.test(t) && h < 12) h += 12;
    if (/am/i.test(t) && h === 12) h = 0;
    var utcMs = Date.UTC(+dm[1], +dm[2] - 1, +dm[3], h, min) - 330 * 60000;
    return new Date(utcMs);
  }

  function fetchAvailabilityJsonp(dateKey) {
    return new Promise(function (resolve, reject) {
      var cbName = 'gpBookingCb_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () {
        cleanup();
        reject(new Error('Availability request timed out.'));
      }, 10000);

      function cleanup() {
        done = true;
        clearTimeout(timer);
        if (script.parentNode) script.parentNode.removeChild(script);
        try {
          delete window[cbName];
        } catch (e) {
          window[cbName] = undefined;
        }
      }

      window[cbName] = function (data) {
        if (done) return;
        cleanup();
        resolve(data);
      };

      script.onerror = function () {
        if (done) return;
        cleanup();
        reject(new Error('Google Calendar connection failed.'));
      };

      script.src =
        BOOKING_API_URL +
        '?action=availability&date=' +
        encodeURIComponent(dateKey) +
        '&callback=' +
        cbName;
      document.body.appendChild(script);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var dateInput = document.getElementById('booking-date');
    var tzSelect = document.getElementById('booking-timezone');
    var tzBadge = document.getElementById('booking-tz-active');
    var form = document.getElementById('booking-form');
    if (!dateInput || !form) return;

    var detectedTz = 'Asia/Kolkata';
    try {
      detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    } catch (e) {}

    var userTz = detectedTz;

    // Populate timezone selector with auto-detected + global engineering timezones
    if (tzSelect) {
      tzSelect.innerHTML = '';
      var hasDetected = COMMON_TIMEZONES.some(function (z) { return z.value === detectedTz; });
      if (!hasDetected) {
        var autoOpt = document.createElement('option');
        autoOpt.value = detectedTz;
        autoOpt.textContent = detectedTz + ' (Auto-detected)';
        tzSelect.appendChild(autoOpt);
      }
      COMMON_TIMEZONES.forEach(function (z) {
        var opt = document.createElement('option');
        opt.value = z.value;
        opt.textContent = z.value === detectedTz ? z.label + ' — Detected' : z.label;
        tzSelect.appendChild(opt);
      });
      tzSelect.value = userTz;
    }

    function updateTzLabels() {
      var shortTz = getTzShortName(new Date(), userTz);
      if (tzBadge) {
        tzBadge.textContent = userTz + ' (' + shortTz + ')';
      }
    }
    updateTzLabels();

    var slotsContainer =
      document.getElementById('time-slots') ||
      document.querySelector('[aria-live="polite"]');
    var selectedLabel = null;
    document.querySelectorAll('span').forEach(function (s) {
      if (s.textContent.trim().toUpperCase() === 'SELECTED SLOT') {
        selectedLabel = s.parentElement ? s.parentElement.querySelector('strong') : null;
      }
    });

    var msgBox = document.createElement('div');
    msgBox.id = 'gp-booking-status';
    msgBox.style.cssText = 'display:none;margin-top:12px;padding:12px 14px;border-radius:12px;font-size:13px;line-height:1.5;';
    form.appendChild(msgBox);

    function showStatus(text, isError) {
      msgBox.style.display = 'block';
      msgBox.textContent = text;
      msgBox.style.background = isError
        ? 'rgba(235,87,87,0.16)'
        : 'rgba(25,183,122,0.16)';
      msgBox.style.border = isError
        ? '1px solid rgba(255,123,123,0.45)'
        : '1px solid rgba(67,228,154,0.45)';
      msgBox.style.color = isError ? '#ffd2d2' : '#d6fff0';
    }

    var selectedSlot = null;
    var reqSeq = 0;

    function updateSelectedDisplay() {
      if (!selectedLabel) return;
      if (!selectedSlot) {
        selectedLabel.textContent = 'No time selected';
        selectedLabel.style.color = 'rgba(236,248,244,0.65)';
      } else {
        var istNote = (selectedSlot.date !== selectedSlot.localDate ? selectedSlot.date + ' · ' : '') + selectedSlot.istLabel + ' IST';
        selectedLabel.textContent =
          selectedSlot.localDate + ' · ' + selectedSlot.localLabel + ' ' + selectedSlot.tzShort + ' (' + istNote + ')';
        selectedLabel.style.color = '#43e49a';
      }
    }

    function renderSlots(slotList, sourceNote) {
      if (!slotsContainer) return;
      slotsContainer.innerHTML = '';

      if (!slotList || !slotList.length) {
        var empty = document.createElement('p');
        empty.style.cssText = 'font-size:14px;color:rgba(236,248,244,0.72);margin:8px 0;';
        empty.textContent = 'No open times found for this date in ' + userTz + '. Please pick another day.';
        slotsContainer.appendChild(empty);
        return;
      }

      var grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;';

      slotList.forEach(function (slot) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML =
          '<div style="font-size:13px;font-weight:700;color:#ecf8f4;">' +
          slot.localLabel +
          '</div>' +
          '<div style="font-size:11px;font-family:monospace;color:#55d5ff;margin-top:3px;">' +
          slot.istLabel +
          ' IST</div>';

        btn.addEventListener('click', function () {
          selectedSlot = slot;
          grid.querySelectorAll('button').forEach(function (b) {
            b.style.borderColor = 'rgba(129,210,190,0.22)';
            b.style.background = 'rgba(10,29,38,0.72)';
            b.style.boxShadow = 'none';
          });
          btn.style.borderColor = '#43e49a';
          btn.style.background = 'rgba(25,183,122,0.24)';
          btn.style.boxShadow = '0 0 20px rgba(25,183,122,0.24)';
          updateSelectedDisplay();
        });

        grid.appendChild(btn);
      });

      slotsContainer.appendChild(grid);

      if (sourceNote) {
        var note = document.createElement('p');
        note.style.cssText = 'font-size:11px;color:rgba(155,180,180,0.82);margin:12px 0 0;';
        note.textContent = sourceNote;
        slotsContainer.appendChild(note);
      }
    }

    function getLocalDateKey(dt, tz) {
      try {
        var parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: tz,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).formatToParts(dt);
        var v = {};
        parts.forEach(function (p) { if (p.type !== 'literal') v[p.type] = p.value; });
        return v.year + '-' + v.month + '-' + v.day;
      } catch (e) {
        return getTodayDateKey(tz);
      }
    }

    function isSundayDateKey(dateKey) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
      if (!m) return false;
      return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay() === 0;
    }

    function normalizeHm(tStr) {
      var m = /^(\d{1,2}):(\d{2})/.exec(String(tStr || '').trim());
      if (!m) return '';
      var h = parseInt(m[1], 10);
      var min = parseInt(m[2], 10);
      if (/pm/i.test(tStr) && h < 12) h += 12;
      if (/am/i.test(tStr) && h === 12) h = 0;
      return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
    }

    function getAll24HourPairs() {
      var pairs = [];
      for (var h = 0; h < 24; h++) {
        var hStr = String(h).padStart(2, '0');
        var nextH = String((h + 1) % 24).padStart(2, '0');
        pairs.push([hStr + ':00', hStr + ':30']);
        pairs.push([hStr + ':30', nextH + ':00']);
      }
      return pairs;
    }

    function build24HourSlotsForDate(selectedDate, bookedByKey) {
      var keys = [addDays(selectedDate, -1), selectedDate, addDays(selectedDate, 1)];
      var allPairs = getAll24HourPairs();
      var list = [];
      keys.forEach(function (key) {
        // Sunday (IST) is a weekly holiday
        if (isSundayDateKey(key)) return;
        var bookedSet = (bookedByKey && bookedByKey[key]) || {};
        allPairs.forEach(function (pair) {
          if (bookedSet[pair[0]]) return;
          var dt = parseIstSlotToDate(key, pair[0]);
          var endDt = pair[1] === '00:00'
            ? parseIstSlotToDate(addDays(key, 1), '00:00')
            : parseIstSlotToDate(key, pair[1]);
          if (!dt || !endDt) return;
          if (getLocalDateKey(dt, userTz) !== selectedDate) return;
          if (dt.getTime() < Date.now() + 10 * 60000) return;
          list.push({
            date: key,
            localDate: selectedDate,
            time: pair[0],
            ts: dt.getTime(),
            tzShort: getTzShortName(dt, userTz),
            localLabel: formatTimeForTz(dt, userTz) + ' – ' + formatTimeForTz(endDt, userTz),
            istLabel: formatTimeForTz(dt, BUSINESS_TZ) + ' – ' + formatTimeForTz(endDt, BUSINESS_TZ),
          });
        });
      });
      list.sort(function (a, b) { return a.ts - b.ts; });
      return list;
    }

    function loadSlots(selectedDate) {
      if (!selectedDate || !slotsContainer) return;
      var mySeq = ++reqSeq;
      selectedSlot = null;
      updateSelectedDisplay();
      var shortTz = getTzShortName(new Date(), userTz);

      // Show immediate clear message if the visitor picks Sunday
      if (isSundayDateKey(selectedDate)) {
        slotsContainer.innerHTML =
          '<p style="font-size:14px;color:#ffd27d;margin:8px 0;">Sundays are our weekly holiday. Please select any day Monday through Saturday for 24-hour international booking.</p>';
        return;
      }

      slotsContainer.innerHTML =
        '<p style="font-size:14px;color:#43e49a;margin:8px 0;">Loading 24-hour international slots for ' +
        selectedDate +
        ' (' + userTz + ' · ' + shortTz + ')...</p>';

      var prevKey = addDays(selectedDate, -1);
      var nextKey = addDays(selectedDate, 1);

      Promise.allSettled([
        fetchAvailabilityJsonp(prevKey),
        fetchAvailabilityJsonp(selectedDate),
        fetchAvailabilityJsonp(nextKey),
      ]).then(function (results) {
        if (mySeq !== reqSeq) return;
        var bookedByKey = {};
        var anyLive = false;

        results.forEach(function (res, idx) {
          if (res.status !== 'fulfilled' || !res.value) return;
          var key = idx === 0 ? prevKey : idx === 1 ? selectedDate : nextKey;
          var data = res.value;
          var times =
            data.availableSlots || data.slots || data.times || (Array.isArray(data) ? data : []);
          if (data.success === false || !Array.isArray(times)) return;
          anyLive = true;

          if (!bookedByKey[key]) bookedByKey[key] = {};
          times.forEach(function (item) {
            if (item && typeof item === 'object' && item.available === false) {
              var hm = normalizeHm(item.start || item.time || item.slot);
              if (hm) bookedByKey[key][hm] = true;
            }
          });
          if (Array.isArray(data.bookedSlots)) {
            data.bookedSlots.forEach(function (b) {
              var hm = normalizeHm(typeof b === 'string' ? b : (b && (b.start || b.time)));
              if (hm) bookedByKey[key][hm] = true;
            });
          }
        });

        var combined = build24HourSlotsForDate(selectedDate, bookedByKey);
        var note = anyLive
          ? '24-hour international availability (Mon–Sat, Sunday holiday) · Synced with Google Calendar in ' + userTz + ' (' + shortTz + ').'
          : '24-hour international availability (Mon–Sat, Sunday holiday) · Displayed in ' + userTz + ' (' + shortTz + ').';
        renderSlots(combined, note);
      });
    }

    var todayKey = getTodayDateKey(userTz);
    dateInput.min = todayKey;
    if (!dateInput.value) {
      dateInput.value = isSundayDateKey(todayKey) ? addDays(todayKey, 1) : todayKey;
    }

    dateInput.addEventListener('change', function () {
      loadSlots(dateInput.value);
    });

    if (tzSelect) {
      tzSelect.addEventListener('change', function () {
        userTz = tzSelect.value || detectedTz;
        updateTzLabels();
        var newMin = getTodayDateKey(userTz);
        dateInput.min = newMin;
        if (!dateInput.value || dateInput.value < newMin) {
          dateInput.value = isSundayDateKey(newMin) ? addDays(newMin, 1) : newMin;
        }
        loadSlots(dateInput.value);
      });
    }

    loadSlots(dateInput.value);

    var isSubmitting = false;

    function dispatchBookingEmailFallback(payload, slotSnapshot, reasonNote) {
      var params = new URLSearchParams();
      params.append('action', 'contact');
      params.append('from_name', 'GeoProcess Consulting Website');
      params.append(
        'subject',
        'Consultation Booking Request — ' +
          slotSnapshot.date + ' ' + slotSnapshot.time + ' IST (' + payload.client_timezone + ')'
      );
      params.append('request_id', 'bk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
      params.append('name', payload.name);
      params.append('email', payload.email);
      params.append('phone', payload.phone || 'Not provided');
      params.append('company', payload.company || 'Not provided');
      params.append('service', payload.service || 'Consultation');
      params.append(
        'message',
        'Consultation Booking Request\n' +
          'Client Local Time: ' + slotSnapshot.localDate + ' · ' + slotSnapshot.localLabel + ' ' + slotSnapshot.tzShort + ' (' + payload.client_timezone + ')\n' +
          'IST Equivalent: ' + slotSnapshot.date + ' · ' + slotSnapshot.istLabel + ' IST\n' +
          'Notes: ' + (payload.rawDetails || 'None') + '\n' +
          (reasonNote ? 'Calendar API Note: ' + reasonNote : '')
      );
      var url = CONTACT_API_URL + '?t=' + Date.now();
      return fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        body: params,
      });
    }

    form.addEventListener(
      'submit',
      function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (isSubmitting) return;

        if (!selectedSlot) {
          showStatus('Please choose a consultation time slot first.', true);
          return;
        }

        var name = (document.getElementById('customer-name')?.value || '').trim();
        var email = (document.getElementById('customer-email')?.value || '').trim();
        var phone = (document.getElementById('customer-phone')?.value || '').trim();
        var company = (document.getElementById('customer-company')?.value || '').trim();
        var service = (document.getElementById('customer-service')?.value || '').trim();
        var details = (document.getElementById('customer-details')?.value || '').trim();

        var slotSnapshot = {
          date: selectedSlot.date,
          localDate: selectedSlot.localDate,
          time: selectedSlot.time,
          tzShort: selectedSlot.tzShort,
          localLabel: selectedSlot.localLabel,
          istLabel: selectedSlot.istLabel,
        };

        isSubmitting = true;
        var submitBtn = form.querySelector('button[type="submit"]');
        var origText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Booking...';
        }

        var tzSummary =
          '[Client TZ: ' + userTz + ' (' + slotSnapshot.tzShort + ') · ' +
          slotSnapshot.localDate + ' ' + slotSnapshot.localLabel +
          ' | IST: ' + slotSnapshot.date + ' ' + slotSnapshot.istLabel + ' IST]';

        var payload = {
          name: name,
          email: email,
          phone: phone,
          company: company,
          service: service,
          date: slotSnapshot.date,
          time: slotSnapshot.time,
          timezone: BUSINESS_TZ,
          client_timezone: userTz,
          rawDetails: details,
          details: details ? details + ' ' + tzSummary : tzSummary,
        };

        fetch(BOOKING_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.success) {
              showStatus(
                'Consultation confirmed for ' +
                  slotSnapshot.localDate + ' · ' + slotSnapshot.localLabel + ' ' + slotSnapshot.tzShort +
                  ' (' + slotSnapshot.istLabel + ' IST). Check your email for calendar details.',
                false
              );
              form.reset();
              loadSlots(dateInput.value);
              return null;
            }
            // If Apps Script rejects off-hours/24h slot, route once via verified email desk so zero bookings fail
            return dispatchBookingEmailFallback(payload, slotSnapshot, res && res.message).then(function () {
              showStatus(
                'Consultation request received for ' +
                  slotSnapshot.localDate + ' · ' + slotSnapshot.localLabel + ' ' + slotSnapshot.tzShort +
                  ' (' + slotSnapshot.istLabel + ' IST). Our engineering desk will email your calendar invite shortly.',
                false
              );
              form.reset();
              loadSlots(dateInput.value);
            });
          })
          .catch(function (err) {
            return dispatchBookingEmailFallback(payload, slotSnapshot, err && err.message).then(
              function () {
                showStatus(
                  'Consultation request received for ' +
                    slotSnapshot.localDate + ' · ' + slotSnapshot.localLabel + ' ' + slotSnapshot.tzShort +
                    ' (' + slotSnapshot.istLabel + ' IST). Our engineering desk will email your calendar invite shortly.',
                  false
                );
                form.reset();
              },
              function () {
                showStatus(
                  'Could not reach the booking server. You can email contact@geoprocessconsulting.in or message us on WhatsApp.',
                  true
                );
              }
            );
          })
          .finally(function () {
            isSubmitting = false;
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = origText;
            }
          });
      },
      true
    );
  });
})();
