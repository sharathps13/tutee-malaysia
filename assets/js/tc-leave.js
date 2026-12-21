/* "Wait! Are you sure you want to go?"
   Browsers do not let a page restyle or reword their own "Leave site?" dialog, and this page does not ask for it.
   Instead, while the visitor can still be won back, this card appears:
   - on a computer, when the pointer leaves the window through the top edge (towards the tab bar or close button);
   - on a phone, when the visitor switches away and comes back.
   It shows once per visit (sessionStorage), only after a few seconds on the page, and never once the
   Malaysia pass has been sent. "Finish my enquiry" takes the visitor to the form; Esc, ×, a click outside
   or "No thanks, I'll leave" close it. */
(function () {
  var KEY = 'tc-leave-shown', DWELL = 8000, t0 = Date.now(), modal = null, lastFocus = null;
  function seen() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function mark() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
  function sent() { var h = document.querySelector('[data-pb] .pb-done h3'); return !!(h && /sent/i.test(h.textContent)); }
  function ready() { return !modal && !seen() && Date.now() - t0 > DWELL && !sent() && document.getElementById('plan-form'); }

  function lenis(on) { var l = window.TClenis; if (l && l[on ? 'start' : 'stop']) try { l[on ? 'start' : 'stop'](); } catch (e) {} }
  function close() {
    if (!modal) return; var m = modal; modal = null;
    m.classList.remove('on'); document.removeEventListener('keydown', onKey, true); lenis(true);
    setTimeout(function () { m.remove(); }, 260);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function onKey(e) {
    if (!modal) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {   /* keep focus inside the card */
      var f = modal.querySelectorAll('button'), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }
  function finish() {
    lastFocus = null; close();
    /* go through the page's own anchor handling (smooth scroll or curtain, then the offset re-align) */
    var a = document.createElement('a'); a.href = '#plan-form'; a.hidden = true; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () {
      var i = document.querySelector('[data-pb] .ev-in') || document.querySelector('[data-pb] .ev-cc');   /* the current step's field, never the spam trap */
      if (i) try { i.focus({ preventScroll: true }); } catch (e) {}
    }, 1600);
  }
  function show() {
    if (!ready()) return; mark(); lastFocus = document.activeElement;
    modal = document.createElement('div'); modal.className = 'lv-wrap';
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'lv-h'); modal.setAttribute('aria-describedby', 'lv-d');
    modal.innerHTML = '<div class="lv-card"><button class="lv-x" type="button" aria-label="Close">&times;</button>' +
      '<div class="lv-top"><div class="lv-ic" aria-hidden="true">&#9992;&#xFE0F;</div><h2 id="lv-h">Wait! Are you sure you want to go?</h2><p id="lv-d">Your free Malaysia consultation is just a few seconds away.</p></div>' +
      '<div class="lv-body"><ul class="lv-list"><li>A one-to-one call with a Malaysia advisor</li><li>Your shortlist, scholarships and visa steps, planned</li><li>No fees, and no obligation</li></ul>' +
      '<button class="lv-go" type="button">Finish my enquiry</button><button class="lv-no" type="button">No thanks, I\u2019ll leave</button></div></div>';
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    modal.querySelector('.lv-x').addEventListener('click', close);
    modal.querySelector('.lv-no').addEventListener('click', close);
    modal.querySelector('.lv-go').addEventListener('click', finish);
    document.body.appendChild(modal); document.addEventListener('keydown', onKey, true); lenis(false);
    var on = function () { if (modal) modal.classList.add('on'); };
    requestAnimationFrame(function () { requestAnimationFrame(on); }); setTimeout(on, 120);   /* the timer covers tabs where frames are paused */
    modal.querySelector('.lv-go').focus({ preventScroll: true });
  }
  window.TCleave = { show: function () { t0 = 0; try { sessionStorage.removeItem(KEY); } catch (e) {} show(); } };   /* for testing */

  /* exit intent: the pointer leaves the page through the top edge */
  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0) show(); });
  /* phones have no pointer to watch: show it when the visitor switches away and comes back */
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && matchMedia('(pointer: coarse)').matches) show(); });
})();
