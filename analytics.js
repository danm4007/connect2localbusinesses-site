/* Our HOA Office: Google Analytics 4.
   To turn it on, paste the site's measurement ID (it starts with G-) between the quotes below.
   While it is empty, nothing loads and nothing is tracked.
   lead.js already reports each contact-form request as a "generate_lead" event. */
(function () {
  var GA_ID = 'G-QS5WRH0QT9';

  if (!/^G-[A-Z0-9]+$/.test(GA_ID)) return;
  // Only count visits on the live site, not on previews or local copies.
  if (location.hostname !== 'ourhoaoffice.com') return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
})();
