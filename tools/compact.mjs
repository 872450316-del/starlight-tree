// The 0.11.0 desktop particle-size floor washes out the canopy in short
// landscape webviews. Reduce only the settled tree's grain size there.
// Preserve the full-sized dust in the sky, fly-through and fireworks.
export function forSmallScreens(source) {
  function change(from,to) {
    if (source.split(from).length!==2) throw Error('Verify the original renderer before upgrading');
    source=source.replace(from,to);
  }
  change('s*clamp(uBox.z/535.,.77,1.55)*uPixel',
    's*mix(clamp(uBox.z/535.+.095,.46,.77),clamp(uBox.z/535.,.77,1.55),max(smoothstep(325.,410.,uBox.z),smoothstep(.02,.58,uScatter)))*uPixel');
  change('Night.clamp(tall / 520, 0.8, 1.68);',
    'Night.mix(Night.clamp(tall / 520 + .095, .46, .80), Night.clamp(tall / 520, .80, 1.68), Math.max(Night.smooth(325,410,tall), Night.smooth(.02,.58,state.scatter)));');
  change('Night.clamp(tall / 600, 0.74, 1.52)',
    'Night.mix(Night.clamp(tall / 600 + .08, .47, .74), Night.clamp(tall / 600, .74, 1.52), Night.smooth(325,410,tall))');
  return source;
}
