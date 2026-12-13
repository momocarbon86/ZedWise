/* ZedWise installable app helpers: offline support, install prompt, storage protection. */
(function () {
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var ua = navigator.userAgent;
  var isIOS = /iP(hone|od|ad)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null;
  // Installing needs the hosted website: not inside a frame (such as a preview) and with offline support available.
  var framed = true;
  try { framed = window.self !== window.top; } catch (e) {}
  var preview = framed || location.protocol === 'file:' || !('serviceWorker' in navigator);

  // Offline cache
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('ZedWise offline setup failed', e); preview = true; installCard(); });
    });
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) note('ZedWise has been updated. Close and reopen the app to use the new version.');
      hadController = true;
    });
  }

  // Ask the device to keep ZedWise data instead of clearing it when space runs low
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () {});
  }

  function note(t) { var n = document.getElementById('notice'); if (n) n.textContent = t; }

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }

  function installCard() {
    if (standalone) return;
    var box = document.getElementById('installCard');
    if (!box) return;
    if (preview) {
      box.innerHTML = '<h3>This is a preview</h3><p class="muted">Installing works once the ZedWise website is online. You can still try the app here.</p><button id="installOk" class="alt">Continue</button>';
      document.getElementById('installOk').onclick = function () { box.classList.add('hidden'); };
    } else if (deferred) {
      box.innerHTML = '<h3>Install ZedWise</h3><p class="muted">Add ZedWise to this device so it opens like any other app and works without internet.</p><button id="installBtn">⬇️ Install ZedWise</button>';
      document.getElementById('installBtn').onclick = function () {
        deferred.prompt();
        deferred.userChoice.finally(function () { deferred = null; installCard(); });
      };
    } else if (isIOS) {
      box.innerHTML = '<h3>Install ZedWise on iPhone or iPad</h3><ol class="howto-tips"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow pointing up). On iOS 26, tap <b>⋯</b> first, then <b>Share</b>.</li><li>Scroll down and tap <b>Add to Home Screen</b>. Leave <b>Open as Web App</b> switched on, then tap <b>Add</b>.</li><li>Open ZedWise from your Home Screen. It then works without internet.</li></ol>';
    } else {
      box.innerHTML = '<h3>Install ZedWise</h3><p class="muted">Open the menu (⋮ or ⋯ at the top right) and choose <b>Install ZedWise</b> or <b>Add to Home Screen</b>. On a Mac with Safari, choose File, then <b>Add to Dock</b>.</p>';
    }
    box.classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; installCard(); });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    var box = document.getElementById('installCard');
    if (box) box.classList.add('hidden');
    note('ZedWise is installed. Open it from your Home Screen or app list.');
  });

  document.addEventListener('DOMContentLoaded', function () {
    var main = document.querySelector('main');
    if (main && !standalone) {
      main.insertBefore(el('<section id="installCard" class="card hidden" style="border:2px solid #ff8a3d"></section>'), main.firstChild);
      installCard();
    }
    if (isIOS) {
      var backup = document.getElementById('backup');
      if (backup) backup.parentNode.insertBefore(el('<p class="muted"><b>iPhone and iPad:</b> iOS can clear ZedWise data when the device runs low on storage. Save a backup often. In the menu that opens, tap <b>Save to Files</b>.</p>'), backup);
    }
  });
})();
