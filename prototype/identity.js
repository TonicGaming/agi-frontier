// Fixed company marks. Each outline remains distinct when printed in one ink.
const brands=[
 ['#167558','M4 20V4h5v9l6-9h5v16h-5v-9l-6 9z'],
 ['#bc5426','M4 4h16v6h-4V8H8v8h8v-2h4v6H4z'],
 ['#6c439e','M2 14l9-10h8l-6 7h8L9 22l3-8z'],
 ['#006994','M2 12Q12 -3 22 12Q12 27 2 12z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 ['#374aba','M2 8l5-5 5 5-5 12z M12 8l5-5 5 5-5 12z'],
 ['#963661','M2 18L6 5l6 7 6-7 4 13h-5l-1-5-4 5-4-5-1 5z'],
 ['#976800','M2 5h20l-4 4H2z M5 11h13l-4 4H5z M8 17h7l-4 4H8z'],
 ['#26717d','M2 4h9v4H6v4H2z M13 4h9v8h-4V8h-5z M4 15h7v7H7v-3H4z M14 14h7v4h-3v4h-4z'],
 ['#ad426f','M2 3h7v4H6v6l6 4 6-4V7h-3V3h7v13l-10 7L2 16z'],
 ['#977117','M2 12h8V8a5 5 0 0 1 10 0h3l-3 4v2q-1 7-10 7-7 0-8-9z M15 7h2v2h-2z'],
 ['#76598a','M17 2a10 10 0 1 0 5 16A10 10 0 0 1 17 2z M16 9l5-4-1 6z'],
 ['#427635','M2 2h13v4H6v13H2z M8 8h13v13H8z M12 12v5h5v-5z']
];
function logo(f){
  return '<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="color:'+brands[f][0]+'"><path fill="currentColor" fill-rule="evenodd" d="'+brands[f][1]+'"/></svg>';
}
const coin='<span class="coin" role="img" aria-label="资金">₡</span>';
function money(value){return '<span class="money">'+coin+' '+value+'</span>'}
