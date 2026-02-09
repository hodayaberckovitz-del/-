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
};
