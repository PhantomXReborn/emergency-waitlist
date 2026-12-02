const stored = localStorage.getItem('patient');
if (!stored) {
  location.href = 'index.html';
} else {
  const patient = JSON.parse(stored);
  document.getElementById('who').textContent = `${patient.first_name} ${patient.last_name}`;

  async function refresh() {
    const r = await fetch(`/api/patient/${patient.patient_id}/wait`);
    if (!r.ok) return;
    const data = await r.json();
    document.getElementById('status').textContent = data.status;
    document.getElementById('wait').textContent = data.estimated_wait_minutes;
  }

  refresh();
  setInterval(refresh, 15000);
}