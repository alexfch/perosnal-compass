/* Shared Drop-In Mascot Slot (4 moods sliced cleanly as transparent PNGs) */
(function () {
  var MOOD_FILES = {
    wave: "assets/mascot-curious.png",
    curious: "assets/mascot-curious.png",
    listen: "assets/mascot-thoughtful.png",
    thoughtful: "assets/mascot-thoughtful.png",
    celebrate: "assets/mascot-inspired.png",
    inspired: "assets/mascot-inspired.png",
    calm: "assets/mascot-calm.png"
  };

  window.hideMascotSlot = function (img) {
    var slot = img.closest ? img.closest(".mascot-slot") : null;
    if (slot) {
      slot.style.display = "none";
    } else {
      img.style.display = "none";
    }
  };

  window.mascotSvg = function (mood, size, cls) {
    var sz = size || 160;
    var src = MOOD_FILES[mood] || "assets/hero-mascot.png";
    return (
      '<img class="mascot-img ' + (cls || "") + '"' +
      ' src="' + src + '"' +
      ' onerror="window.hideMascotSlot(this)"' +
      ' alt="" width="' + sz + '" height="' + sz + '">'
    );
  };
})();
