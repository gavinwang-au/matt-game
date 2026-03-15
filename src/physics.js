// Returns true if two AABBs overlap
export function aabbOverlap(a, b) {
  return (
    Math.abs(a.x - b.x) < a.w + b.w &&
    Math.abs(a.y - b.y) < a.h + b.h &&
    Math.abs(a.z - b.z) < a.d + b.d
  );
}

// Returns MTV (minimum translation vector) or null if no overlap
// MTV: { axis: 'x'|'y'|'z', depth: Number }
// depth is signed — positive means a is to the positive side of b
export function aabbMTV(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  const ox = a.w + b.w - Math.abs(dx);
  const oy = a.h + b.h - Math.abs(dy);
  const oz = a.d + b.d - Math.abs(dz);
  if (ox <= 0 || oy <= 0 || oz <= 0) return null;
  if (ox <= oy && ox <= oz) return { axis: 'x', depth: ox * Math.sign(dx) };
  if (oy <= ox && oy <= oz) return { axis: 'y', depth: oy * Math.sign(dy) };
  return { axis: 'z', depth: oz * Math.sign(dz) };
}
