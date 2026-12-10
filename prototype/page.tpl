<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>前沿竞局 · AGI Frontier</title>
<style>/*STYLE*/</style>
<style>/*VSTYLE*/</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-gavel" viewBox="0 0 24 24"><path d="M13 3l7 7M10.5 5.5l7 7M12 4.5L6.5 10l6.5 6.5 5.5-5.5M9.5 13L3 19.5 5.5 22 12 15.5"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M7 4l13 8-13 8z"/></symbol>
  <symbol id="i-ff" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M2 6l9 6-9 6zM12 6l9 6-9 6z"/></symbol>
  <symbol id="i-rocket" viewBox="0 0 24 24"><path d="M12 2c4 3 5.5 8 4 13H8C6.5 10 8 5 12 2zM8 15l-3 4.5h4.5M16 15l3 4.5h-4.5M12 18v4"/><circle cx="12" cy="9.5" r="1.8"/></symbol>
  <symbol id="i-archive" viewBox="0 0 24 24"><path d="M3 4h18v5H3zM5 9v11h14V9M10 13h4"/></symbol>
  <symbol id="i-flag" viewBox="0 0 24 24"><path d="M5 21V3M5 4h13l-3 4.5L18 13H5"/></symbol>
  <symbol id="i-coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15 9a4 4 0 1 0 0 6"/></symbol>
  <symbol id="i-chip" viewBox="0 0 24 24"><path d="M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/></symbol>
  <symbol id="i-db" viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></symbol>
  <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/></symbol>
  <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z"/></symbol>
  <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></symbol>
  <symbol id="i-skull" viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 5 3 6v3.5h10V17c1.5-1 3-3 3-6a8 8 0 0 0-8-8zM10 20.5v-2M14 20.5v-2"/><circle cx="9" cy="11.5" r="1.6"/><circle cx="15" cy="11.5" r="1.6"/></symbol>
  <symbol id="i-sota" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M12 1.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15z M12 4.6l1.5 3.1 3.4.4-2.5 2.3.7 3.4-3.1-1.7-3.1 1.7.7-3.4-2.5-2.3 3.4-.4z M7.6 15.2L5 22.5l3.6-1.4 2.1 2.6 1-6.4a8.7 8.7 0 0 1-4.1-2.1z M16.4 15.2L19 22.5l-3.6-1.4-2.1 2.6-1-6.4a8.7 8.7 0 0 0 4.1-2.1z"/></symbol><symbol id="i-crown" viewBox="0 0 24 24"><path fill="currentColor" d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></symbol>
  <symbol id="i-sign" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 18h4"/></symbol>
  <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
  <symbol id="i-cards" viewBox="0 0 24 24"><path d="M9 3h11v15H9zM5 6.5V21h11"/></symbol>
  <symbol id="i-eng" viewBox="0 0 24 24"><path d="M14.5 5.5a4 4 0 0 0 4.9 4.9L10 20l-3-3 9.4-9.4a4 4 0 0 1-1.9-2.1zM15 4l2 2"/></symbol>
  <symbol id="i-res" viewBox="0 0 24 24"><path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3M7 15h10"/></symbol>
  <symbol id="i-share" viewBox="0 0 24 24"><path d="M11 4a8.5 8.5 0 1 0 9 9h-9zM14 2.5A7.5 7.5 0 0 1 21.5 10H14z"/></symbol>
  <symbol id="i-ops" viewBox="0 0 24 24"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></symbol>
  <symbol id="i-ledger" viewBox="0 0 24 24"><path d="M4 4h16v16H4zM4 9h16M10 9v11"/></symbol>
  <symbol id="i-up" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></symbol>
  <symbol id="i-down" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></symbol>
  <symbol id="i-bot" viewBox="0 0 24 24"><path d="M5 8h14v11H5zM12 4v4M2 13v2M22 13v2"/><circle cx="9" cy="13" r="1.2"/><circle cx="15" cy="13" r="1.2"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-home" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 9.5V21h14V9.5"/></symbol>
  <symbol id="i-dice" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="12" cy="12" r="1.2"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v7M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13M17 11a1.5 1.5 0 0 1 3 0v3c0 4-3 7-7 7-3 0-4.5-1.5-6-4l-2.5-4a1.5 1.5 0 0 1 2.5-1.5L8 13"/></symbol>
  <symbol id="i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/><circle cx="12" cy="12" r="7"/></symbol>
  <symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></symbol>
  <symbol id="i-atom" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.8"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/></symbol>
  <symbol id="i-pie" viewBox="0 0 24 24"><path d="M11 3a9 9 0 1 0 10 10H11z"/><path d="M14 2.5a8 8 0 0 1 7.5 7.5H14z"/></symbol>
  <symbol id="i-trend" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></symbol>
  <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></symbol>
  <symbol id="i-sound" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></symbol>
  <symbol id="i-mute" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/></symbol>
  <symbol id="i-pause" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M6 4h4v16H6zM14 4h4v16h-4z"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M18 5v14L8 12zM5 5h2.5v14H5z"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M6 5v14l10-7zM16.5 5H19v14h-2.5z"/></symbol>
  <symbol id="i-right" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
</svg>
<canvas id="bg" aria-hidden="true"></canvas>
<header id="band"></header>
<main id="stage"></main>
<footer id="dock"></footer>
<div id="ov" hidden role="dialog" aria-modal="true"></div>
<dialog id="dlg"></dialog>
<script>/*I18N*/</script>
<script>/*ENGINE*/</script>
<script>/*SHADER*/</script>
<script>/*VJS*/</script>
<script>/*UI*/</script>
</body>
</html>
