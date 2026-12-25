/*
 * Marcus Armed "My Matches": the listing logic shared by the homepage ticker
 * (index.html) and the full list (matches.html). Only the matches Marcus is
 * registered for are shown. They are read from my-matches.json in the same
 * folder (see README.md for how to add one). Dates use the viewer's own time zone.
 */
(function (root) {
  'use strict';

  var DATE_OPTS = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
  var SHORT_OPTS = { month: 'short', day: 'numeric' };

  function fmtDate(d) { return d.toLocaleDateString('en-US', DATE_OPTS); }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // "YYYY-MM-DD" at the start (or, with endOfDay, the end) of that day in the viewer's time zone.
  function parseDay(s, endOfDay) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var y = +m[1], mo = +m[2] - 1, d = +m[3];
    return endOfDay ? new Date(y, mo, d, 23, 59, 59) : new Date(y, mo, d, 0, 0, 0);
  }

  function safeUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null; }

  // "Sat, Jan 10, 2027", or "Jan 10 – Sun, Jan 11, 2027" for a match that runs over more than one day.
  function dateText(it) {
    if (!it.multiDay) return fmtDate(it.start);
    return it.start.toLocaleDateString('en-US', SHORT_OPTS) + ' – ' + fmtDate(it.end);
  }

  // Registered matches that have not finished yet at time `now`, soonest first.
  function registeredItems(data, now) {
    var list = data && Array.isArray(data.matches) ? data.matches : [];
    var out = [];
    list.forEach(function (m) {
      if (!m) return;
      var start = parseDay(m.date, false);
      if (!start) return;
      var end = parseDay(m.endDate, true) || parseDay(m.date, true);
      if (end < start) end = parseDay(m.date, true);
      if (end < now) return;
      var place = [m.city, String(m.state || '').toUpperCase()].filter(Boolean).join(', ');
      out.push({
        name: m.name || 'Untitled match',
        club: m.club || '',
        place: place,
        squad: m.squad || '',
        division: m.division || '',
        link: safeUrl(m.url),
        linkLabel: m.linkLabel || 'Match page',
        pending: m.pending === true,
        start: start,
        end: end,
        multiDay: end.getTime() - start.getTime() > 86400000
      });
    });
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  function fmtDelta(ms) {
    var mins = Math.floor(ms / 60000);
    var d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (d >= 1) return d + 'd ' + h + 'h';
    if (h >= 1) return h + 'h ' + m + 'm';
    return m + 'm';
  }

  function countdownText(it, now) {
    if (now >= it.start) return 'match day';
    return 'match in ' + fmtDelta(it.start - now);
  }

  function itemKey(it) { return [it.name, it.start.getTime()].join('|'); }

  function loadData() {
    return fetch('my-matches.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  // Ticker markup for one pass of the list. The list is written twice so the scroll loops.
  function tickerSegment(items, now, copy) {
    var html = items.map(function (it, i) {
      var where = it.club || it.place;
      return '<span class="match-ticker-item ' + (it.pending ? 'pending' : 'registered') + '">' +
        '<span class="match-ticker-tag">' + (it.pending ? 'Pending' : 'Registered') + '</span>' +
        (where ? '<span class="match-ticker-club">' + esc(where) + '</span>' : '') +
        '<span>' + esc(it.name) + '</span>' +
        '<span class="match-ticker-date">' + esc(dateText(it)) + '</span>' +
        '<span class="match-ticker-cd" data-cd="' + i + '">' + esc(countdownText(it, now)) + '</span>' +
        '</span>';
    }).join('');
    return '<div class="match-ticker-seg"' + (copy ? ' aria-hidden="true"' : '') + '>' + html + '</div>';
  }

  // Homepage ticker: the registered matches scroll across the band. The band hides itself if the list cannot be read.
  function mountTicker(el) {
    var track = el.querySelector('.match-ticker-track');
    var data = null;
    var shown = null;

    function update() {
      var now = new Date();
      var items = registeredItems(data, now);
      var sig = items.map(itemKey).join('\n');
      if (sig !== shown) {
        shown = sig;
        if (items.length) {
          track.innerHTML = tickerSegment(items, now, false) + tickerSegment(items, now, true);
          track.style.setProperty('--dur', Math.max(20, items.length * 7) + 's');
          track.classList.remove('idle');
        } else {
          track.innerHTML = '<span class="match-ticker-empty">No upcoming registered matches right now.</span>';
          track.classList.add('idle');
        }
        return;
      }
      // Same matches as before: only the countdown text changes, so the scroll does not restart.
      track.querySelectorAll('[data-cd]').forEach(function (node) {
        var it = items[Number(node.getAttribute('data-cd'))];
        if (it) node.textContent = countdownText(it, now);
      });
    }

    loadData().then(function (d) {
      data = d;
      update();
      setInterval(update, 30000);
    }).catch(function () {
      el.hidden = true;
    });
  }

  root.MatchTracker = {
    fmtDate: fmtDate,
    dateText: dateText,
    esc: esc,
    parseDay: parseDay,
    registeredItems: registeredItems,
    countdownText: countdownText,
    itemKey: itemKey,
    loadData: loadData,
    mountTicker: mountTicker
  };
})(typeof window !== 'undefined' ? window : globalThis);
