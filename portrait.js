// Each 512px column contains a front-facing model in a plain white shirt.
window.updatePortrait = (() => {
  let image, repeat;
  const photo = new Image();
  const canvas = document.getElementById('portrait');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const note = document.getElementById('photoNote');
  const buttons = [...document.querySelectorAll('#models button')];
  const tile = document.createElement('canvas');
  const brush = tile.getContext('2d', { willReadFrequently: true });
  const buttonCenters = [
    [255, 417, 503, 587, 666, 749],
    [256, 414, 498, 581, 663, 744],
    [267, 419, 503, 585, 665, 745]
  ];
  let model = -1, frame;

  function render() {
    if (model < 0 || !photo.naturalWidth) return;
    ctx.drawImage(photo, -512 * model, 0);
    if (!image) {
      note.textContent = 'AI model · Showing a plain shirt until the fabric is available.';
      return;
    }
    note.textContent = 'AI model · Fit stays the same for all sizes.';
    // Scale the repeat against an approximately 29-inch shirt length.
    tile.width = Math.round(21 * repeat);
    tile.height = Math.max(1, Math.round(tile.width * image.height / image.width));
    brush.drawImage(image, 0, 0, tile.width, tile.height);
    const pixels = brush.getImageData(0, 0, tile.width, tile.height).data;
    const shirt = ctx.getImageData(0, 220, 512, 650);
    const data = shirt.data;
    const [center, ...buttonsY] = buttonCenters[model];

    for (let y = 220; y < 870; y++) {
      const button = buttonsY.find(b => Math.abs(b - y) < 6);
      for (let x = 0; x < 512; x++) {
        const i = ((y - 220) * 512 + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        // Neutral cotton is distinct from the teal background, skin and trousers.
        if (r < 75 || b < r - 15 || g > r + 22) continue;
        const dx = x - center;
        if (button && dx * dx + (button - y) ** 2 < 30) continue;
        const light = (r + g + b) / 690;
        const sleeve = y < 540 && Math.abs(dx) > 140 + Math.max(0, 470 - y) * .28;
        // Curve the print around the torso and angle each sleeve away from it.
        const u = x + dx ** 3 / 150000 + (1 - light) * 14
          + (sleeve ? Math.sign(dx) * (540 - y) * .32 : 0);
        const v = y - dx * dx / 1800 + (sleeve ? Math.abs(dx) * .32 : 0);
        const j = (Math.floor(v) % tile.height * tile.width
          + Math.floor(u + tile.width) % tile.width) * 4;
        for (let c = 0; c < 3; c++) {
          data[i + c] = pixels[j + c] * light ** 2.3 + (light - 1) * 24;
        }
      }
    }
    ctx.putImageData(shirt, 0, 220);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (model >= 0) frame = requestAnimationFrame(render);
  }
  photo.onload = refresh;
  photo.onerror = () => { note.textContent = 'Model photo unavailable. Select 3D shirt to continue.'; };
  buttons.forEach((button, index) => button.onclick = () => {
    model = index - 1;
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    document.querySelector('.stage').classList.toggle('model', model >= 0);
    canvas.hidden = note.hidden = model < 0;
    if (model < 0) return;
    canvas.setAttribute('aria-label', 'Male model, ' + button.textContent + ', wearing the selected print');
    if (!photo.naturalWidth) {
      note.textContent = 'Loading model…';
      photo.src = 'models.webp';
    }
    refresh();
  });
  return (fabric, inches) => {
    image = fabric;
    repeat = inches;
    refresh();
  };
})();
