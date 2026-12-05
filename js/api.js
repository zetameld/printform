const CSV_PATH = 'Dealerdata/Parties_Export_2026-12-05_16-36-24.csv';

window.DEALERS = [];
window.DEALER_LOOKUP = {};

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some(cell => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some(cell => cell !== '')) rows.push(row);
  }
  return rows;
}

function extractPin(address) {
  const m = String(address || '').match(/\b(\d{6})\b/);
  return m ? m[1] : '';
}

function populateDealers(list) {
  window.DEALERS = list;
  const dl = document.getElementById('partyList');
  dl.innerHTML = '';
  Object.keys(window.DEALER_LOOKUP).forEach(k => delete window.DEALER_LOOKUP[k]);

  const states = new Set();
  let activeCount = 0;
  const seenOptions = new Set();

  window.DEALERS.forEach(d => {
    const addOption = (val) => {
      if (!val || seenOptions.has(val.toLowerCase())) return;
      seenOptions.add(val.toLowerCase());
      const opt = document.createElement('option');
      opt.value = val;
      dl.appendChild(opt);
    };

    addOption(d.firmName);
    if (d.printName && d.printName.toLowerCase() !== d.firmName.toLowerCase()) {
      addOption(d.printName);
    }

    window.DEALER_LOOKUP[d.firmName.toLowerCase()] = d;
    if (d.printName) {
      const pk = d.printName.toLowerCase();
      if (!window.DEALER_LOOKUP[pk]) window.DEALER_LOOKUP[pk] = d;
    }

    if (d.state) states.add(d.state.toUpperCase());
    if (d.status.toLowerCase() === 'active') activeCount++;
  });

  document.getElementById('statTotal').textContent = window.DEALERS.length;
  document.getElementById('statActive').textContent = activeCount;
  document.getElementById('statStates').textContent = states.size;
}

async function loadDealers() {
  const statusEl = document.getElementById('apiStatus');
  try {
    const res = await fetch(CSV_PATH);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const csvText = await res.text();
    const rows = parseCSV(csvText);
    if (rows.length < 2) throw new Error('CSV is empty');

    const headers = rows[0].map(h => h.toLowerCase());
    const idx = (name) => headers.indexOf(name.toLowerCase());

    const iFirm = idx('Firm Name');
    const iA1 = idx('Address Line 1');
    const iA2 = idx('Address Line 2');
    const iA3 = idx('Address Line 3');
    const iA4 = idx('Address Line 4');
    const iStation = idx('Station');
    const iGst = idx('GST Number');
    const iState = idx('State Name');
    const iPrint = idx('PrintName');
    const iWa = idx('WhatsApp No.');
    const iAlt = idx('Alternate Number');
    const iStatus = idx('Status');

    const list = [];
    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const firmName = (cols[iFirm] || '').trim();
      const printName = (cols[iPrint] || firmName).trim();
      if (!firmName && !printName) continue;

      const addressLines = [
        cols[iA1] || '',
        cols[iA2] || '',
        cols[iA3] || '',
        cols[iA4] || ''
      ].map(s => s.trim()).filter(Boolean);

      const fullAddress = addressLines.join(', ');
      list.push({
        name: firmName || printName,
        firmName: firmName || printName,
        printName: printName || firmName,
        addressLines,
        address: fullAddress,
        contact: ((cols[iWa] || '').trim() || (cols[iAlt] || '').trim()),
        station: (cols[iStation] || '').trim(),
        state: (cols[iState] || '').trim(),
        pin: extractPin(fullAddress),
        gst: (cols[iGst] || '').trim(),
        status: (cols[iStatus] || '').trim()
      });
    }

    populateDealers(list);
    statusEl.textContent = `Zelio E Mobility Ltd, Hisar, Haryana — ${window.DEALERS.length} dealers loaded from CSV`;
  } catch (err) {
    console.error('Failed to load CSV:', err);
    statusEl.innerHTML = `Zelio E Mobility Ltd, Hisar, Haryana — <span style="color:#b3341c;">CSV load failed (${escapeHtml(err.message)})</span>`;
  }
}
