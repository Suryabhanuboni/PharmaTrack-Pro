const defaultBatches = [
  {
    batchId: "VIZ-101",
    medName: "Amoxicillin 500mg",
    plantUnit: "Visakhapatnam Unit-I",
    batchQty: 50000,
    mfgDate: "2026-02-10",
    expDate: "2028-02-10",
    qcStatus: "Approved"
  },
  {
    batchId: "HYD-204",
    medName: "Azithromycin 250mg",
    plantUnit: "Hyderabad Formulation",
    batchQty: 35000,
    mfgDate: "2026-11-01",
    expDate: "2026-12-28",
    qcStatus: "Quarantine"
  },
  {
    batchId: "PYD-309",
    medName: "Metformin API Bulk",
    plantUnit: "Pydibimavaram API",
    batchQty: 12000,
    mfgDate: "2025-05-15",
    expDate: "2026-11-20",
    qcStatus: "Rejected"
  },
  {
    batchId: "VIZ-112",
    medName: "Pantoprazole 40mg",
    plantUnit: "Visakhapatnam Unit-I",
    batchQty: 75000,
    mfgDate: "2026-08-20",
    expDate: "2028-08-20",
    qcStatus: "Approved"
  }
];

let batches = JSON.parse(localStorage.getItem("pharmaProBatches")) || [...defaultBatches];
let auditLogs = JSON.parse(localStorage.getItem("pharmaAuditLogs")) || [
  { time: new Date().toLocaleString(), message: "System initialized with GMP compliant master batch records." }
];

const batchForm = document.getElementById("batch-form");
const tableBody = document.getElementById("batchTableBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const exportBtn = document.getElementById("exportBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const auditLogList = document.getElementById("auditLogList");

function addAuditLog(actionMessage) {
  const entry = {
    time: new Date().toLocaleString(),
    message: actionMessage
  };
  auditLogs.unshift(entry);
  localStorage.setItem("pharmaAuditLogs", JSON.stringify(auditLogs));
  renderAuditLogs();
}

function renderAuditLogs() {
  auditLogList.innerHTML = auditLogs
    .map(log => `<li><span class="audit-time">[${log.time}]</span> ${log.message}</li>`)
    .join("");
}

function getExpiryBadge(expDateStr) {
  const today = new Date();
  const expDate = new Date(expDateStr);
  const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return '<span class="badge badge-rejected">Expired</span>';
  } else if (diffDays <= 30) {
    return `<span class="badge badge-quarantine">Exp in ${diffDays}d</span>`;
  } else {
    return `<span class="badge badge-approved">Valid (${diffDays}d)</span>`;
  }
}

function updateAnalytics() {
  const total = batches.length;
  const approved = batches.filter(b => b.qcStatus === "Approved").length;
  const quarantine = batches.filter(b => b.qcStatus === "Quarantine").length;
  const rejected = batches.filter(b => b.qcStatus === "Rejected").length;

  const today = new Date();
  const criticalAlerts = batches.filter(b => {
    const diffDays = Math.ceil((new Date(b.expDate) - today) / (1000 * 60 * 60 * 24));
    return b.qcStatus === "Rejected" || diffDays <= 30;
  }).length;

  document.getElementById("total-count").textContent = total;
  document.getElementById("approved-count").textContent = approved;
  document.getElementById("quarantine-count").textContent = quarantine;
  document.getElementById("alert-count").textContent = criticalAlerts;

  renderChart(approved, quarantine, rejected);
}

function renderChart(approved, quarantine, rejected) {
  const canvas = document.getElementById("qcChart");
  if (!canvas) return;
  canvas.width = 210;
  canvas.height = 210;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 210, 210);

  const total = approved + quarantine + rejected;
  if (total === 0) return;

  const data = [
    { value: approved, color: "#16a34a" },
    { value: quarantine, color: "#eab308" },
    { value: rejected, color: "#dc2626" }
  ];

  let startAngle = -0.5 * Math.PI;
  const centerX = 105;
  const centerY = 105;
  const radius = 85;

  data.forEach(slice => {
    if (slice.value > 0) {
      const sliceAngle = (slice.value / total) * 2 * Math.PI;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      startAngle += sliceAngle;
    }
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, 50, 0, 2 * Math.PI);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 18px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(total + " Batches", centerX, centerY);
}

function renderTable() {
  const query = searchInput.value.toLowerCase();
  const statusVal = statusFilter.value;

  tableBody.innerHTML = "";

  batches.forEach((batch, index) => {
    const matchesSearch =
      batch.batchId.toLowerCase().includes(query) ||
      batch.medName.toLowerCase().includes(query) ||
      batch.plantUnit.toLowerCase().includes(query);

    const matchesStatus = statusVal === "All" || batch.qcStatus === statusVal;

    if (matchesSearch && matchesStatus) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${batch.batchId}</strong></td>
        <td>${batch.medName}</td>
        <td>${batch.plantUnit}</td>
        <td>${Number(batch.batchQty).toLocaleString()}</td>
        <td>${batch.mfgDate} &rarr; <strong>${batch.expDate}</strong></td>
        <td>${getExpiryBadge(batch.expDate)}</td>
        <td>
          <select class="status-select status-${batch.qcStatus}" onchange="updateBatchStatus(${index}, this.value)">
            <option value="Approved" ${batch.qcStatus === "Approved" ? "selected" : ""}>Approved</option>
            <option value="Quarantine" ${batch.qcStatus === "Quarantine" ? "selected" : ""}>Quarantine</option>
            <option value="Rejected" ${batch.qcStatus === "Rejected" ? "selected" : ""}>Rejected</option>
          </select>
        </td>
        <td><button class="btn-delete" onclick="deleteBatch(${index})">Delete</button></td>
      `;
      tableBody.appendChild(row);
    }
  });

  updateAnalytics();
}

batchForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const batchId = document.getElementById("batchId").value.trim().toUpperCase();
  const medName = document.getElementById("medName").value.trim();
  const plantUnit = document.getElementById("plantUnit").value;
  const batchQty = document.getElementById("batchQty").value;
  const mfgDate = document.getElementById("mfgDate").value;
  const expDate = document.getElementById("expDate").value;
  const qcStatus = document.getElementById("qcStatus").value;

  if (new Date(expDate) <= new Date(mfgDate)) {
    alert("Data Integrity Error: Expiry Date must be later than Manufacturing Date!");
    return;
  }

  if (batches.some(b => b.batchId === batchId)) {
    alert("Primary Key Error: Batch ID already exists in database!");
    return;
  }

  batches.unshift({ batchId, medName, plantUnit, batchQty, mfgDate, expDate, qcStatus });
  localStorage.setItem("pharmaProBatches", JSON.stringify(batches));

  addAuditLog(`NEW BATCH REGISTERED: ${batchId} (${medName}, ${batchQty} units) at ${plantUnit} with status [${qcStatus}].`);
  batchForm.reset();
  renderTable();
});

function updateBatchStatus(index, newStatus) {
  const batch = batches[index];
  const oldStatus = batch.qcStatus;
  batch.qcStatus = newStatus;
  localStorage.setItem("pharmaProBatches", JSON.stringify(batches));

  addAuditLog(`QC STATUS UPDATED: Batch ${batch.batchId} changed from [${oldStatus}] to [${newStatus}].`);
  renderTable();
}

function deleteBatch(index) {
  const removed = batches[index];
  batches.splice(index, 1);
  localStorage.setItem("pharmaProBatches", JSON.stringify(batches));

  addAuditLog(`BATCH REMOVED: Batch ${removed.batchId} (${removed.medName}) deleted from active log.`);
  renderTable();
}

resetDemoBtn.addEventListener("click", function () {
  batches = [...defaultBatches];
  localStorage.setItem("pharmaProBatches", JSON.stringify(batches));
  addAuditLog("DEMO RESET: Master batch dataset restored to default records.");
  renderTable();
});

exportBtn.addEventListener("click", function () {
  let csv = "Batch ID,Medicine Name,Plant Unit,Batch Quantity,Mfg Date,Expiry Date,QC Status\n";
  batches.forEach(b => {
    csv += `${b.batchId},"${b.medName}","${b.plantUnit}",${b.batchQty},${b.mfgDate},${b.expDate},${b.qcStatus}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "PharmaTrack_Pro_QC_Analytics.csv";
  a.click();
  addAuditLog("REPORT EXPORTED: Downloaded CSV dataset for Python/Excel analytics.");
});

searchInput.addEventListener("input", renderTable);
statusFilter.addEventListener("change", renderTable);

renderAuditLogs();
renderTable();