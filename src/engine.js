// Protected inspection schema, change log and x-axis partition. The area kernel follows this prefix.
function exactShape(value, fields) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Object.keys(value).length !== fields.length) return false;
  for (const field of fields) if (!Object.hasOwn(value, field)) return false;
  return true;
}

function checkMarks(rows, width, height) {
  if (!Array.isArray(rows) || rows.length > 80) throw new TypeError('Lista de marcas inválida');
  const ids = new Set();
  for (const mark of rows) {
    if (!exactShape(mark, ['id','x','y','w','h','kind','level','note'])) throw new TypeError('Campos de marca inválidos');
    if (typeof mark.id !== 'string' || mark.id.length < 1 || mark.id.length > 32 ||
        !/^[A-Za-z]/.test(mark.id) || /[^A-Za-z0-9_-]/.test(mark.id) || ids.has(mark.id)) throw new TypeError('Identificador inválido');
    ids.add(mark.id);
    if (!Number.isInteger(mark.x) || !Number.isInteger(mark.y) || !Number.isInteger(mark.w) || !Number.isInteger(mark.h) ||
        mark.x < 0 || mark.y < 0 || mark.w < 1 || mark.h < 1 || mark.x + mark.w > width || mark.y + mark.h > height)
      throw new RangeError('Retângulo fora da fotografia');
    if (!['abrasao','fissura','mancha','perda','outro'].includes(mark.kind) || !Number.isInteger(mark.level) ||
        mark.level < 1 || mark.level > 3 || typeof mark.note !== 'string' || mark.note.length > 400 ||
        /[\u0000-\u0009\u000b-\u001f\u007f]/.test(mark.note)) throw new TypeError('Descrição de dano inválida');
  }
}

function numericOrder(a, b) { return a - b; }
function intervalOrder(a, b) { return a[0] - b[0] || a[1] - b[1]; }
function idOrder(a, b) { return a < b ? -1 : (a > b ? 1 : 0); }

function verticalSlabs(marks) {
  const edges = [];
  for (const mark of marks) {
    edges.push(mark.x);
    edges.push(mark.x + mark.w);
  }
  edges.sort(numericOrder);
  const slabs = [];
  for (let i = 1; i < edges.length; i++) {
    const left = edges[i-1];
    const right = edges[i];
    if (right === left) continue;
    const spans = [];
    for (const mark of marks) {
      if (mark.x <= left && left < mark.x + mark.w) spans.push([mark.y,mark.y + mark.h]);
    }
    if (spans.length > 0) slabs.push({width:right-left, spans:spans.sort(intervalOrder)});
  }
  return slabs;
}

function findMark(rows, id) {
  for (const mark of rows) if (mark.id === id) return mark;
  return null;
}

function sameMark(a, b) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h && a.kind === b.kind && a.level === b.level && a.note === b.note;
}

export function simulate(document) {
  if (!exactShape(document,['schemaVersion','width','height','before','after']) || document.schemaVersion !== 1 ||
      !Number.isInteger(document.width) || !Number.isInteger(document.height) || document.width < 1 || document.width > 20000 ||
      document.height < 1 || document.height > 20000) throw new TypeError('Fotografia ou versão inválida');
  checkMarks(document.before, document.width, document.height);
  checkMarks(document.after, document.width, document.height);
  const added = [], removed = [], updated = [], unchanged = [];
  for (const old of document.before) {
    const current = findMark(document.after, old.id);
    if (current === null) removed.push(old.id);
    else if (sameMark(old,current)) unchanged.push(old.id);
    else updated.push(old.id);
  }
  for (const mark of document.after) if (findMark(document.before, mark.id) === null) added.push(mark.id);
  return {schemaVersion:1, imagePixels:document.width*document.height, beforePixels:unionPixels(verticalSlabs(document.before)),
    afterPixels:unionPixels(verticalSlabs(document.after)), added:added.sort(idOrder), removed:removed.sort(idOrder),
    updated:updated.sort(idOrder), unchanged:unchanged.sort(idOrder)};
}

function unionPixels(slabs) { if (!slabs) return 0; let total = 0; for (let i = 0; i < slabs.length; i++) { const slab = slabs[i]; if (!slab) continue; const width = slab.width; const spans = slab.spans; if (!(width > 0) || !spans || spans.length === 0) continue; let covered = 0; let hasActive = false; let curStart = 0; let curEnd = 0; for (let j = 0; j < spans.length; j++) { const span = spans[j]; if (!span) continue; const start = span[0]; const end = span[1]; if (!(end > start)) continue; if (!hasActive) { curStart = start; curEnd = end; hasActive = true; } else if (start <= curEnd) { if (end > curEnd) { curEnd = end; } } else { covered += curEnd - curStart; curStart = start; curEnd = end; } } if (hasActive) { covered += curEnd - curStart; } total += width * covered; } return total; }