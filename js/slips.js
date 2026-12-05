let currentSlipCount = 6;
let pageCount = 1;

function wrapAddress(fullAddr, station, state) {
  const addr = fullAddr || '';
  const extras = [];
  if (station && addr.toLowerCase().indexOf(station.toLowerCase()) === -1) extras.push(station);
  if (state && addr.toLowerCase().indexOf(state.toLowerCase()) === -1) extras.push(state);
  let combined = addr;
  if (extras.length) {
    combined = combined.replace(/[,\s]+$/, '') + (combined ? ', ' : '') + extras.join(', ');
  }
  const parts = combined.split(',').map(p => p.trim()).filter(Boolean);
  const lines = [];
  let current = '';
  parts.forEach(p => {
    const candidate = current ? current + ', ' + p : p;
    if (candidate.length > 48 && current) {
      lines.push(current);
      current = p;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  while (lines.length > 4) {
    const last = lines.pop();
    lines[lines.length - 1] += ', ' + last;
  }
  while (lines.length < 4) lines.push('');
  return lines;
}

function buildSlip(pageIdx, slotIdx) {
  const key = `p${pageIdx}_s${slotIdx}`;
  const div = document.createElement('div');
  div.className = 'slip';
  div.innerHTML =
    '<div class="name-picker">' +
      `<input type="text" id="nameInput_${key}" placeholder="Page ${pageIdx} • Slot ${slotIdx}: type party name..." autocomplete="off" oninput="onSlipInput('${key}')" onkeydown="onSlipKeydown(event, '${key}')">` +
      `<div class="suggestion-list" id="suggest_${key}"></div>` +
      `<div class="status" id="status_${key}"></div>` +
    '</div>' +
    '<div class="to">TO,</div>' +
    `<div class="editable partyname" id="party_${key}" contenteditable="true">&nbsp;</div>` +
    `<div class="editable" id="line_${key}_0" contenteditable="true">&nbsp;</div>` +
    `<div class="editable" id="line_${key}_1" contenteditable="true">&nbsp;</div>` +
    `<div class="editable" id="line_${key}_2" contenteditable="true">&nbsp;</div>` +
    `<div class="editable" id="line_${key}_3" contenteditable="true">&nbsp;</div>` +
    `<div class="pin-row"><span class="lbl">PIN CODE</span><span class="val" id="pin_${key}" contenteditable="true">&nbsp;</span></div>` +
    `<div class="contact-row"><span class="lbl">CONTACT NO;-</span><span class="val" id="contact_${key}" contenteditable="true">&nbsp;</span></div>` +
    '<div class="from-block">FROM:- ZELIO E MOBILITY LTD HISAR HARYANA' +
      '<div class="line2">DAKASH BATTERY REPLACEMENT. &nbsp;9254071380</div>' +
      '<div class="line2">PARMOD OTH. REPLACEMENT. &nbsp;&nbsp;&nbsp;&nbsp;9254993053</div>' +
    '</div>';
  return div;
}

function buildPageElement(pageIdx, count) {
  const pageDiv = document.createElement('div');
  pageDiv.className = 'slip-page';
  pageDiv.id = `slipPage_${pageIdx}`;

  const headerBar = document.createElement('div');
  headerBar.className = 'page-header-bar';
  headerBar.innerHTML = `<span>Page ${pageIdx} (${count} slips)</span>`;
  if (pageIdx > 1) {
    const rmBtn = document.createElement('button');
    rmBtn.type = 'button';
    rmBtn.className = 'remove-page-btn';
    rmBtn.textContent = 'Remove Page';
    rmBtn.onclick = () => removePage(pageIdx);
    headerBar.appendChild(rmBtn);
  }
  pageDiv.appendChild(headerBar);

  const grid = document.createElement('div');
  grid.className = 'slip-grid';
  for (let s = 1; s <= count; s++) {
    grid.appendChild(buildSlip(pageIdx, s));
  }
  pageDiv.appendChild(grid);
  return pageDiv;
}

function updatePrintBtnLabel() {
  const label = pageCount === 1
    ? `Print (1 Page • ${currentSlipCount}/page)`
    : `Print (${pageCount} Pages • ${currentSlipCount}/page)`;
  document.getElementById('printSlipsBtn').textContent = label;
}

function initGrid(count) {
  currentSlipCount = count;
  const container = document.getElementById('pagesContainer');
  container.innerHTML = '';
  for (let p = 1; p <= pageCount; p++) {
    container.appendChild(buildPageElement(p, count));
  }
  updatePrintBtnLabel();
}

function saveAllSlotValues() {
  const saved = [];
  for (let p = 1; p <= pageCount; p++) {
    const pageVals = [];
    for (let s = 1; s <= currentSlipCount; s++) {
      const inp = document.getElementById(`nameInput_p${p}_s${s}`);
      pageVals.push(inp ? inp.value : '');
    }
    saved.push(pageVals);
  }
  return saved;
}

function restoreSlotValues(saved) {
  for (let p = 1; p <= Math.min(pageCount, saved.length); p++) {
    const pageVals = saved[p - 1];
    for (let s = 1; s <= Math.min(currentSlipCount, pageVals.length); s++) {
      if (pageVals[s - 1]) {
        const key = `p${p}_s${s}`;
        document.getElementById(`nameInput_${key}`).value = pageVals[s - 1];
        tryFill(key);
      }
    }
  }
}

function addNewPage() {
  pageCount += 1;
  const container = document.getElementById('pagesContainer');
  const newPage = buildPageElement(pageCount, currentSlipCount);
  container.appendChild(newPage);
  updatePrintBtnLabel();
  newPage.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function removePage(targetPageIdx) {
  if (pageCount <= 1) return;
  const saved = saveAllSlotValues();
  saved.splice(targetPageIdx - 1, 1);
  pageCount -= 1;
  initGrid(currentSlipCount);
  restoreSlotValues(saved);
}

function updateSlipCount() {
  const newCount = parseInt(document.getElementById('slipCount').value, 10) || 6;
  const saved = saveAllSlotValues();
  initGrid(newCount);
  restoreSlotValues(saved);
}

function setField(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = (text && text.trim()) ? text : '\u00A0';
}

function tryFill(key) {
  const input = document.getElementById(`nameInput_${key}`);
  const status = document.getElementById(`status_${key}`);
  if (!input || !status) return;
  const val = input.value.trim().toLowerCase();
  if (!val) {
    setField(`party_${key}`, '');
    for (let k = 0; k < 4; k++) setField(`line_${key}_${k}`, '');
    setField(`pin_${key}`, '');
    setField(`contact_${key}`, '');
    status.textContent = '';
    status.className = 'status';
    return;
  }
  const match = window.DEALER_LOOKUP[val];
  if (match) {
    const lines = wrapAddress(match.address, match.station, match.state);
    setField(`party_${key}`, match.printName || match.name);
    for (let k = 0; k < 4; k++) setField(`line_${key}_${k}`, lines[k]);
    setField(`pin_${key}`, match.pin);
    setField(`contact_${key}`, match.contact);
    status.textContent = 'Found - details filled in.';
    status.className = 'status ok';
  } else {
    status.textContent = 'No exact match - pick from suggestions.';
    status.className = 'status warn';
  }
}

function onSlipInput(key) {
  tryFill(key);
  const input = document.getElementById(`nameInput_${key}`);
  const listEl = document.getElementById(`suggest_${key}`);
  if (!input || !listEl) return;

  const q = input.value.trim().toLowerCase();
  if (!q) {
    listEl.classList.remove('open');
    listEl.innerHTML = '';
    return;
  }

  const matches = (window.DEALERS || []).filter(d =>
    d.firmName.toLowerCase().includes(q) ||
    (d.printName && d.printName.toLowerCase().includes(q))
  ).slice(0, 30);

  if (matches.length === 0) {
    listEl.innerHTML = '<div class="suggestion-item">Koi match nahi mila</div>';
    listEl._matches = [];
    listEl._activeIdx = -1;
    listEl.classList.add('open');
    return;
  }

  listEl.innerHTML = matches.map((d, i) => `
    <div class="suggestion-item" data-index="${i}" onmousedown="selectSlipDealer('${key}', ${i})">
      <div class="s-name">${escapeHtml(d.printName || d.firmName)}</div>
      <div class="s-meta">${d.printName && d.printName !== d.firmName ? escapeHtml(d.firmName) + ' • ' : ''}${escapeHtml(d.station || '')}${d.state ? ', ' + escapeHtml(d.state) : ''}</div>
    </div>
  `).join('');
  listEl._matches = matches;
  listEl._activeIdx = -1;
  listEl.classList.add('open');
}

function selectSlipDealer(key, idx) {
  const input = document.getElementById(`nameInput_${key}`);
  const listEl = document.getElementById(`suggest_${key}`);
  if (!input || !listEl || !listEl._matches || !listEl._matches[idx]) return;

  const d = listEl._matches[idx];
  input.value = d.printName || d.firmName;
  listEl.classList.remove('open');
  tryFill(key);
}

function onSlipKeydown(e, key) {
  const listEl = document.getElementById(`suggest_${key}`);
  if (!listEl || !listEl.classList.contains('open')) return;
  const items = listEl.querySelectorAll('.suggestion-item');
  if (!items.length || !listEl._matches || !listEl._matches.length) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    listEl._activeIdx = Math.min((listEl._activeIdx ?? -1) + 1, items.length - 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    listEl._activeIdx = Math.max((listEl._activeIdx ?? 0) - 1, 0);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const idx = listEl._activeIdx >= 0 ? listEl._activeIdx : 0;
    selectSlipDealer(key, idx);
    return;
  } else if (e.key === 'Escape') {
    listEl.classList.remove('open');
    return;
  } else {
    return;
  }

  items.forEach((it, i) => it.classList.toggle('active', i === listEl._activeIdx));
  if (items[listEl._activeIdx]) items[listEl._activeIdx].scrollIntoView({ block: 'nearest' });
}

document.addEventListener('click', (e) => {
  document.querySelectorAll('.name-picker').forEach(picker => {
    if (!picker.contains(e.target)) {
      const listEl = picker.querySelector('.suggestion-list');
      if (listEl) listEl.classList.remove('open');
    }
  });
});

function clearAll() {
  for (let p = 1; p <= pageCount; p++) {
    for (let s = 1; s <= currentSlipCount; s++) {
      const key = `p${p}_s${s}`;
      const inp = document.getElementById(`nameInput_${key}`);
      if (inp) {
        inp.value = '';
        tryFill(key);
      }
    }
  }
}
