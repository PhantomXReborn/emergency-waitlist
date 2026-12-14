const $ = (s) => document.querySelector(s);
let priorityCache = [];

async function loadPriorities() {
  const r = await fetch('/api/admin/priorities');
  priorityCache = await r.json();
  $('#priority-select').innerHTML = priorityCache
    .map(p => `<option value="${p.priority_id}">${p.level} – ${p.label}</option>`)
    .join('');
}

async function loadDoctors() {
  const r = await fetch('/api/admin/doctors');
  const list = await r.json();
  $('#doctor-select').innerHTML = list
    .map(d => `<option value="${d.doctor_id}">Dr. ${d.first_name} ${d.last_name}</option>`)
    .join('');
}

async function loadRooms() {
  const r = await fetch('/api/admin/rooms');
  const list = await r.json();
  $('#room-select').innerHTML =
    `<option value="">(no room)</option>` +
    list.map(rm =>
      `<option value="${rm.room_id}">${rm.room_number} (${rm.room_type})${rm.is_occupied ? ' – occupied' : ''}</option>`
    ).join('');
}

async function loadQueue() {
  try {
    const r = await fetch('/api/admin/queue');
    const rows = await r.json();
    const tbody = $('#queue tbody');

    tbody.innerHTML = rows.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${p.first_name} ${p.last_name}</td>
        <td>${p.patient_code}</td>
        <td>${p.level ? `${p.level} – ${p.label}` : '—'}</td>
        <td>${new Date(p.arrival_time + 'Z').toLocaleTimeString()}</td>
        <td>${p.estimated_wait_minutes} min</td>
        <td>${p.status}</td>
        <td>${p.room_number || '—'}</td>
        <td>
          <select data-id="${p.patient_id}" class="status-select">
            ${['WAITING','IN_TREATMENT','DISCHARGED'].map(s =>
              `<option value="${s}" ${s === p.status ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
          <select data-id="${p.patient_id}" class="priority-select">
            <option value="">Re-triage…</option>
            ${priorityCache.map(pr => `<option value="${pr.priority_id}">${pr.level} – ${pr.label}</option>`).join('')}
          </select>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.status-select').forEach(sel => {
      sel.addEventListener('change', async (e) => {
        await fetch(`/api/admin/patients/${e.target.dataset.id}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: e.target.value }),
        });
        loadQueue();
        loadRooms();
      });
    });

    document.querySelectorAll('.priority-select').forEach(sel => {
      sel.addEventListener('change', async (e) => {
        const pid = e.target.dataset.id;
        const prId = Number(e.target.value);
        if (!prId) return;
        
        // Use the doctor from the register form as a fallback, or prompt if empty
        let doctorId = Number($('#doctor-select').value);
        if (!doctorId) {
          alert('Select a doctor in the register form first to record the re-triage.');
          e.target.value = '';
          return;
        }

        await fetch(`/api/admin/patients/${pid}/priority`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ priority_id: prId, doctor_id: doctorId }),
        });
        loadQueue();
      });
    });
  } catch (err) {
    console.error('Failed to load queue:', err);
  }
}

$('#new-patient').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const body = {
    first_name: f.first_name.value,
    last_name: f.last_name.value,
    patient_code: f.patient_code.value,
    date_of_birth: f.date_of_birth.value,
    priority_id: Number(f.priority_id.value) || null,
    doctor_id: Number(f.doctor_id.value) || null,
    room_id: Number(f.room_id.value) || null,
  };
  const r = await fetch('/api/admin/patients', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const err = $('#new-error');
  err.hidden = true;
  if (!r.ok) {
    const data = await r.json();
    err.textContent = data.error || 'Failed to create patient';
    err.hidden = false;
    return;
  }
  f.reset();
  loadQueue();
  loadRooms();
});

$('#refresh').addEventListener('click', loadQueue);

(async function init() {
  await Promise.all([loadPriorities(), loadDoctors(), loadRooms()]);
  loadQueue();
  setInterval(loadQueue, 15000);
})();