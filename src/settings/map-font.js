// Only map overlays draw UI strings on a canvas. Building and prop textures
// intentionally use their own lettering, independent of this preference.
export function mapFont(fallback='system-ui'){
  const font=document.documentElement.dataset.typeface;
  return font?'JLH-'+font+','+fallback:fallback;
}
