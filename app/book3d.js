// The pink cardboard puzzle book in CSS 3D. It turns to show the face Anne has to scan next.
export const FACES = {
  1: { id: "voorkant", label: "voorkant", rot: [-12, -24] },
  2: { id: "rug", label: "rug", rot: [-12, 66] },
  3: { id: "achterkant", label: "achterkant", rot: [-12, 156] },
  4: { id: "bovenkant", label: "bovenkant", rot: [-62, -20] },
  5: { id: "onderkant", label: "onderkant", rot: [62, -20] },
  6: { id: "snede", label: "snede", rot: [-12, -114] },
};

export function makeBook() {
  const wrap = document.createElement("div");
  wrap.className = "book3d";
  wrap.innerHTML = `
    <div class="book-spin">
      <div class="bf voorkant"><div class="glitter"></div><div class="title">Anne’s<br>Puzzelboek</div><i class="nfc"></i></div>
      <div class="bf achterkant"><i class="nfc"></i></div>
      <div class="bf rug"><i class="nfc"></i></div>
      <div class="bf snede"><i class="nfc"></i></div>
      <div class="bf bovenkant"><i class="nfc"></i></div>
      <div class="bf onderkant"><i class="nfc"></i></div>
    </div>`;
  const spin = wrap.querySelector(".book-spin");
  return {
    el: wrap,
    show(face) {
      const f = FACES[face];
      wrap.querySelectorAll(".bf").forEach(e => e.classList.toggle("target", e.classList.contains(f.id)));
      spin.style.transform = `rotateX(${f.rot[0]}deg) rotateY(${f.rot[1]}deg)`;
    },
  };
}
