/* Where people from the site's old address arrive, with what they'd saved in the link after the # (js/moved.js). It's put where the
   app looks for it. If the old address didn't send them, anyone could have made the link, so the app is told to ask first.
   When the site moves again, add the address it's leaving to OLD. */
(function () {
  var OLD = ['https://swotbook.github.io'], code = location.hash.slice(1), from = '';
  try { from = new URL(document.referrer).origin; } catch (e) {}
  try { if (/^[zp][\w-]+$/.test(code)) sessionStorage.setItem('swotbook-box', (OLD.indexOf(from) < 0 ? '0' : '1') + code); } catch (e) {}
  location.replace('../');
})();
