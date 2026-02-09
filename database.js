const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'bot_database.json');

function readDB() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ── Jobs ─────────────────────────────────────────────────────────

function getAllJobs() {
  return readDB().jobs;
}

function getJobById(id) {
  return readDB().jobs.find((j) => j.id === id);
}

function getJobsByStatus(status) {
  return readDB().jobs.filter((j) => j.status === status);
}

function getJobsByCategory(category) {
  return readDB().jobs.filter((j) => j.category === category);
}

function getJobsByBudget(min, max) {
  return readDB().jobs.filter((j) => j.budget >= min && j.budget <= max);
}

function searchJobs(keyword) {
  const lower = keyword.toLowerCase();
  return readDB().jobs.filter(
    (j) =>
      j.title.toLowerCase().includes(lower) ||
      j.description.toLowerCase().includes(lower) ||
      j.client.toLowerCase().includes(lower) ||
      j.location.toLowerCase().includes(lower)
  );
}

// ── Proposals ────────────────────────────────────────────────────

function getProposalsByJob(jobId) {
  return readDB().proposals.filter((p) => p.jobId === jobId);
}

function addProposal({ jobId, freelancer, phone, amount, message }) {
  const data = readDB();
  const id = `PROP${String(data.proposals.length + 1).padStart(3, '0')}`;
  const proposal = {
    id,
    jobId,
    freelancer,
    phone,
    amount,
    message,
    status: 'pending',
    submittedDate: new Date().toISOString().split('T')[0],
  };
  data.proposals.push(proposal);
  writeDB(data);
  return proposal;
}

// ── Projects ─────────────────────────────────────────────────────

function getAllProjects() {
  return readDB().projects;
}

function getActiveProjects() {
  return readDB().projects.filter((p) => p.status === 'in_progress');
}

function updateProjectProgress(projectId, progress) {
  const data = readDB();
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) return null;
  project.progress = progress;
  if (progress >= 100) {
    project.status = 'completed';
  }
  writeDB(data);
  return project;
}

function updateMilestoneStatus(projectId, milestoneName, status) {
  const data = readDB();
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const milestone = project.milestones.find((m) => m.name === milestoneName);
  if (!milestone) return null;
  milestone.status = status;

  // Recalculate progress based on milestones
  const total = project.milestones.length;
  const completed = project.milestones.filter((m) => m.status === 'completed').length;
  project.progress = Math.round((completed / total) * 100);
  if (project.progress >= 100) {
    project.status = 'completed';
  }

  writeDB(data);
  return project;
}

// ── Targets ──────────────────────────────────────────────────────

function getTargets() {
  return readDB().targets;
}

// ── Categories ───────────────────────────────────────────────────

function getCategories() {
  return readDB().categories;
}

// ── Leads ────────────────────────────────────────────────────────

function getAllLeads() {
  return readDB().leads || [];
}

function getLeadById(id) {
  return getAllLeads().find((l) => l.id === id);
}

function getLeadsByStatus(status) {
  return getAllLeads().filter((l) => l.status === status);
}

function addLead(lead) {
  const data = readDB();
  if (!data.leads) data.leads = [];
  const id = `LEAD${String(data.leads.length + 1).padStart(3, '0')}`;
  const newLead = {
    id,
    ...lead,
    status: 'new',
    proposalSent: false,
    proposalDate: null,
    followUps: [],
    createdAt: new Date().toISOString().split('T')[0],
  };
  data.leads.push(newLead);
  writeDB(data);
  return newLead;
}

function updateLead(leadId, updates) {
  const data = readDB();
  const lead = (data.leads || []).find((l) => l.id === leadId);
  if (!lead) return null;
  Object.assign(lead, updates);
  writeDB(data);
  return lead;
}

function markProposalSent(leadId) {
  const data = readDB();
  const lead = (data.leads || []).find((l) => l.id === leadId);
  if (!lead) return null;
  lead.proposalSent = true;
  lead.proposalDate = new Date().toISOString().split('T')[0];
  lead.status = 'proposal_sent';

  // Add notification
  if (!data.notifications) data.notifications = [];
  data.notifications.push({
    id: `NOTIF${String(data.notifications.length + 1).padStart(3, '0')}`,
    type: 'proposal_sent',
    leadId,
    message: `הצעה נשלחה ל-${lead.partnerA.name}`,
    date: new Date().toISOString(),
    read: false,
  });

  writeDB(data);
  return lead;
}

function addFollowUp(leadId, note) {
  const data = readDB();
  const lead = (data.leads || []).find((l) => l.id === leadId);
  if (!lead) return null;
  lead.followUps.push({
    date: new Date().toISOString().split('T')[0],
    note,
    done: false,
  });

  // Add follow-up notification
  if (!data.notifications) data.notifications = [];
  data.notifications.push({
    id: `NOTIF${String(data.notifications.length + 1).padStart(3, '0')}`,
    type: 'follow_up',
    leadId,
    message: `פולו-אפ ל-${lead.partnerA.name}: ${note}`,
    date: new Date().toISOString(),
    read: false,
  });

  writeDB(data);
  return lead;
}

function updateLeadStatus(leadId, status) {
  const data = readDB();
  const lead = (data.leads || []).find((l) => l.id === leadId);
  if (!lead) return null;
  lead.status = status;
  writeDB(data);
  return lead;
}

// ── Work Orders ─────────────────────────────────────────────────

function getAllWorkOrders() {
  return readDB().workOrders || [];
}

function getWorkOrdersByLead(leadId) {
  return getAllWorkOrders().filter((wo) => wo.leadId === leadId);
}

function getWorkOrdersByJob(jobId) {
  return getAllWorkOrders().filter((wo) => wo.jobId === jobId);
}

function addWorkOrder(workOrder) {
  const data = readDB();
  if (!data.workOrders) data.workOrders = [];
  const id = `WO${String(data.workOrders.length + 1).padStart(3, '0')}`;
  const newWO = {
    id,
    ...workOrder,
    status: 'pending',
    createdAt: new Date().toISOString().split('T')[0],
    items: workOrder.items || [],
  };
  data.workOrders.push(newWO);
  writeDB(data);
  return newWO;
}

function updateWorkOrder(woId, updates) {
  const data = readDB();
  const wo = (data.workOrders || []).find((w) => w.id === woId);
  if (!wo) return null;
  Object.assign(wo, updates);
  writeDB(data);
  return wo;
}

// ── Notifications ───────────────────────────────────────────────

function getNotifications() {
  return readDB().notifications || [];
}

function getUnreadNotifications() {
  return getNotifications().filter((n) => !n.read);
}

function markNotificationRead(notifId) {
  const data = readDB();
  const notif = (data.notifications || []).find((n) => n.id === notifId);
  if (!notif) return null;
  notif.read = true;
  writeDB(data);
  return notif;
}

function addNotification({ type, leadId, message }) {
  const data = readDB();
  if (!data.notifications) data.notifications = [];
  const id = `NOTIF${String(data.notifications.length + 1).padStart(3, '0')}`;
  const notif = {
    id,
    type,
    leadId: leadId || null,
    message,
    date: new Date().toISOString(),
    read: false,
  };
  data.notifications.push(notif);
  writeDB(data);
  return notif;
}

// ── Raw data ─────────────────────────────────────────────────────

function getData() {
  return readDB();
}

module.exports = {
  getAllJobs,
  getJobById,
  getJobsByStatus,
  getJobsByCategory,
  getJobsByBudget,
  searchJobs,
  getProposalsByJob,
  addProposal,
  getAllProjects,
  getActiveProjects,
  updateProjectProgress,
  updateMilestoneStatus,
  getTargets,
  getCategories,
  getData,
  // Leads
  getAllLeads,
  getLeadById,
  getLeadsByStatus,
  addLead,
  updateLead,
  markProposalSent,
  addFollowUp,
  updateLeadStatus,
  // Work Orders
  getAllWorkOrders,
  getWorkOrdersByLead,
  getWorkOrdersByJob,
  addWorkOrder,
  updateWorkOrder,
  // Notifications
  getNotifications,
  getUnreadNotifications,
  markNotificationRead,
  addNotification,
};
