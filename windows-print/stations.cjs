'use strict';
const STATIONS = ['kitchen', 'bar'];
function validateBatch(input) {
  if (!input || typeof input.batchId !== 'string' || !/^[1-9][0-9]{0,19}-[1-9][0-9]{0,19}$/.test(input.batchId)) {
    throw new Error('არასწორი ბეჭდვის ნომერი.');
  }
  const result = {};
  for (const station of STATIONS) {
    const ticket = input[station];
    if (ticket == null) continue;
    if (typeof ticket.text !== 'string' || !ticket.text.trim() || ticket.text.length > 50000) {
      throw new Error('არასწორი ბილეთი.');
    }
    result[station] = {text: ticket.text, fontSize: Math.max(10, Math.min(18, Number(ticket.font_size) || 13))};
  }
  if (!Object.keys(result).length) throw new Error('ბილეთი ცარიელია.');
  return result;
}
function checkQueues(names, printers) {
  return STATIONS.every((key) => typeof names[key] === 'string' && names[key].trim() &&
    printers.some(p => p.name === names[key])) && names.kitchen !== names.bar;
}
function ticketHtml(text, size) {
  const escaped = text.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  return '<!doctype html><html lang="ka"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{margin:0;color:#000;background:#fff;width:70mm}pre{margin:0;font:' + size + 'px/1.25 Arial,"Sylfaen",sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}</style><pre>' + escaped + '</pre></html>';
}
module.exports = {STATIONS, validateBatch, checkQueues, ticketHtml};
