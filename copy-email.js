/* Warteliste: Adresse kopieren, falls mailto: im In-App-Browser nicht funktioniert. Kein Tracking, keine Netzwerkanfrage. */
(function () {
  var p = document.getElementById("waitlist-copy"), addr = document.getElementById("waitlist-addr");
  if (!p || !addr || !navigator.clipboard) return;
  var b = document.createElement("button");
  b.type = "button"; b.className = "btn ghost"; b.textContent = "Adresse kopieren";
  var s = document.createElement("span"); s.setAttribute("role", "status"); s.setAttribute("aria-live", "polite");
  b.addEventListener("click", function () {
    navigator.clipboard.writeText(addr.textContent).then(function () { s.textContent = " Kopiert."; }, function () { s.textContent = " Kopieren nicht möglich – bitte Adresse markieren."; });
  });
  p.appendChild(document.createTextNode(" ")); p.appendChild(b); p.appendChild(s);
})();
