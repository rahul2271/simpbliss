// How many top-level menu items fit in the space next to the logo.
// The rest go into a "More" dropdown, so the menu can never run into the logo.
export function fitCount(widths, avail, gap = 28, moreWidth = 84) {
  if (!widths.length) return 0;
  const total = widths.reduce((a, w) => a + w, 0) + gap * (widths.length - 1);
  if (total <= avail) return widths.length;          // everything fits: no "More"
  let used = 0;
  let n = 0;
  for (let i = 0; i < widths.length; i++) {
    const next = used + (n ? gap : 0) + widths[i];
    if (next + gap + moreWidth <= avail) { used = next; n++; } else break;
  }
  return Math.max(1, n);
}
