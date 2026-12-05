const partyInputEl = document.getElementById('partyInput');
const suggestionListEl = document.getElementById('suggestionList');
const dateInputEl = document.getElementById('dateInput');
const scooterInputEl = document.getElementById('scooterInput');
const partyDetailsEl = document.getElementById('partyDetails');
const generateBtnEl = document.getElementById('generateBtn');
const printLetterBtnEl = document.getElementById('printLetterBtn');
const statusMsgEl = document.getElementById('statusMsg');
const letterWrapEl = document.getElementById('letterWrap');

let selectedParty = null;
let activeIndex = -1;

dateInputEl.valueAsDate = new Date();

function fmtDateDMY(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function showStatus(msg, type) {
  statusMsgEl.textContent = msg;
  statusMsgEl.className = `status-msg show ${type}`;
}

function clearStatus() {
  statusMsgEl.className = 'status-msg';
}

function renderSuggestions(query) {
  const q = query.trim().toLowerCase();
  if (!q) {
    suggestionListEl.classList.remove('open');
    suggestionListEl.innerHTML = '';
    return;
  }
  const matches = window.DEALERS.filter(d =>
    d.firmName.toLowerCase().includes(q) ||
    (d.printName && d.printName.toLowerCase().includes(q))
  ).slice(0, 30);
  if (matches.length === 0) {
    suggestionListEl.innerHTML = '<div class="suggestion-item">Koi match nahi mila</div>';
    suggestionListEl.classList.add('open');
    return;
  }
  suggestionListEl.innerHTML = matches.map((d, i) => `
    <div class="suggestion-item" data-index="${i}">
      <div class="s-name">${escapeHtml(d.printName || d.firmName)}</div>
      <div class="s-meta">${d.printName && d.printName !== d.firmName ? escapeHtml(d.firmName) + ' • ' : ''}${escapeHtml(d.station || '')}${d.station && d.state ? ', ' : ''}${escapeHtml(d.state || '')}${d.status ? ' — ' + escapeHtml(d.status) : ''}</div>
    </div>
  `).join('');
  suggestionListEl._matches = matches;
  suggestionListEl.classList.add('open');
  activeIndex = -1;
}

function selectParty(d) {
  selectedParty = d;
  partyInputEl.value = d.printName || d.firmName;
  suggestionListEl.classList.remove('open');
  renderPartyDetails(d);
  clearStatus();
}

function renderPartyDetails(d) {
  partyDetailsEl.style.display = 'grid';
  partyDetailsEl.innerHTML = `
    <div><div class="d-label">Address</div><div class="d-value">${escapeHtml(d.address || '—')}</div></div>
    <div><div class="d-label">Contact No.</div><div class="d-value">${escapeHtml(d.contact || '—')}</div></div>
    <div><div class="d-label">Station / State</div><div class="d-value">${escapeHtml(d.station || '—')}${d.state ? ', ' + escapeHtml(d.state) : ''}</div></div>
    <div><div class="d-label">Pin Code</div><div class="d-value">${escapeHtml(d.pin || '—')}</div></div>
    <div><div class="d-label">GST No.</div><div class="d-value">${escapeHtml(d.gst || '—')}</div></div>
    <div><div class="d-label">Status</div><div class="d-value">${escapeHtml(d.status || '—')}</div></div>
  `;
}

partyInputEl.addEventListener('input', () => {
  selectedParty = null;
  partyDetailsEl.style.display = 'none';
  renderSuggestions(partyInputEl.value);
});

partyInputEl.addEventListener('keydown', (e) => {
  const items = suggestionListEl.querySelectorAll('.suggestion-item');
  if (!suggestionListEl.classList.contains('open') || items.length === 0) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeIndex = Math.min(activeIndex + 1, items.length - 1);
    updateActive(items);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeIndex = Math.max(activeIndex - 1, 0);
    updateActive(items);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (activeIndex >= 0 && suggestionListEl._matches && suggestionListEl._matches[activeIndex]) {
      selectParty(suggestionListEl._matches[activeIndex]);
    } else if (suggestionListEl._matches && suggestionListEl._matches.length === 1) {
      selectParty(suggestionListEl._matches[0]);
    }
  } else if (e.key === 'Escape') {
    suggestionListEl.classList.remove('open');
  }
});

function updateActive(items) {
  items.forEach((it, i) => it.classList.toggle('active', i === activeIndex));
  if (items[activeIndex]) items[activeIndex].scrollIntoView({ block: 'nearest' });
}

suggestionListEl.addEventListener('click', (e) => {
  const item = e.target.closest('.suggestion-item');
  if (!item) return;
  const idx = parseInt(item.dataset.index, 10);
  if (suggestionListEl._matches && suggestionListEl._matches[idx]) {
    selectParty(suggestionListEl._matches[idx]);
  }
});

document.addEventListener('click', (e) => {
  if (!document.getElementById('partySuggestions').contains(e.target)) {
    suggestionListEl.classList.remove('open');
  }
});

generateBtnEl.addEventListener('click', () => {
  if (!selectedParty) {
    const q = partyInputEl.value.trim().toLowerCase();
    const exact = window.DEALERS.find(d =>
      d.firmName.toLowerCase() === q || (d.printName && d.printName.toLowerCase() === q)
    );
    const contains = !exact ? window.DEALERS.filter(d =>
      d.firmName.toLowerCase().includes(q) || (d.printName && d.printName.toLowerCase().includes(q))
    ) : [];
    if (exact) {
      selectedParty = exact;
    } else if (contains.length === 1) {
      selectedParty = contains[0];
    } else {
      showStatus(contains.length > 1
        ? 'Multiple parties match — list se ek party select karein.'
        : 'Party nahi mili. Sahi naam type karein ya list se select karein.', 'err');
      return;
    }
  }
  clearStatus();
  renderLetter(selectedParty);
  printLetterBtnEl.style.display = 'inline-block';
});

function renderLetter(d) {
  const dateStr = fmtDateDMY(dateInputEl.value);
  const scooter = scooterInputEl.value.trim();
  const scooterHtml = scooter ? escapeHtml(scooter) : '____________________________________';
  const assets = window.LETTERHEAD_ASSETS || { header: '', footer: '' };

  letterWrapEl.innerHTML = `
    <div class="letter-sheet">
      <div class="letter-header"><img src="${assets.header}" alt="Zelio Letterhead Header"></div>
      <div class="letter-body">
        <div class="letter-date">Date: ${escapeHtml(dateStr)}</div>
        <div class="to-block">
          <p>To,</p>
          <p class="party-name">${escapeHtml(d.printName || d.name)}</p>
          ${d.address ? `<p>${escapeHtml(d.address)}</p>` : ''}
          ${(d.station || d.state || d.pin) ? `<p>${escapeHtml([d.station, d.state, d.pin].filter(Boolean).join(', '))}</p>` : ''}
          ${d.contact ? `<p>Contact: ${escapeHtml(d.contact)}</p>` : ''}
        </div>
        <div class="subject-line">Subject: Regarding Replacement of Damaged / Defective Parts</div>
        <p>Dear Sir / Madam,</p>
        <p>This is to inform you that we are sending the replacement parts against the complaint/warranty claim received from your end. Kindly receive the same and acknowledge.</p>
        <div class="scooter-detail">Scooter Model / Reg. No.: <span class="fill">${scooterHtml}</span></div>
        <p>Please feel free to contact us for any further assistance.</p>
        <div class="sign-block">
          <p>Thanking you,</p>
          <p><strong>For Zelio E-Mobility Limited</strong></p>
          <div class="sign-space"></div>
          <p>Authorized Signatory</p>
        </div>
      </div>
      <div class="letter-footer"><img src="${assets.footer}" alt="Zelio Letterhead Footer"></div>
    </div>
  `;
}
