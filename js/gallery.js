/* ===== SteelWolves gallery viewer =====
   Click a picture to see it large on the same page.
   Close it with the X button, the Esc key, or by clicking the dark area.
   Use the arrow buttons, the left/right arrow keys, or swipe to move between pictures. */

(function () {
  "use strict";

  var box = document.getElementById("lightbox");
  if (!box || typeof box.showModal !== "function") return;

  var bigImg = document.getElementById("lb-img");
  var bigCaption = document.getElementById("lb-caption");
  var counter = document.getElementById("lb-counter");
  var closeBtn = document.getElementById("lb-close");
  var prevBtn = document.getElementById("lb-prev");
  var nextBtn = document.getElementById("lb-next");
  var thumbs = Array.prototype.slice.call(document.querySelectorAll(".gallery .thumb"));
  var index = 0;
  var opener = null;

  if (thumbs.length < 2) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
  }

  function show(i) {
    index = (i + thumbs.length) % thumbs.length;
    var thumb = thumbs[index];
    var small = thumb.querySelector("img");
    var figure = thumb.closest("figure");
    var caption = figure ? figure.querySelector("figcaption") : null;

    bigImg.src = small.getAttribute("src");
    bigImg.alt = small.getAttribute("alt") || "";
    bigCaption.textContent = caption ? caption.textContent : "";
    counter.textContent = (index + 1) + " / " + thumbs.length;
  }

  function open(i) {
    opener = thumbs[i];
    show(i);
    if (!box.open) box.showModal();
    document.documentElement.classList.add("lb-open");
  }

  box.addEventListener("close", function () {
    document.documentElement.classList.remove("lb-open");
    bigImg.removeAttribute("src");
    if (opener) opener.focus();
  });

  thumbs.forEach(function (thumb, i) {
    thumb.addEventListener("click", function () { open(i); });
  });

  closeBtn.addEventListener("click", function () { box.close(); });
  prevBtn.addEventListener("click", function () { show(index - 1); });
  nextBtn.addEventListener("click", function () { show(index + 1); });

  // clicking the dark area (anything that is not the picture or a button) closes it
  box.addEventListener("click", function (e) {
    if (!e.target.closest("img, button, figcaption, .lb-info")) box.close();
  });

  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
  });

  // swipe on phones
  var startX = null;
  box.addEventListener("touchstart", function (e) {
    startX = e.changedTouches[0].clientX;
  }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) show(dx < 0 ? index + 1 : index - 1);
  }, { passive: true });
})();
