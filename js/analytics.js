/* Google Analytics 4 for digitaloutlookstudio.com. Loaded by every page; change the ID only here. */
(function () {
  var ID = 'G-BZE49F5QS7';
  if (!/^(www\.)?digitaloutlookstudio\.com$/.test(location.hostname)) return; // skip previews and offline copies
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false }); // counting only, no ad profiling
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
