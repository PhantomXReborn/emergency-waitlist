const stored = localStorage.getItem('patient');
if (!stored) {
  location.href = 'index.html';
} else {
  const patient = JSON.parse(stored);
  document.getElementById('who').textContent = `${patient.first_name} ${patient.last_name}`;

  async function refresh() {
    try {
      const r = await fetch(`/api/patient/${patient.patient_id}/wait`);
      if (!r.ok) return;
      const data = await r.json();
      document.getElementById('status').textContent = data.status;
      document.getElementById('wait').textContent = data.estimated_wait_minutes;
      
      // Display priority if available
      const priorityEl = document.getElementById('priority');
      if (priorityEl && data.priority) {
        priorityEl.textContent = `${data.priority.level} – ${data.priority.label}`;
      }
    } catch (err) {
      console.error('Failed to refresh status:', err);
    }
  }

  refresh();
  setInterval(refresh, 15000);
}