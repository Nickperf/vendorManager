const API = '/api';

// ── Helpers ─────────────────────────────────────────────────────────────────

function initials(name) {
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function starsHtml(rating, display = true) {
  const filled = Math.round(rating || 0);
  return display
    ? '<span class="stars-display">' + '★'.repeat(filled) + '☆'.repeat(5 - filled) + '</span>'
    : '';
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

async function api(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── State ────────────────────────────────────────────────────────────────────

let vendors = [];
let currentVendorId = null;

// ── DOM refs ─────────────────────────────────────────────────────────────────

const vendorList    = document.getElementById('vendor-list');
const detailPanel   = document.getElementById('detail-panel');
const detailContent = document.getElementById('detail-content');
const search        = document.getElementById('search');
const filterCat     = document.getElementById('filter-category');

// ── Render vendor list ───────────────────────────────────────────────────────

function renderList() {
  const q   = search.value.toLowerCase();
  const cat = filterCat.value;
  const filtered = vendors.filter(v =>
    (!cat || v.category === cat) &&
    (!q || v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q))
  );

  if (!filtered.length) {
    vendorList.innerHTML = '<p class="empty">No vendors found.</p>';
    return;
  }

  vendorList.innerHTML = filtered.map(v => `
    <div class="vendor-card" data-id="${v.id}">
      <div class="avatar">${initials(v.name)}</div>
      <div class="vendor-info">
        <div class="vendor-name">
          ${v.name}
          <span class="badge">${v.category}</span>
        </div>
        <div class="vendor-meta">
          ${v.phone ? `<span>${v.phone}</span>` : ''}
          ${v.email ? `<span>${v.email}</span>` : ''}
        </div>
      </div>
      ${v.avg_rating ? `
        <div class="rating-summary">
          <div class="star">★</div>
          <div class="avg">${v.avg_rating}</div>
        </div>` : ''}
    </div>
  `).join('');

  vendorList.querySelectorAll('.vendor-card').forEach(card => {
    card.addEventListener('click', () => openDetail(+card.dataset.id));
  });
}

// ── Detail view ──────────────────────────────────────────────────────────────

async function openDetail(id) {
  currentVendorId = id;
  const vendor   = vendors.find(v => v.id === id);
  const feedbacks = await api('GET', `/vendors/${id}/feedback`);

  vendorList.classList.add('hidden');
  document.querySelector('.toolbar').classList.add('hidden');
  detailPanel.classList.remove('hidden');

  const avgRating = feedbacks.length
    ? (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1)
    : null;

  detailContent.innerHTML = `
    <div class="detail-card">
      <div class="detail-header">
        <div class="avatar" style="width:48px;height:48px;font-size:16px">${initials(vendor.name)}</div>
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:6px">
            <span style="font-weight:600;font-size:17px">${vendor.name}</span>
            <span class="badge">${vendor.category}</span>
            ${avgRating ? `<span style="font-size:13px;color:#f59e0b">★ ${avgRating}</span>` : ''}
          </div>
          <div class="detail-body">
            ${vendor.phone ? `<div class="detail-row"><span>📞</span><span>${vendor.phone}</span></div>` : ''}
            ${vendor.email ? `<div class="detail-row"><span>✉</span><span>${vendor.email}</span></div>` : ''}
            ${vendor.notes ? `<div class="detail-row" style="margin-top:6px"><span style="font-style:italic;color:var(--muted)">${vendor.notes}</span></div>` : ''}
          </div>
        </div>
        <div class="detail-actions">
          <button id="btn-edit-vendor">Edit</button>
          <button class="btn-danger" id="btn-delete-vendor">Delete</button>
        </div>
      </div>
    </div>

    <div class="feedback-header">
      <h3>Feedback (${feedbacks.length})</h3>
      <button id="btn-add-feedback">+ Add feedback</button>
    </div>

    <div id="feedback-list">
      ${feedbacks.length ? feedbacks.map(f => `
        <div class="feedback-entry">
          <div class="feedback-top">
            ${starsHtml(f.rating)}
            <span class="feedback-date">${formatDate(f.date)}</span>
            <button class="btn-danger" style="font-size:12px;padding:3px 8px" data-fid="${f.id}">Remove</button>
          </div>
          ${f.comment ? `<p class="feedback-comment">${f.comment}</p>` : ''}
        </div>
      `).join('') : '<p class="empty">No feedback yet.</p>'}
    </div>
  `;

  document.getElementById('btn-edit-vendor').addEventListener('click', () => openVendorModal(vendor));
  document.getElementById('btn-delete-vendor').addEventListener('click', () => deleteVendor(id));
  document.getElementById('btn-add-feedback').addEventListener('click', () => openFeedbackModal(id));

  detailContent.querySelectorAll('[data-fid]').forEach(btn => {
    btn.addEventListener('click', () => deleteFeedback(+btn.dataset.fid, id));
  });
}

function closeDetail() {
  detailPanel.classList.add('hidden');
  vendorList.classList.remove('hidden');
  document.querySelector('.toolbar').classList.remove('hidden');
  currentVendorId = null;
}

// ── Load vendors ─────────────────────────────────────────────────────────────

async function loadVendors() {
  vendors = await api('GET', '/vendors');
  renderList();
}

// ── Delete vendor ────────────────────────────────────────────────────────────

async function deleteVendor(id) {
  if (!confirm('Delete this vendor and all their feedback?')) return;
  await api('DELETE', `/vendors/${id}`);
  closeDetail();
  await loadVendors();
}

// ── Delete feedback ──────────────────────────────────────────────────────────

async function deleteFeedback(fid, vendorId) {
  if (!confirm('Remove this feedback?')) return;
  await api('DELETE', `/feedback/${fid}`);
  await loadVendors();
  await openDetail(vendorId);
}

// ── Vendor modal ─────────────────────────────────────────────────────────────

function openVendorModal(vendor = null) {
  document.getElementById('modal-vendor-title').textContent = vendor ? 'Edit Vendor' : 'Add Vendor';
  document.getElementById('vendor-id').value        = vendor?.id || '';
  document.getElementById('vendor-name').value      = vendor?.name || '';
  document.getElementById('vendor-category').value  = vendor?.category || 'Handyman';
  document.getElementById('vendor-phone').value     = vendor?.phone || '';
  document.getElementById('vendor-email').value     = vendor?.email || '';
  document.getElementById('vendor-notes').value     = vendor?.notes || '';
  document.getElementById('modal-vendor').classList.remove('hidden');
}

document.getElementById('form-vendor').addEventListener('submit', async e => {
  e.preventDefault();
  const id   = document.getElementById('vendor-id').value;
  const body = {
    name:     document.getElementById('vendor-name').value.trim(),
    category: document.getElementById('vendor-category').value,
    phone:    document.getElementById('vendor-phone').value.trim(),
    email:    document.getElementById('vendor-email').value.trim(),
    notes:    document.getElementById('vendor-notes').value.trim()
  };
  if (id) {
    await api('PUT', `/vendors/${id}`, body);
  } else {
    await api('POST', '/vendors', body);
  }
  closeModal('modal-vendor');
  await loadVendors();
  if (id) openDetail(+id);
});

// ── Feedback modal ───────────────────────────────────────────────────────────

function openFeedbackModal(vendorId) {
  document.getElementById('feedback-vendor-id').value = vendorId;
  document.getElementById('feedback-date').value      = new Date().toISOString().split('T')[0];
  document.getElementById('feedback-comment').value   = '';
  setStars(5);
  document.getElementById('modal-feedback').classList.remove('hidden');
}

document.getElementById('form-feedback').addEventListener('submit', async e => {
  e.preventDefault();
  const vendorId = document.getElementById('feedback-vendor-id').value;
  const rating   = +document.getElementById('star-input').dataset.value;
  const body = {
    rating,
    comment: document.getElementById('feedback-comment').value.trim(),
    date:    document.getElementById('feedback-date').value
  };
  await api('POST', `/vendors/${vendorId}/feedback`, body);
  closeModal('modal-feedback');
  await loadVendors();
  if (currentVendorId) openDetail(currentVendorId);
});

// ── Star input ───────────────────────────────────────────────────────────────

function setStars(val) {
  const starInput = document.getElementById('star-input');
  starInput.dataset.value = val;
  starInput.querySelectorAll('span').forEach(s => {
    s.classList.toggle('active', +s.dataset.val <= val);
  });
}

document.getElementById('star-input').addEventListener('mouseover', e => {
  if (e.target.dataset.val) {
    document.getElementById('star-input').querySelectorAll('span').forEach(s => {
      s.classList.toggle('hover', +s.dataset.val <= +e.target.dataset.val);
    });
  }
});
document.getElementById('star-input').addEventListener('mouseout', () => {
  document.getElementById('star-input').querySelectorAll('span').forEach(s => s.classList.remove('hover'));
});
document.getElementById('star-input').addEventListener('click', e => {
  if (e.target.dataset.val) setStars(+e.target.dataset.val);
});

// ── Modal close ──────────────────────────────────────────────────────────────

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.modal));
});

document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal(modal.id);
  });
});

// ── Event bindings ───────────────────────────────────────────────────────────

document.getElementById('btn-add-vendor').addEventListener('click', () => openVendorModal());
document.getElementById('btn-back').addEventListener('click', closeDetail);
search.addEventListener('input', renderList);
filterCat.addEventListener('change', renderList);

// ── Init ─────────────────────────────────────────────────────────────────────

loadVendors();
