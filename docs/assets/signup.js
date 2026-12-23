// The email signup, shared by the home and download pages.
// Sends the address to Kit and answers on the page. Kit's own script is left out on purpose:
// it adds popups for other newsletters. Without JavaScript the form still posts to Kit directly.
(function () {
  'use strict';
  var FAILED = 'That did not go through. Please try again in a moment.';
  Array.prototype.forEach.call(document.querySelectorAll('form[data-signup]'), function (form) {
    var button = form.querySelector('button'), label = button.textContent;
    var note = document.createElement('p');
    note.className = 'signup-note';
    note.setAttribute('role', 'status');
    form.after(note);
    function say(text) { note.textContent = text; button.disabled = false; button.textContent = label; }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true; button.textContent = 'Sending'; note.textContent = '';
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(form)) })
        .then(function (response) { return response.json(); })
        .then(function (result) {
          if (result.status === 'success') {
            form.hidden = true;
            say('You are on the list. Thank you.');
          } else if (result.status === 'quarantined' && /^https:\/\/[a-z.]*\.?(kit|convertkit)\.com\//.test(result.url)) {
            // Kit wants a person to confirm first, which only its own page can do.
            say('One more step: ');
            var link = document.createElement('a');
            link.href = result.url; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'show that you are a person';
            note.appendChild(link);
          } else {
            var fields = (result.errors && result.errors.fields) || [];
            say(fields.indexOf('email_address') >= 0 ? 'That email address does not look right.' : FAILED);
          }
        })
        .catch(function () { say(FAILED); });
    });
  });
})();
